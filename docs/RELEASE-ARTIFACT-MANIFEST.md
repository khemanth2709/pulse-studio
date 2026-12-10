# Release artifact manifest

The distributable ZIP contains:

- `index.html`, `manifest.webmanifest`, `sw.js` and root static assets.
- `css/` token and workstation styling.
- `js/` application components, local store/history, audio engine, PCM WAV worker decoder, prompt interpreter, persistence adapters, diagnostics and AudioWorklet.
- `tests/` Node built-in automated tests.
- `scripts/` repeatable source checker and Windows static server launcher.
- `demo-audio/` two original 20-second WAV tracks, included for repeatable local mixing tests.
- `reference/` the supplied PRD and 22-screen PDF.
- `docs/` architecture, ADRs, verification, manual test, accessibility, performance, privacy, deployment and operations documentation.

No runtime dependency installation is required. Node.js is needed only for the optional automated tests; Python 3 or another static HTTP server is required to run locally on Windows.
