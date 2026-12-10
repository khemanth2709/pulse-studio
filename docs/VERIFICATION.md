# Verification record — Pulse Studio 1.2.1

Date: 8 December 2026

## Executed automated checks
- `npm run verify`: JavaScript syntax and internal import checks, app-shell file checks, and the Node built-in test suite.
- Test coverage includes: 22 screen inventory, all 12 PRD Appendix B prompt fixtures, Web Audio graph construction, EQ/filter parameter clamping, cue and loop transport logic, playback-rate ramp integration, timed crossfade interpolation, undo/redo patch history, PCM WAV decoder core, WAV PCM encoder, file validation, responsive/reduced-motion source checks, and Service Worker paths.
- Local static-server validation: **37/37 Service Worker app-shell URLs returned HTTP 200** with expected HTML, CSS, JavaScript, icon and WAV MIME types. See `docs/verification-http-assets.txt` (rechecked in this release).
- The final ZIP is extracted into a clean folder and `npm run verify` is rerun before handoff.

## Browser-only checks not claimed as passed
- Listen to both tracks simultaneously on Chrome desktop, Firefox and Safari.
- Confirm loop wrap, hot-cue recall and filter sweeps through speakers/headphones.
- Render a short mix to WAV, play the downloaded WAV in a separate player, and compare with the live mix.
- Measure export memory requirements on long sessions.
- Verify offline reload after Service Worker activation, local audio persistence, storage quota handling and data recovery.
- Run keyboard-only, NVDA/VoiceOver and axe checks.
- Record 60-second FPS, INP and CLS traces.

No browser performance or accessibility certification is inferred from Node tests. This environment contains Chromium 144 (below the PRD Chrome 148+ target); a headless page-load attempt did not complete here, so no visual browser result is claimed.

## Release 1.2.1 exact automated result
- `npm run verify`: **81 tests passed, 0 failed** (after the final added app-shell and control-wiring assertions).
- JavaScript modules syntax-checked: see the `npm run check` output in `docs/verification-npm-run-verify.txt`.

## Release 1.2.1 source refinements
- Equal-power automated crossfade curves are verified at multiple points across the scheduled transition.
- Double-click reset is limited to EQ bands; other sliders do not jump to their minimum.
- Clear-all verifies the active Pulse Studio cache namespace, app-owned OPFS directory and Service Worker registration.
- Welcome-screen one-click demo workflow loads both bundled tracks without manual file browsing.
