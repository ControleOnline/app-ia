const {describe, expect, it} = global;

const withBackgroundRuntime = require('../../../withBackgroundRuntime');

const {
  ensureBootReceiver,
  ensurePermission,
} = withBackgroundRuntime.__private__;

describe('withBackgroundRuntime helpers', () => {
  it('adds the boot receiver once with boot and package replacement hooks', () => {
    const application = {};

    ensureBootReceiver(application);
    ensureBootReceiver(application);

    expect(application.receiver).toHaveLength(1);
    expect(application.receiver[0].$['android:name']).toBe(
      '.background.BackgroundRuntimeBootReceiver',
    );
    expect(application.receiver[0].$['android:enabled']).toBe('true');
    expect(application.receiver[0].$['android:exported']).toBe('true');
    expect(application.receiver[0]['intent-filter'][0].action).toEqual([
      {
        $: {'android:name': 'android.intent.action.BOOT_COMPLETED'},
      },
      {
        $: {'android:name': 'android.intent.action.MY_PACKAGE_REPLACED'},
      },
    ]);
  });

  it('adds the boot permission once', () => {
    const manifest = {manifest: {}};

    ensurePermission(manifest, 'android.permission.RECEIVE_BOOT_COMPLETED');
    ensurePermission(manifest, 'android.permission.RECEIVE_BOOT_COMPLETED');

    expect(manifest.manifest['uses-permission']).toHaveLength(1);
    expect(manifest.manifest['uses-permission'][0].$['android:name']).toBe(
      'android.permission.RECEIVE_BOOT_COMPLETED',
    );
  });
});

// Firebase realtime inbox (ported from app-community#2339 / #2393): the Android runtime also reads
// the Realtime Database inbox, with or without a socketUrl.
describe('background runtime Firebase inbox', () => {
  const fs = require('fs');
  const path = require('path');
  const root = path.resolve(__dirname, '../../..');
  // Templates are committed with CRLF endings; normalize so multi-line assertions hold.
  const read = file => fs.readFileSync(path.join(root, file), 'utf8').replace(/\r\n/g, '\n');
  const TEMPLATES = 'plugins/background-runtime/templates';
  const service = read(`${TEMPLATES}/BackgroundRuntimeService.kt.template`);
  const realtime = read(`${TEMPLATES}/BackgroundRuntimeFirebaseRealtime.kt.template`);
  const wake = read(`${TEMPLATES}/BackgroundRuntimePrintWakeService.kt.template`);
  const {
    ensureFirebaseMessagingDependency,
    ensurePrintWakeService,
    firebaseMessagingValues,
    qaHookValues,
  } = withBackgroundRuntime.__private__;

  it('adds the messaging, auth and database libraries once', () => {
    const gradle = ensureFirebaseMessagingDependency(
      ensureFirebaseMessagingDependency('dependencies {\n}\n'),
    );
    for (const artifact of ['firebase-messaging', 'firebase-auth', 'firebase-database']) {
      expect(gradle.split(`com.google.firebase:${artifact}:`)).toHaveLength(2);
    }
  });

  it('writes only safe public values and stays off without them', () => {
    expect(firebaseMessagingValues({})).toEqual({
      __FIREBASE_MESSAGING_API_KEY__: '',
      __FIREBASE_MESSAGING_APP_ID__: '',
      __FIREBASE_MESSAGING_PROJECT_ID__: 'controleonline-messaging',
    });
    expect(
      firebaseMessagingValues({EXPO_PUBLIC_FIREBASE_MESSAGING_API_KEY: 'ab"$\\c'})
        .__FIREBASE_MESSAGING_API_KEY__,
    ).toBe('abc');
    expect(realtime).toContain('if (MESSAGING_API_KEY.isEmpty() || MESSAGING_APP_ID.isEmpty()) {');
  });

  it('copies the Firebase templates into the app package', () => {
    const js = read('withBackgroundRuntime.js');
    expect(js).toContain("readTemplate('BackgroundRuntimeFirebaseRealtime.kt.template', packageName)");
    expect(js).toContain("readTemplate('BackgroundRuntimePrintWakeService.kt.template', packageName)");
  });

  it('declares the print wake-up service once', () => {
    const application = {};
    ensurePrintWakeService(application);
    ensurePrintWakeService(application);
    expect(application.service).toHaveLength(1);
    expect(application.service[0].$['android:name']).toBe('.background.BackgroundRuntimePrintWakeService');
    expect(wake).toContain('const val PRINT_SPOOL_TYPE = "print-spool"');
    expect(wake).toContain('BackgroundRuntimeService.start(applicationContext, pollSpoolsNow = true)');
    expect(service).toContain('intent.putExtra(EXTRA_POLL_SPOOLS_NOW, true)');
  });

  it('handles inbox items with the socket rules, dedupes and removes them', () => {
    expect(service).toContain('messageDeduper.seen(normalizedPayload) && firebaseRealtime.isListening');
    expect(service).toContain('::handleRealtimeInboxPayload');
    expect(service).toContain('firebaseRealtime.release()');
    expect(realtime).toContain('snapshot.ref.removeValue()');
    expect(realtime).toContain('isStaleInboxItem(createdAt, serverNow)');
  });

  it('runs Firebase-only when the registration has no socketUrl', () => {
    // The socket needs a socketUrl; the Firebase inbox only needs the API, token and device.
    const socketCapable = service.slice(service.indexOf('fun isSocketCapable'), service.indexOf('fun isRealtimeCapable'));
    expect(socketCapable).toContain('socketUrl.isNotEmpty()');
    const realtimeCapable = service.slice(service.indexOf('fun isRealtimeCapable'), service.indexOf('fun isPrintCapable'));
    expect(realtimeCapable).not.toContain('socketUrl');
    expect(realtimeCapable).toContain('apiBaseUrl.isNotEmpty()');
    const sync = service.slice(service.indexOf('private fun syncFirebaseRealtime'), service.indexOf('private fun syncSocketConnection()'));
    expect(sync).toContain('selectRealtimeOwnerRegistrationCandidate(activeRegistrations.values)');
    expect(sync).toContain('firebaseRealtime.stop()');
    expect(service).toContain('      syncSocketConnection()\n      syncFirebaseRealtime()');
  });

  it('keeps the QA logcat hooks off unless the emulator build asks for them', () => {
    expect(qaHookValues({})).toEqual({__BACKGROUND_RUNTIME_QA_HOOKS__: 'false'});
    expect(qaHookValues({BACKGROUND_RUNTIME_QA_HOOKS: '1'})).toEqual({__BACKGROUND_RUNTIME_QA_HOOKS__: 'false'});
    expect(qaHookValues({BACKGROUND_RUNTIME_QA_HOOKS: 'true'})).toEqual({__BACKGROUND_RUNTIME_QA_HOOKS__: 'true'});
    expect(service).toContain('private const val QA_HOOKS = "__BACKGROUND_RUNTIME_QA_HOOKS__"');
    expect(service).toContain('if (QA_HOOKS == "true") logQaHooks(registrations)');
    // A fresh emulator answers AUTHENTICATION_FAILED before the Play services check-in: the hook retries.
    expect(service).toContain('Tasks.await(FirebaseMessaging.getInstance().token)');
    expect(service).toContain('"fcm-token attempt $attempt/$QA_FCM_TOKEN_ATTEMPTS failed: $reason"');
  });

  it('logs the runtime mode and the print wake-up without tokens or payloads', () => {
    expect(service).toContain('      updateServiceNotification(nextActiveRegistrations.size)\n      logRuntimeSummary(nextActiveRegistrations.values)');
    expect(service).toContain('"firebaseOnly=$firebaseOnly printCapable=$printCapable"');
    expect(service).toContain('"print wake: spools fetched (open=$openSpools)"');
    // app-ia#5 QA: "cannot print" and "fetch failed" are separate lines, and a fetch with no answer is a failure.
    expect(service).toContain('"print wake: registration not print-capable (${registration.printCapabilityGaps()})"');
    expect(service).toContain('"print wake: spool fetch failed (${error.javaClass.simpleName})"');
    expect(service).not.toContain('not print-capable or spool fetch failed');
    expect(service).toContain('check(deviceIds.isEmpty() || answered > 0) { "no spool request answered" }');
    const gaps = service.slice(service.indexOf('fun printCapabilityGaps'), service.indexOf('fun connectionSignature'));
    expect(gaps).toContain('"spoolDeviceIds=0".takeIf { spoolDeviceIds.isEmpty() }');
    expect(gaps).not.toContain('$token');
    expect(service).toContain('private suspend fun pollRegistrationSpools(registration: RuntimeRegistration): Int {');
    expect(wake).toContain('"print-spool message received: starting the background runtime"');
    expect(realtime).toContain('Log.i(LOG_TAG, "inbox listener attached")');
    const summary = service.slice(service.indexOf('private fun logRuntimeSummary'), service.indexOf('private fun logQaHooks'));
    expect(summary).not.toContain('token');
  });

  it('degrades with a log instead of crashing when Firebase is not available', () => {
    expect(realtime).toContain('Firebase realtime disabled');
    expect(realtime).toContain('Firebase realtime session failed');
    expect(service).toContain('runCatching { firebaseRealtime.sync(owner) }');
  });
});

