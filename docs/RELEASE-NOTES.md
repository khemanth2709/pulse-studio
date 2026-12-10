# Pulse Studio 1.2.1 — Pro Performance Tools & Transition Refinements

Date: 8 December 2026

## Added capabilities
- Per-deck DJ low-pass filter (100 Hz–18 kHz), playback-rate control (0.5×–2×), four hot cues and a BPM-derived four-beat loop.
- Timed equal-power crossfade (2–32 seconds), with cancellation and live visual fader position.
- Offline stereo 16-bit PCM WAV export using OfflineAudioContext and Worker encoding where available, with a pre-allocation memory budget guard.

## Refinements
- Automated crossfades use precomputed 64-point sine/cosine curves across the entire transition, not a linear amplitude interpolation between endpoints.
- The crossfader UI reflects the current scheduled position unless the user is actively dragging it.
- Double-click reset-to-flat applies only to EQ controls; gain, filter, rate and crossfader sliders no longer jump to minimum values.
- Clear-all-local-data now recursively clears the app-owned OPFS audio folder, every `pulse-studio-*` cache for the current origin, IndexedDB and the app's Service Worker registration.
- Service Worker namespace advanced to `pulse-studio-v8`.

## Verification
`npm run verify` is run against the extracted release archive before handoff. Browser-only playback, device output, codec compatibility, offline restart, assistive technology and performance metrics are documented separately as manual verification gates; they are not inferred from Node tests.
