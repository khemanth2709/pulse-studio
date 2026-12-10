# Pulse Studio UI transition system

The application uses a native Web Animations API page transition in `PulseApp.go()`.

- New screens enter with a short upward fade, subtle scale and blur reduction.
- Previous screens exit with a short opacity and lift transition, then are removed from layout.
- Fast successive navigation cancels the previous animation before starting the next one.
- The currently selected top navigation item receives an active underline and `aria-current="page"`.
- Dialogs and toast notifications have restrained entrance motion.
- Panels, decks and controls use short hover/focus transitions rather than large decorative movement.
- `prefers-reduced-motion` and the in-app Reduce Motion setting disable the nonessential animations.

No animation is used to simulate audio analysis or playback. The audio spectrum, waveform, playhead and meters remain driven by the actual audio graph.
