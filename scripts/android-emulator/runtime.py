"""Background runtime evidence on the emulator (app-ia#5, for app-ia#2).

Proves three things from logcat, with screenshots:
  1. registration  the native background runtime starts and its registration has no socketUrl
                   ("runtime synced: ... socket=0 firebaseOnly=N").
  2. inbox         an item written to the device's Firebase Realtime inbox reaches the listener
                   ("inbox listener attached", then "inbox item handled"). The item is published by the API
                   itself: POST /print/raw to the emulator (configured as a PRINT device of the test company) makes
                   the server push a "print" event, which it mirrors into the inbox. The device session can only
                   read its inbox (the database rules deny client writes), so the script cannot write it directly.
  3. print-wake    with the app in the background, an FCM data message {type: print-spool} wakes the runtime and it
                   fetches the spools. Passes only on "print wake: spools fetched (open=N)" with N >= 1 (the
                   QA spool is still open); "spool fetch failed" fails. A registration with deviceType=IA cannot
                   print, so the check is "skipped" (never passed) once the wake-up is proven (print_wake.py).

The BackgroundRuntimeQA lines (device id, FCM token) exist only in this QA build (BACKGROUND_RUNTIME_QA_HOOKS=true).
Secrets rule: the API key, Firebase tokens and the FCM token are added to the redaction list as soon as they are
known; runtime-logcat.txt and summary.md go through redact().
"""
import base64
import json
import os
import re
import subprocess
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request

from device import OUT, USER, PASSWORD, SECRETS, state, log, shell, sleep, screenshot, write_text, home
from app import launch_app, login
from print_wake import WAKE_LINE, print_wake_outcome

API = os.environ.get('APP_API', '').rstrip('/')
APP_DOMAIN = re.sub(r'^https?://', '', os.environ.get('APP_WEB', '')).split('/')[0]
FCM_ACCOUNT = os.environ.get('FCM_QA_SERVICE_ACCOUNT_JSON', '')
# Device type for the config the inbox check creates. PRINT: POST /print/raw only accepts a printer of the company.
# It does NOT make the registration print-capable: the native runtime needs managedPrinters and spoolDeviceIds,
# which ui-common only fills for a PDV/DISPLAY runtime (app-ia resolves its device type to IA).
QA_DEVICE_TYPE = os.environ.get('QA_DEVICE_TYPE', 'PRINT')
RUNTIME_TAGS = r'BackgroundRuntime(?:Firebase|QA)?\b|FirebaseMessaging|AndroidRuntime'

checks = []


def secret(value):
    if value and value not in SECRETS:
        SECRETS.append(value)
    return value


def check(name, ok, detail):
    checks.append((name, 'passed' if ok is True else ('skipped' if ok is None else 'failed'), detail))
    log(f'check {name}: {checks[-1][1]} - {detail}')


def logcat():
    return shell('logcat -d -v time', check=False, timeout=60)


def wait_log(pattern, timeout, step=3):
    deadline = time.time() + timeout
    while True:
        match = re.search(pattern, logcat())
        if match or time.time() >= deadline:
            return match
        sleep(step)


def http(url, body=None, headers=None, method=None, form=False):
    data = None
    merged = {'Accept': 'application/json', **(headers or {})}
    if body is not None:
        data = urllib.parse.urlencode(body).encode() if form else json.dumps(body).encode()
        merged['Content-Type'] = 'application/x-www-form-urlencoded' if form else 'application/json'
    request = urllib.request.Request(url, data, merged, method=method)
    try:
        with urllib.request.urlopen(request, timeout=45) as response:
            return response.status, json.loads(response.read() or b'null')
    except urllib.error.HTTPError as error:
        return error.code, error.read()[:300].decode('utf-8', 'replace')


def api_session():
    """API key and company (mycompany) of the test user."""
    status, body = http(f'{API}/token', {'username': USER, 'password': PASSWORD}, {'App-Domain': APP_DOMAIN})
    if status != 200 or not isinstance(body, dict) or not body.get('api_key'):
        raise RuntimeError(f'API login of the test user failed (HTTP {status})')
    return secret(body['api_key']), str(body.get('mycompany') or '')


def ensure_device_config(device):
    """GET /realtime/firebase only serves devices configured in a company of the caller (device_not_found
    otherwise). A fresh emulator has a new device id: configure it in the test user's company, the same call the
    device screen makes (POST /device_configs/add-configs). Staging/dev only; remove_device_config() drops it."""
    key, company = api_session()
    if not company:
        return False, 'the test user has no company (mycompany) in the /token answer'
    headers = {'API-TOKEN': key, 'DEVICE': device, 'App-Domain': APP_DOMAIN}
    status, _ = http(f'{API}/realtime/firebase?{urllib.parse.urlencode({"device": device})}', headers=headers)
    if status == 200:
        return True, 'device already configured in the test company'
    status, body = http(f'{API}/device_configs/add-configs',
                        {'device': device, 'people': f'/people/{company}', 'type': QA_DEVICE_TYPE,
                         'configs': json.dumps({'qa-emulator': '1'})}, headers)
    if status != 200 or (isinstance(body, dict) and body.get('error')):
        return False, f'POST /device_configs/add-configs answered HTTP {status}: {body}'
    state['qa_device_config'] = (body.get('id') if isinstance(body, dict) else None, headers)
    return True, f'device configured in company {company} (type {QA_DEVICE_TYPE})'


