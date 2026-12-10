> **Release version: 1.2.1 — Pro Performance Tools & Transition Refinements**

# Pulse Studio — Advanced Audio Workstation 1.2.1

**Local-first dual-deck audio mixing and creative workstation**  
Dark-theme desktop/tablet web application · Vanilla JavaScript ES modules · No backend or runtime packages

Pulse Studio lets a user load two local audio files, play and cue them independently, blend them with an equal-power crossfader, shape each deck with a three-band EQ, watch live waveform/spectrum feedback, and apply natural-language mix changes after reviewing a local mix plan. Presets and sessions are stored in the current browser origin.

## 1. Release 1.2.1 startup and diagnostics

The application uses `js/boot-guard.js` as its classic-script bootstrap. It imports the native ES module graph, preserves the first startup exception, checks whether the `<pulse-app>` custom element is registered and mounted, and probes module HTTP response codes and MIME types if startup times out. Service Worker registration is non-blocking. Release 1.2.1 uses a new cache namespace to replace stale app-shell assets.

## 2. Run on Windows

### Fast start

1. Extract the complete ZIP to a normal folder (not inside the ZIP preview).
2. Install Python 3 if the computer does not already have it.
3. Double-click `START-WINDOWS.bat`.
4. The launcher selects an available local port from 8765 to 8775 and opens the browser at `http://127.0.0.1:<port>/`.
5. Keep the server window open while using Pulse Studio. Use `STOP-WINDOWS.bat` or press Ctrl+C in the server window to stop it.

The browser must use `http://localhost` / `http://127.0.0.1` or HTTPS. Do not open `index.html` by double-clicking it (`file://`), because Service Workers and OPFS require a secure context.

### Alternative command prompt start

Open CMD in the extracted project folder and run:

```bat
py -3 -m http.server 8765 --bind 127.0.0.1
```

Then open `http://127.0.0.1:8765/`.

## 3. Load two tracks immediately

The ZIP includes an original demo pack in `demo-audio/`:

- `Demo_A_Warm_Pads.wav`
- `Demo_B_LoFi_Drums.wav`

On the Welcome screen, click **LOAD INCLUDED DEMO MIX** to load both tracks automatically. You can also choose **START MIXING**, click **LOAD** on each deck, and select your own files, or drag and drop audio files onto a deck panel. Use Play on both decks, then move the crossfader and EQ controls.

Supported extensions are WAV, MP3, FLAC, OGG and M4A. The file-size ceiling is 200 MB and decoded duration is limited to 20 minutes. A format extension does not guarantee that the browser supports every codec profile; the browser must have the relevant decoder.

## 4. Main controls

| Control | Function |
|---|---|
| Deck A / Deck B Play | Starts or resumes that deck; browser audio activation is user-gesture gated |
| Pause | Pauses only the selected deck |
| Cue | While playing, stores the current cue point and pauses; while paused, returns to the cue point |
| Waveform | Click to seek; focus it and use Left/Right, Shift+arrows, Home or End |
| Low / Mid / High | 250 Hz low shelf, 1 kHz peaking filter, 4 kHz high shelf; -12 dB to +12 dB |
| Deck gain | Per-deck trim, 0 to 150% linear gain |
| Crossfader | Equal-power A/B curve, 0% to 100% |
| Master | Master output level, followed by a dynamics-compressor safety limiter |
| Vibe prompt | Generates a structured plan, displays preview, then Apply or Cancel |

## 5. Natural-language prompting

The prompt service uses Chrome's on-device `LanguageModel` API only when the API reports a model is already available. It does not automatically download a model and it has no remote fallback. The local rule parser is always available and covers the twelve PRD Appendix B prompts. The plan schema is validated and clamped before preview. A plan is applied as one undo entry.

Try:

- `Make it warmer`
- `More bass on Deck B`
- `Cut the highs on A`
- `Smoothly transition to a lo-fi rainy night EQ at 90 BPM`
- `Blend both tracks evenly`
- `Reset the EQ`

