# Security and privacy

- No network endpoint is used for audio, prompts, transcripts, presets or sessions.
- No analytics or telemetry package is included.
- The HTML shell defines a same-origin Content Security Policy and disallows inline scripts, remote scripts and object embeds.
- User-visible file names and text are inserted with `textContent` or escaped before template rendering.
- File type extension, 200 MB size and 20-minute decoded-duration limits are checked before the track becomes active.
- Audio bytes are stored only in OPFS or IndexedDB under the current site origin.
- Speech recognition is optional. The current voice adapter enables only a browser API exposing `processLocally`; otherwise voice input is disabled with an explanation.
- Clear-all-local-data is an explicit destructive action behind a native dialog.

A production security sign-off still requires browser DevTools network inspection and review of every supported browser version. This source review does not claim an external security audit.