def inject_inbox_item(device):
    """Makes the API publish one real event to the device inbox: a raw print job for the emulator (the server pushes
    {"action": "print"} and mirrors it into the Realtime Database). The spool is closed by remove_device_config()."""
    key, company = api_session()
    headers = {'API-TOKEN': key, 'DEVICE': device, 'App-Domain': APP_DOMAIN}
    status, session = http(f'{API}/realtime/firebase?{urllib.parse.urlencode({"device": device})}', headers=headers)
    if status != 200 or not isinstance(session, dict):
        return False, f'GET /realtime/firebase answered HTTP {status}: {session}'
    if not session.get('enabled'):
        return False, ('GET /realtime/firebase answered enabled=false: this API has no FIREBASE_MESSAGING_* '
                       'configured or the company turned realtime-firebase off')
    secret(session.get('customToken', ''))
    content = base64.b64encode(f'QA emulator probe {os.environ.get("GITHUB_RUN_ID", "")}\n'.encode()).decode()
    status, spool = http(f'{API}/print/raw', {'device': device, 'people': f'/people/{company}', 'content': content,
                                              'type': QA_DEVICE_TYPE}, headers)
    if status != 200 or not isinstance(spool, dict) or not spool.get('id'):
        return False, f'POST /print/raw answered HTTP {status}: {spool}'
    state['qa_spool'] = (spool['id'], headers)
    return True, f'API published a print event to the inbox (spool {spool["id"]})'


def remove_device_config():
    """Closes the QA spool and deletes the config ensure_device_config created, so staging does not collect one per
    emulator run."""
    spool_id, spool_headers = state.pop('qa_spool', (None, None))
    if spool_id:
        status, _ = http(f'{API}/print/{spool_id}/done', {}, spool_headers, method='PUT')
        log(f'QA spool {spool_id} closed (HTTP {status})')
    config_id, headers = state.pop('qa_device_config', (None, None))
    if not config_id:
        return
    status, _ = http(f'{API}/device_configs/{config_id}', headers=headers, method='DELETE')
    log(f'QA device config {config_id} removed (HTTP {status})')


def fcm_access_token(account):
    """OAuth token of the QA sender service account (JWT signed with openssl, no extra Python package)."""
    def b64(raw):
        return base64.urlsafe_b64encode(raw).rstrip(b'=').decode()
    now = int(time.time())
    header = b64(json.dumps({'alg': 'RS256', 'typ': 'JWT'}).encode())
    claims = b64(json.dumps({'iss': account['client_email'], 'aud': 'https://oauth2.googleapis.com/token',
                             'scope': 'https://www.googleapis.com/auth/firebase.messaging',
                             'iat': now, 'exp': now + 600}).encode())
    with tempfile.NamedTemporaryFile('w', delete=False, dir=os.environ.get('RUNNER_TEMP')) as key:
        key.write(account['private_key'])
    try:
        os.chmod(key.name, 0o600)
        signature = subprocess.run(['openssl', 'dgst', '-sha256', '-sign', key.name],
                                   input=f'{header}.{claims}'.encode(), capture_output=True, check=True).stdout
    finally:
        os.unlink(key.name)
    status, body = http('https://oauth2.googleapis.com/token',
                        {'grant_type': 'urn:ietf:params:oauth:grant-type:jwt-bearer',
                         'assertion': f'{header}.{claims}.{b64(signature)}'}, form=True)
    if status != 200:
        raise RuntimeError(f'FCM sender token answered HTTP {status}')
    return secret(body['access_token'])


def send_print_spool(token, device):
    if not FCM_ACCOUNT:
        return None, 'FCM_QA_SERVICE_ACCOUNT_JSON is not set in this repository'
    account = json.loads(FCM_ACCOUNT)
    secret(account.get('private_key', ''))
    message = {'message': {'token': token, 'android': {'priority': 'high'},
                           'data': {'type': 'print-spool', 'spoolId': '0', 'device': device, 'stage': 'ready'}}}
    status, body = http(f"https://fcm.googleapis.com/v1/projects/{account['project_id']}/messages:send", message,
                        {'Authorization': f'Bearer {fcm_access_token(account)}'})
    if status != 200:
        return False, f'FCM send answered HTTP {status}: {body}'
    return True, 'print-spool data message accepted by FCM'


def notification_shade(name, note):
    shell('cmd statusbar expand-notifications', check=False)
    sleep(3)
    screenshot(name, note)
    shell('cmd statusbar collapse', check=False)
    sleep(1)


def scenario_background_runtime():
    # The QA device config stays through the print-wake check (print-capable registration) and is always removed.
    try:
        background_runtime_checks()
    finally:
        remove_device_config()


