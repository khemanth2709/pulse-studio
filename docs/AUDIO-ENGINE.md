# Audio engine implementation notes

## Mix controls

- Deck gain: 0 to 1.5 linear gain.
- Master: 0 to 1 linear gain.
- Low shelf: 250 Hz; mid peak: 1 kHz / Q 0.8; high shelf: 4 kHz.
- Each EQ band is clamped to -12 dB through +12 dB.
- Crossfader position is 0 to 1. The left gain is `cos(position * PI / 2)` and the right gain is `sin(position * PI / 2)`; both are approximately 0.707 at the centre.
- The master DynamicsCompressorNode is configured as a high-ratio safety limiter. It is not a substitute for mastering or a hardware true-peak limiter.
- AudioWorklet metering posts peak and RMS values at approximately 30 updates per second. A master analyser fallback exists when AudioWorklet is unavailable.

## Transport details

Deck position is derived from the audio context clock, the source offset and playback-rate segments. Rate changes use an AudioParam ramp and the transport calculation integrates the ramp so the visual playhead tracks the audio position. Seeking pauses and replaces the one-shot source while preserving the prior playing state. Cue stores a cue point while playing and returns to it while paused.

## Browser audio activation

Browsers gate audible playback behind user activation. Loading and decoding a local file does not automatically start sound. The first Play action resumes the AudioContext. If the browser suspends the context, the next user playback action resumes it.

## Codec caveat

A file extension is an input filter, not a codec guarantee. The browser must support the actual codec/profile contained in MP3, FLAC, OGG or M4A. Decoder errors are caught and shown as a local error state. PCM WAV supports 8/16/24/32-bit integer and 32-bit float in the worker decoder; other WAV encodings fall back to native browser decode where possible.


## Release 1.2.1 performance additions
The permanent deck chain now includes an independent low-pass DJ filter after the 3-band EQ. Hot cues are stored as positions in session state and recalled by restarting a deck source at the cue position. The four-beat loop uses `AudioBufferSourceNode.loop`, `loopStart`, and `loopEnd`; the playhead calculation wraps within the active loop. Pitch/rate changes use a ramp on the active source's playbackRate.

Timed crossfades track their start/end times and provide an interpolated current fader position for cancellation. Offline WAV rendering uses a separate OfflineAudioContext graph; it does not mutate the live audio graph. PCM encoding moves to a dedicated Worker when Workers are available.

- Timed crossfade automation uses 64-point equal-power curves rather than linear deck-gain ramps, avoiding a centre-volume dip through the scheduled transition.
