# Pulse Studio — Performance report

**Status:** Source-level optimisations implemented; browser metrics NOT MEASURED.  
**Date:** 8 December 2026

| Metric | PRD target | Verified result |
|---|---:|---|
| INP p75 | <100 ms | NOT MEASURED |
| CLS | <0.05 | NOT MEASURED |
| Spectrum frame rate | >=58 FPS over a 60-second dual-deck run | NOT MEASURED |
| Rule parser to audible change | <150 ms | NOT MEASURED |
| Audio control latency | <30 ms user engineering target | NOT MEASURED |
| Playback long tasks | No long task >50 ms | NOT MEASURED |
| Repeated load/unload | No memory leak over 10 cycles | NOT MEASURED |

## Implemented performance decisions

- One AudioContext and reusable processing graph per application instance.
- One-shot AudioBufferSourceNodes are recreated for transport operations; filter/gain/analyser nodes are reused.
- AudioParam automation avoids immediate gain/EQ/crossfader jumps.
- Spectrum reads use reusable typed arrays and logarithmic aggregation.
- DJ low-pass filter and deck rate changes use AudioParam ramps.
- Timed crossfade uses 64-point precomputed sine/cosine equal-power curves for both deck gains, with a cancellable interpolated position reflected in the UI fader.
- Offline WAV export is bounded by a pre-allocation transient-memory guard and uses a Worker for PCM encoding when available.
- Waveform peak extraction and BPM estimation run in a Worker after decode.
- PCM WAV parsing runs in a dedicated Worker; compressed formats use the browser codec API.
- Static waveform strokes are cached; only the playhead is repainted during the animation frame.
- Canvas backing dimensions are observed through ResizeObserver and devicePixelRatio.
- Reduced-motion preference lowers spectrum update frequency.

The decisions above are code-level facts, not measured speed claims. Use Chrome DevTools Performance and Lighthouse on the target PC, capture 60 seconds of both decks playing, and enter measurements before declaring the PRD budgets passed.
