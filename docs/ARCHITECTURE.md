# Pulse Studio architecture

## Architecture objective

Pulse Studio is a local-first browser workstation. The browser is both the application runtime and the data boundary: imported audio, decoded samples, mix state, prompts, presets and sessions remain in the current browser origin. The shipped application has no server API, analytics endpoint, account system or remote audio transport.

## Runtime layers

1. **Semantic shell** — `index.html`, `manifest.webmanifest`, native dialogs, landmarks and the Service Worker registration.
2. **Custom-element UI** — `js/components/pulse-app.js` owns the 22 ordered screen destinations, UI event binding, focus handling, navigation and visual feedback.
3. **State and history** — `js/store/store.js` exposes reactive state with Proxy traps, batched change notifications, grouped slider transactions and reversible object patches from `js/store/patches.js`.
4. **Domain services** — `js/audio/` owns the dual-deck processing graph, file validation, PCM WAV worker decoding and tempo analysis; `js/ai/` owns safe plan parsing and validation; `js/storage/` owns IndexedDB and OPFS operations.
5. **Background work** — dedicated workers compute waveform peaks and tempo, decode PCM WAV, and meter the master signal through AudioWorklet.
6. **Platform integration** — `sw.js` caches the application shell; IndexedDB and OPFS are managed by browser APIs.

## Main data flow

A control event updates Store state. The Store creates one patch-history entry (or amends the active range transaction) and emits a microtask notification. The component updates visible values and applies the corresponding AudioParam change. A debounced autosave stores a serialisable snapshot. AudioBuffer and AudioNode references are deliberately kept out of persisted state; the persisted deck references a local audio-file ID.

## Audio graph

Each deck has a replaceable AudioBufferSourceNode and a persistent chain:

`source -> trim GainNode -> low shelf 250 Hz -> peaking 1 kHz -> high shelf 4 kHz -> DJ low-pass filter (100 Hz–18 kHz) -> deck AnalyserNode -> crossfade GainNode -> master GainNode`

The master chain is:

`master GainNode -> DynamicsCompressorNode safety limiter -> AudioWorklet meter (when supported) -> master AnalyserNode -> destination`

A source node is created for every play/resume/seek because AudioBufferSourceNode is one-shot. Deck EQ, deck gain, crossfade, master volume and playback rate are automated; the graph nodes are reused.

## Decode and analysis boundary

PCM WAV decoding is implemented in `js/workers/wav-decode.worker.js` and materialised as an AudioBuffer on the main thread. For MP3, FLAC, OGG and M4A, the application uses the browser's native `decodeAudioData` codec path; browser codec availability varies. After decoding, copied PCM samples are transferred to `js/workers/decode.worker.js` for waveform peak and BPM estimation. This keeps expensive analysis away from the UI thread, but native compressed-format decoding is not claimed to be worker-based.

## Prompt pipeline

`interpretPrompt()` uses Chrome's LanguageModel Prompt API only when the API reports that an on-device model is already available. It does not silently fetch a model. Otherwise the offline parser in `fallback-parser.js` produces the same action structure. `validatePlan()` clamps values and drops unrecognised actions. The preview must be explicitly applied; one `applyPlan()` call creates one undo step.

## Persistence

- Audio bytes: OPFS first; IndexedDB Blob fallback.
- Presets: IndexedDB `presets` object store.
- Sessions: IndexedDB `sessions` object store, bounded to the latest 20.
- Audio metadata / fallback Blobs: IndexedDB `audio` object store.
- Autosave / user settings: IndexedDB `settings` object store.

IndexedDB schema migration is performed in `onupgradeneeded`. Session restoration resolves each deck's file ID, reads the local file, decodes it again, restores the saved play position and reapplies mixer state. If the browser removed or could not persist the file, the UI explains that the original must be selected again.

## Main constraints

No framework, transpiler, runtime package, CDN script, external font, analytics, cloud AI or backend is shipped. Development-only tooling is optional and not part of the browser bundle.

## Release 1.2.x modules and refinements
- `js/audio/filter-scale.js` maps the deck DJ filter slider logarithmically between 100 Hz and 18 kHz.
- `js/audio/wav-export.js` builds a separate OfflineAudioContext graph from the two loaded deck buffers and current static mixer settings.
- `js/audio/wav-export-core.js` encodes stereo Float32 channel data as 16-bit PCM WAV.
- `js/workers/wav-export.worker.js` performs PCM encoding off the main thread when Workers are available.
- The Web Audio deck chain contains its low-pass DJ filter after the required 3-band EQ. The same control state is stored in IndexedDB presets and sessions.

- Timed crossfades precompute 64-point sine/cosine gain curves for both decks so the combined gain power stays equal through the transition. The on-screen crossfader reads the same scheduled position.
- Reset-to-flat on double-click is restricted to EQ controls. Clear-all removes the full `pulse-studio-*` cache namespace, app-owned audio OPFS directory and app Service Worker.
