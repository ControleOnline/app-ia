"""Outcome of the print-wake check (app-ia#5), kept free of device/API imports so the spec can run it directly.

CTO decision on app-ia#5 (option A, https://github.com/ControleOnline/app-ia/issues/5#issuecomment-8309789206):
app-ia resolves its device type to IA and ui-common only fills spoolDeviceIds for PDV/DISPLAY, so an app-ia
registration can never print. For deviceType=IA the check is "skipped" (never "passed"), and it still requires
proof that the FCM print-spool message woke the runtime. Any other device type must fetch the spool for real.
"""
import re

# Native log line (BackgroundRuntimeService): one per registration after a print-spool wake-up.
WAKE_LINE = (r'BackgroundRuntime\s*\(\s*\d+\): print wake: (spools fetched \(open=(\d+)\)|registration '
             r'not print-capable[^\n]*|spool fetch failed[^\n]*)')
NOT_PRINT_CAPABLE_IA = re.compile(r'registration not print-capable \([^)]*\bdeviceType=IA\b[^)]*\)')
SKIP_REASON = ('deviceType=IA cannot print (ui-common fills spoolDeviceIds only for PDV/DISPLAY); spool fetch is '
               'out of app-ia scope (CTO decision, app-ia#5 option A)')


def print_wake_outcome(received, wake):
    """received: the "print-spool message received" line was logged. wake: text captured by WAKE_LINE group 1
    (e.g. "spools fetched (open=1)"), or None. Returns (ok, note) with ok True=passed, None=skipped, False=failed."""
    if not received:
        return False, 'the FCM print-spool message never woke the runtime'
    if not wake:
        return False, 'woke, but no "print wake" line'
    fetched = re.fullmatch(r'spools fetched \(open=(\d+)\)', wake)
    if fetched:
        if int(fetched.group(1)) >= 1:
            return True, 'woke and fetched the open QA spool'
        return False, 'fetched an empty queue; expected "spools fetched (open>=1)" with the QA spool open'
    if NOT_PRINT_CAPABLE_IA.search(wake):
        return None, f'woke the runtime; spool fetch not applicable: {SKIP_REASON}'
    if wake.startswith('spool fetch failed'):
        return False, 'the spool fetch failed on a print-capable registration'
    return False, 'registration not print-capable for a device type that should print'


if __name__ == '__main__':
    # Spec entry point: reads [[received, wake], ...] as JSON on stdin and prints the outcomes as JSON.
    import json
    import sys
    print(json.dumps([list(print_wake_outcome(received, wake)) for received, wake in json.load(sys.stdin)]))