def background_runtime_checks():
    login()
    launch_app()
    sleep(8)
    screenshot('01-home', 'App after login (the runtime registers with the session)')

    # 1. registration without socketUrl
    synced = wait_log(r'BackgroundRuntime\s*\(\s*\d+\): runtime synced: registrations=(\d+) socket=(\d+) '
                      r'firebaseOnly=(\d+) printCapable=(\d+)', 180)
    qa = wait_log(r'BackgroundRuntimeQA\s*\(\s*\d+\): registration device=(\S+) socketUrl=(\w+)', 30)
    device = qa.group(1) if qa else ''
    if synced:
        registrations, socket, firebase_only, _ = (int(value) for value in synced.groups())
        check('registration', registrations > 0 and socket == 0 and firebase_only > 0,
              f'{synced.group(0).split(": ", 1)[1]}; QA line: socketUrl={qa.group(2) if qa else "?"}')
    else:
        check('registration', False, 'no "runtime synced" line within 180 s (runtime never registered)')
    notification_shade('02-runtime-notification', 'Foreground notification of the background runtime')

    # 2. Firebase Realtime inbox. The device must be configured in the company first; the runtime only asks
    # the API again after SESSION_REFRESH_MS, so restart the app to make it register and attach right away.
    configured, config_detail = ensure_device_config(device) if device else (False, 'no device id')
    if configured and 'already' not in config_detail:
        state['early_logcat'] = [line for line in logcat().splitlines() if re.search(RUNTIME_TAGS, line)]
        shell(f'am force-stop {state["package"]}', check=False)
        shell('logcat -c', check=False)
        sleep(2)
        launch_app()
        wait_log(r'BackgroundRuntime\s*\(\s*\d+\): runtime synced', 180)
    attached = wait_log(r'BackgroundRuntimeFirebase\s*\(\s*\d+\): (inbox listener attached|Firebase realtime off'
                        r'[^\n]*|Firebase realtime disabled[^\n]*|Firebase realtime session failed[^\n]*)', 120)
    listener = attached.group(1) if attached else 'no BackgroundRuntimeFirebase line within 120 s'
    if not device:
        check('inbox', False, f'no device id from the QA hook; listener: {listener}')
    elif not configured:
        check('inbox', False, f'{config_detail}; listener: {listener}')
    else:
        written, detail = inject_inbox_item(device)
        handled = wait_log(r'BackgroundRuntimeFirebase\s*\(\s*\d+\): inbox item handled', 60) if written else None
        check('inbox', bool(handled) if written else written,
              f'{config_detail}; listener: {listener}; {detail}' + ('; "inbox item handled" logged' if handled else ''))

    # 3. FCM print-spool wake-up with the app in the background
    token_match = wait_log(r'BackgroundRuntimeQA\s*\(\s*\d+\): fcm-token (\S+)', 270)
    token = secret(token_match.group(1)) if token_match else ''
    # The wake-up step clears logcat to match only its own lines: keep what came before.
    before = state.pop('early_logcat', [])
    if before:
        before.append('--- app restarted after configuring the device ---')
    before += [line for line in logcat().splitlines() if re.search(RUNTIME_TAGS, line)]
    home()
    shell(f'am kill {state["package"]}', check=False)
    sleep(3)
    if not token:
        failure = re.findall(r'BackgroundRuntimeQA\s*\(\s*\d+\): (fcm-token attempt [^\n]*)', logcat())
        check('print-wake', False, 'no FCM token from the QA hook within 270 s'
              + (f'; last: {failure[-1]}' if failure else ' (google-services.json missing for this package?)'))
    else:
        shell('logcat -c', check=False)
        sent, detail = send_print_spool(token, device)
        received = wait_log(r'BackgroundRuntime\s*\(\s*\d+\): print-spool message received', 90) if sent else None
        woke = wait_log(WAKE_LINE, 60) if received else None
        # Passes only when the wake-up fetched the queue and saw the QA spool, still open at this point (closed in
        # remove_device_config). deviceType=IA: skipped, never passed (CTO decision on app-ia#5, print_wake.py).
        ok, note = print_wake_outcome(bool(received), woke.group(1) if woke else None)
        # A missing FCM secret is a failure, not a skip: only deviceType=IA may skip (app-ia#5).
        check('print-wake', ok if sent else False,
              f'{detail}; received: {"yes" if received else "no"}; '
              f'poll: {woke.group(1) if woke else "no print wake line"}; {note}')
        notification_shade('03-after-print-wake', 'Notifications after the print-spool wake-up (app in background)')

    after = [line for line in logcat().splitlines() if re.search(RUNTIME_TAGS, line)]
    lines = before + ['--- logcat cleared before the print-spool message ---'] + after if token else before
    write_text('runtime-logcat.txt', '\n'.join(lines[-3000:]) + '\n')
    state['notes'].extend(f'Check **{name}**: {status} - {detail}' for name, status, detail in checks)
    # A skipped check is reported as such (summary status and its own line) but does not fail the run.
    state['skipped'] = [name for name, status, _ in checks if status == 'skipped']
    failed = [name for name, status, _ in checks if status == 'failed']
    if failed:
        raise RuntimeError(f'background runtime checks not passed: {", ".join(failed)}')
