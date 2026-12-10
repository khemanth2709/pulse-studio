# ADR-002 — Audio concurrency and worker boundaries

Status: Accepted with browser fallback

The reusable audio graph and AudioParams live on the main thread because Web Audio nodes are controlled there. PCM WAV parsing, waveform peak extraction and BPM estimation execute in dedicated workers. The master meter uses AudioWorklet when available. Compressed formats use native `decodeAudioData` because a complete container demuxer is not included; the codec decode path is therefore browser-managed and may run on the browser's internal media threads.