// app-ia#5, CTO decision (option A): an app-ia registration (deviceType=IA) cannot print, so the emulator
// print-wake check is "skipped" once the FCM wake-up is proven, never "passed"; other device types must fetch.
describe('emulator print-wake outcome (scripts/android-emulator/print_wake.py)', () => {
  const path = require('path');
  const {spawnSync} = require('child_process');
  const script = path.resolve(__dirname, '../../../scripts/android-emulator/print_wake.py');
  const outcomes = cases => {
    const run = spawnSync('python3', ['-I', script], {input: JSON.stringify(cases), encoding: 'utf8'});
    expect(run.stderr).toBe('');
    return JSON.parse(run.stdout).map(([ok]) => ok);
  };
  const iaGaps = 'registration not print-capable (printEnabled=false spoolDeviceIds=0 managedPrinters=0 deviceType=IA)';

  it('skips, never passes, an IA registration once the wake-up is proven', () => {
    expect(outcomes([[true, iaGaps]])).toEqual([null]);
  });

  it('still fails an IA registration when the FCM message did not wake the runtime', () => {
    expect(outcomes([[false, iaGaps], [false, null]])).toEqual([false, false]);
  });

  it('passes only on a real fetch of the open QA spool', () => {
    expect(outcomes([[true, 'spools fetched (open=1)'], [true, 'spools fetched (open=0)'], [true, null]]))
      .toEqual([true, false, false]);
  });

  it('fails a failed fetch and a non-IA registration that cannot print', () => {
    expect(outcomes([
      [true, 'spool fetch failed (IllegalStateException)'],
      [true, 'registration not print-capable (spoolDeviceIds=0 deviceType=PDV)'],
      [true, 'registration not print-capable (spoolDeviceIds=0 deviceType=IAX)'],
    ])).toEqual([false, false, false]);
  });
});