Unsupported or ambiguous requests return suggestions; they do not invent a mix operation. Tempo actions require a loaded track and a detected source BPM.

## 5. Voice input

Voice input is optional. The application enables speech recognition only when the browser exposes the `processLocally` control, so the app does not knowingly send speech to a remote recognition service. The transcript remains editable before it is submitted. If the browser does not expose local speech recognition, use the text prompt.

## 6. Presets, sessions and offline use

- Presets, sessions, autosave state and audio metadata are stored in IndexedDB.
- Audio bytes use OPFS where available, with an IndexedDB Blob fallback.
- Session restore resolves local file IDs, rebuilds AudioBuffers and restores deck/mixer state. Playback does not start automatically.
- If the browser evicted site data or storage was denied, a deck may request the original file again.
- `sw.js` precaches the application shell and included demo pack. First load must complete online before offline app-shell use can be tested.

## 7. Browser diagnostics

Open **Settings → RUN BROWSER DIAGNOSTICS** or navigate to `diagnostics.html`. The diagnostics page checks Web Audio, AudioWorklet module loading, worker PCM WAV decode, IndexedDB round-trip, OPFS round-trip, prompt fallback, Service Worker registration, viewport overflow, WAV PCM encoding and (where supported) a short OfflineAudioContext mix render. It reports PASS / FAIL / SKIP separately in the current browser; it does not upload results.

## 8. Developer verification

The production browser application has zero runtime packages. Node.js is only required if you want to run the development tests.

```powershell
npm run verify
```

The command runs source/import/cache-path checks and the Node built-in test runner. It does not require `npm install` and downloads no packages.

## 9. Architecture map

```text
index.html / manifest / sw.js
  └── js/components/pulse-app.js       22 ordered screen destinations and UI control binding
      ├── js/store/store.js            Proxy state + reversible patch history
      ├── js/audio/engine.js           Reusable Web Audio graph and transport
      │   ├── js/audio/wav-decoder.js   PCM WAV worker bridge
      │   ├── js/audio/bpm.js           BPM estimator
      │   └── js/workers/               analysis worker, WAV decoder worker, AudioWorklet meter
      ├── js/ai/                       Prompt API, local fallback and schema validation
      └── js/storage/                  IndexedDB, OPFS and local audio library
```

## 10. Important implementation boundaries

- PCM WAV (8/16/24/32-bit integer and 32-bit float) has a dedicated worker decoder. Compressed MP3/FLAC/OGG/M4A and unsupported WAV encodings fall back to the browser's native `decodeAudioData`; codec support varies by browser.
- The spectrum and per-deck waveform are driven by audio analysis, not decorative sample data.
- AudioWorklet is used for master peak/RMS metering when supported; an AnalyserNode fallback is provided.
- The DynamicsCompressorNode is a safety limiter, not a substitute for a dedicated mastering limiter or true-peak processor.
- BPM estimation is signal-dependent; the ±2 BPM target must be evaluated on steady 4/4 recordings. Synthetic demo audio is for mixing interaction, not a BPM certification fixture.
- P2 stretch status: stereo WAV export is now implemented using OfflineAudioContext with PCM encoding in a dedicated Worker when supported. Four-stem slots and context-based prompt suggestions remain unimplemented. The export renders the current loaded tracks, gain, EQ, DJ filter, pitch/rate, crossfade and master limiter state from the start of each track; it does not capture a live recording or loop/cue automation.

## 11. Screen transitions

Screen navigation uses the Web Animations API: the outgoing page lifts and fades while the incoming page fades in with a restrained blur and scale settle. Rapid navigation cancels stale animations. Top navigation reflects the current destination. Buttons, dialogs, cards and toast notifications use short micro-interactions. The system respects the operating-system reduced-motion preference and the in-app Reduce Motion setting. These are UI transitions only; audio waveform, spectrum and level meters remain driven by the Web Audio graph. See `docs/UI-TRANSITIONS.md`.

## 12. Release verification status

