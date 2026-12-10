# Local vibe prompting

## Supported action schema

- `eq`: deck A/B, band low/mid/high, gain dB -12..12.
- `gain`: deck A/B, linear value 0..1.5.
- `crossfade`: position 0..1, transition duration 0.5..32 seconds.
- `tempo`: deck A/B and target BPM 60..180.

Every model response is validated before preview. The model is used only when the browser reports an already-available on-device model. No prompt is sent to a remote service, and model download is not automatically initiated. The deterministic parser is the mandatory offline path.

## PRD Appendix B fixture coverage

The automated suite includes all twelve PRD fixture prompts: a warm lo-fi transition at 90 BPM, warmer, bass on Deck B, cut Deck A highs, quick switch, 85 BPM, match tempos, EQ reset, brighter/energetic, even blend, late-night radio and vague "make it better". The last case returns clarification suggestions and does not create arbitrary changes.

## Interpretation boundary

A rule parser maps known vocabulary; it is not a general language model. Ambiguous or unsupported statements should be clarified using suggestion chips. Tempo actions require loaded tracks and a detected source BPM before application; invalid or unavailable actions are not silently applied.
