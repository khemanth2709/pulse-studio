# Blank-screen startup — investigation and 1.1.2 correction

## What was verified

The 1.1.1 archive already contained `customElements.define("pulse-app", PulseApp)`. The earlier diagnosis that the registration call was missing was incorrect. The registration test and a Node module-graph import check both confirm that the component definition exists.

The user's repeated eight-second timeout therefore was not adequately explained by the prior fix. The earlier boot guard also overwrote an earlier startup exception with its later generic timeout message, which hid the most useful evidence.

## 1.1.2 changes

- `js/boot-guard.js` is now the single bootstrap entry point and imports `js/main.js` dynamically.
- The first exception is preserved rather than replaced by a later timeout.
- On timeout, the guard probes `main.js`, `pulse-app.js`, the store and audio engine, displaying each HTTP status and MIME type.
- `js/main.js` checks custom-element registration, host presence and rendered shadow-DOM shell, and rethrows failures so the boot guard can report them.
- Service Worker registration is non-blocking and requests an update with `updateViaCache: "none"`.
- The launcher uses port 8765–8775, isolating this release from earlier Pulse Studio Service Worker/cache state on port 8000. Use the exact URL printed by the launcher.
- Service Worker cache version is `pulse-studio-v6`.

## Verification

`npm run verify` passes all 59 automated tests and the project source check. The extracted project passes local HTTP asset checks. A real Chrome page-load test remains blocked in this execution environment by its managed URL blocklist, so the new diagnostics expose the concrete browser-side failure rather than claiming that the interface was visually verified here.