Run `npm run verify`, then run `docs/TEST-PLAN.md`, `docs/MANUAL-VERIFICATION.md`, and `diagnostics.html`. Automated tests cover the local parser fixtures, audio graph structure, WAV decoding core, file validation, patch history and screen/source inventory. A real browser/device pass is still needed for codec variants, simultaneous output listening, offline reload, storage eviction recovery, assistive technology, memory profiling and Core Web Vitals. Do not represent a browser-dependent check as passed until it is recorded on the target device.

## 13. Included references

The `reference/` directory contains the supplied PRD DOCX and 22-screen dark UI PDF so the project can be reviewed without needing the original chat attachments. `docs/` contains architecture, ADRs, audio, storage, privacy, verification and GitHub Pages deployment notes. A root `.nojekyll` file keeps static assets untouched on GitHub Pages.

## Startup troubleshooting

See [`docs/BLANK-SCREEN-FIX.md`](./docs/BLANK-SCREEN-FIX.md) for the `file://` module restriction, the updated boot guard and recovery steps.


## Startup diagnostic behaviour
The PowerShell launcher starts a local server on port 8765 (or the next free port through 8775) to isolate this release from older localhost caches. Always open the exact URL printed by `START-WINDOWS.bat`. The classic boot guard dynamically imports `js/main.js`; it retains the first/root startup error and reports actual HTTP response codes and MIME types if mounting times out. Service Worker registration is non-blocking.


## 14. Advanced performance tools (Release 1.2.1)

- **DJ low-pass filter:** each deck has an independent low-pass filter from 100 Hz to 18 kHz, after the three-band EQ. The node is part of the persistent deck graph and its frequency is automated smoothly.
- **Pitch / playback rate:** each deck can run from 50% to 200% speed. Changes are ramped rather than applied as abrupt rate jumps.
- **Four hot cues per deck:** each cue slot stores a local track position. The first press stores a cue; subsequent presses jump back to it. Shift-click overwrites an existing cue. Cues persist in presets and sessions.
- **Four-beat loop:** creates a one-bar loop from the current deck BPM estimate (120 BPM fallback if no estimate is available). The loop follows playback-rate changes and can be toggled off.
- **Timed crossfade:** schedules an equal-power crossfader toward the opposite deck over 2–32 seconds. Both deck gains follow 64-point sine/cosine curves through the transition, avoiding the mid-transition dip caused by linear amplitude ramps. Cancel stops the scheduled movement at its current interpolated position, and the visible fader follows the live scheduled position.
- **Offline WAV export:** renders the loaded tracks from their starts through an OfflineAudioContext, including EQ, deck gain, DJ filter, playback rate, crossfade, master and limiter. It creates stereo 16-bit PCM WAV at 44.1 kHz, encoding through a Worker where available. A memory guard refuses exports estimated to require more than 256 MiB of transient render memory (roughly five minutes of stereo material, depending on browser). The export is a rendered mix, not a real-time recording.

To use the new functions, load audio on both decks and open **Advanced Mixer**. Deck loops, hot cues, filter and rate controls are available directly on each deck. Export may use considerable browser memory for long tracks; close other memory-intensive tabs before exporting longer sessions.


## 15. Release 1.2.1 refinements

- Slider reset is opt-in and limited to the three EQ bands. Double-clicking the deck gain, DJ filter, playback-rate or crossfader no longer snaps those controls to an unintended minimum.
- Timed transitions use equal-power sine/cosine automation across the full transition, not linear gain interpolation between endpoints. The UI crossfader mirrors the scheduled position on each animation frame, unless the user is actively dragging it.
- Clear all local data recursively removes the app-owned OPFS audio directory, all `pulse-studio-*` Cache Storage entries for this origin, the local IndexedDB database and its Service Worker registration.
- Service Worker cache namespace is `pulse-studio-v8` to replace the previous release's app shell.

- The Welcome screen includes **LOAD INCLUDED DEMO MIX**, which fetches both bundled WAVs from the app shell and loads them into Deck A and Deck B through the same validation/decode/persistence path used for user files.
#   p u l s e - s t u d i o  
 