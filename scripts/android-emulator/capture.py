#!/usr/bin/env python3
"""Android emulator captures for QA evidence in app-ia (app-ia#5), adapted from app-community#2347.

Runs inside reactivecircus/android-emulator-runner (adb already connected). Installs the APK, signs in with the
screen-smoke test user and runs the scenario. Output: PNGs, text evidence and summary.md in SCREENS_DIR.

Scenarios:
  background-runtime  Native background runtime of app-ia#2: Firebase-only registration (no socketUrl), an item
                      delivered through the Firebase Realtime inbox and the FCM print-spool wake-up (runtime.py).
  screen:home         The app home screen after login, light and dark.
  tabs:<A|B|C>        Taps each bottom tab by its label and captures the top and the end of every page.

Secrets rule: credentials only reach `adb shell input text`; nothing here prints them, no screenshot is taken while
they are on screen, and every text file written to SCREENS_DIR is redacted.

Modules: device.py (adb, UI dumps, screen helpers, state) and app.py (install and login) are the app-community
ones; runtime.py holds the background-runtime scenario.
"""
import os
import re
import sys

from device import OUT, SCENARIO, state, log, redact, shell, sleep, dump, screenshot, set_night, wait_boot, \
    write_text, label, find_text, tap, screen_size
from app import install, launch_app, login


def scenario_screen():
    login()
    for dark in (False, True):
        set_night(dark)
        launch_app()
        sleep(4)
        theme = 'escuro' if dark else 'claro'
        screenshot(f'01-home-{theme}', f'screen:home · tema {theme}')
    set_night(False)


def scenario_tabs(labels):
    login()
    nodes, _ = dump()
    later = find_text(nodes, r'depois|later', exact=True)  # update notice of builds older than production
    if later:
        tap(later)
        sleep(2)
    width, height = screen_size()
    for index, name in enumerate(labels):
        nodes, _ = dump()
        tab = max((node for node in nodes if label(node).lower() == name.lower()),
                  key=lambda node: node['box'][3], default=None)
        if not tab or tab['box'][1] < height * 0.75:
            raise RuntimeError(f'bottom tab "{name}" not found')
        tap(tab)
        sleep(6)
        slug = re.sub(r'[^a-z0-9]+', '-', name.lower()).strip('-')
        screenshot(f'{index + 1:02d}-{slug}-topo', f'aba {name}')
        for _ in range(3):
            shell(f'input swipe {width // 2} {int(height * 0.7)} {width // 2} {int(height * 0.25)} 300')
            sleep(1)
        screenshot(f'{index + 1:02d}-{slug}-fim', f'aba {name}, fim da página')


def summary(status, error=''):
    lines = [
        '## Android emulator screens (app-ia)',
        '',
        f'- Status: **{status}**',
        f'- Scenario: `{SCENARIO}`',
        f'- Ref: `{os.environ.get("TARGET_REF", "")}` · SHA `{os.environ.get("SHA", "")}`',
        f'- Package `{state["package"]}` · API {os.environ.get("APP_API", "")} · App-Domain {os.environ.get("APP_WEB", "")}',
        f'- Emulator: API {os.environ.get("API_LEVEL", "34")} x86_64 (google_apis, pixel_6)',
    ]
    if error:
        lines += ['', f'Error: `{error}`']
    if state['notes']:
        lines += ['', *[f'- {note}' for note in state['notes']]]
    lines += ['', '| File | What |', '| --- | --- |', *[f'| `{name}` | {note} |' for name, note in state['shots']]]
    write_text('summary.md', '\n'.join(lines) + '\n')


def main():
    os.makedirs(OUT, exist_ok=True)
    try:
        wait_boot()
        # The runtime lines must survive minutes of ReactNativeJS output.
        shell('logcat -G 16M', check=False)
        shell('settings put global window_animation_scale 0', check=False)
        shell('settings put system screen_off_timeout 1800000', check=False)
        shell('svc power stayon true', check=False)
        shell('input keyevent KEYCODE_WAKEUP', check=False)
        shell('wm dismiss-keyguard', check=False)
        install()
        if SCENARIO == 'background-runtime':
            from runtime import scenario_background_runtime
            scenario_background_runtime()
        elif SCENARIO.startswith('tabs:'):
            scenario_tabs([name.strip() for name in SCENARIO.split(':', 1)[1].split('|') if name.strip()])
        elif SCENARIO == 'screen:home':
            scenario_screen()
        else:
            raise RuntimeError(f'unknown scenario {SCENARIO}')
    except Exception as error:  # noqa: BLE001 - report every failure with evidence
        message = redact(str(error))
        log(f'FAILED: {message}')
        _, raw = dump()
        if raw:
            write_text('failure-ui.xml', raw)
        if not state['sensitive']:
            try:
                screenshot('failure', 'Screen at the failure')
            except Exception:  # noqa: BLE001
                pass
        crash = shell('logcat -d -s AndroidRuntime:E', check=False)
        if crash.strip():
            print(redact(crash[-4000:]), flush=True)
        summary('failed', message)
        sys.exit(1)
    skipped = state.get('skipped') or []
    summary(f'passed with skipped checks: {", ".join(skipped)}' if skipped else 'passed')
    log(f'done: {len(state["shots"])} captures in {OUT}')


if __name__ == '__main__':
    main()
