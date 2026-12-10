# Verification plan

## Repeatable local commands

```powershell
npm run check
npm test
```

No npm packages are installed. Node's built-in test runner executes the unit suite; Node is development-only and not needed by the deployed browser app.

## Browser diagnostics

Open the exact launcher URL followed by `diagnostics.html` (normally `http://127.0.0.1:8765/diagnostics.html`) after running `START-WINDOWS.bat`. The page tests native modules, Canvas 2D, Web Audio node creation, AudioWorklet module load, worker-based PCM WAV decoding with the bundled sample, IndexedDB round-trip, OPFS round-trip, local prompt fallback, Service Worker registration, viewport overflow, WAV PCM encoding and a short OfflineAudioContext mix render where supported. It runs locally and reports each result separately.

## Manual release test

Use `MANUAL-VERIFICATION.md` for the full audio, storage, prompt, offline, accessibility and performance exercise. Capture browser version, OS, sample-file codec/duration, console errors and performance evidence. Do not convert an untested checkbox into a passed result.

## Current automated coverage

- Store snapshots, patch reversibility and range transaction grouping.
- Audio graph topology, EQ frequencies, limiter presence, equal-power crossfade and playback-rate ramp calculation.
- WAV PCM parser and malformed input handling.
- File extension, size and duration validation.
- BPM estimator synthetic fixture.
- All 12 prompt fixtures and plan validation.
- 22 ordered screen destinations, imports, workers, Service Worker cache assets and framework/runtime dependency restrictions.

## Browser-specific gates

Automated Node tests cannot certify the exact output of a physical audio device, every compressed audio codec, assistive technology announcements, browser eviction policy or Lighthouse results. Those remain manual/device-dependent release gates.


## UI transitions (release 1.1.0)
- Navigate between the Welcome, Workspace, Mixer, Presets, Sessions and Settings screens.
- Confirm outgoing and incoming screens animate without overlapping after completion.
- Navigate rapidly through multiple screens and confirm no stale page remains visible.
- Confirm the top navigation indicates the currently selected destination.
- Enable the operating-system Reduce Motion preference and the in-app Reduce Motion option; confirm nonessential movement is disabled.

## Advanced performance features (1.2.1)
- [ ] Per-deck DJ filter maps 0–100% logarithmically to 100 Hz–18 kHz and is persisted.
- [ ] Pitch/rate controls remain independently adjustable and ramp smoothly while playing.
- [ ] Four hot cues are stored per deck, recalled, overwritten with Shift-click and preserved by preset/session save.
- [ ] Four-beat loop boundaries follow estimated BPM and playback wraps until disabled.
- [ ] Timed crossfade cancellation retains the current interpolated fader position.
- [ ] Offline stereo WAV export includes the documented static deck/mixer processing chain.
- [ ] Long WAV exports are refused before offline allocation if estimated transient memory exceeds the 256 MiB guard.

## Release 1.2.1 refinements
- [ ] Timed transition follows sine/cosine equal-power curves across the whole 2–32 second interval and its visual slider tracks scheduled position.
- [ ] Only EQ sliders implement double-click reset; deck gain/filter/rate/crossfader retain their selected settings.
- [ ] Clear-all removes the current Service Worker cache and unregisters the app worker as well as deleting local audio and IndexedDB data.

- [ ] Use LOAD INCLUDED DEMO MIX on Welcome and verify warm pads load into Deck A and lo-fi drums load into Deck B.
