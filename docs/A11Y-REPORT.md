# Pulse Studio — Accessibility status

**Status:** Accessibility features implemented; WCAG 2.2 AA NOT CERTIFIED.  
**Date:** 8 December 2026

## Implemented

- Skip-to-workspace link and semantic header/nav/main/section/aside/footer landmarks.
- Native buttons, selects, text areas, range inputs and confirmation dialog.
- Visible keyboard focus treatment.
- Labels for deck controls, EQ controls, gains, crossfader, filter/rate sliders, hot cues, loop toggles and waveform seek surfaces.
- Hot cue keyboard shortcuts 1–4 on the focused deck; Shift+1–4 replaces cue positions.
- Polite footer status region and assertive error feedback region.
- Keyboard shortcuts: Space, Q/W, arrow/Shift+arrow, Home/End, Ctrl/Cmd+K, Ctrl/Cmd+M, Ctrl/Cmd+Z, Ctrl/Cmd+Shift+Z and ?.
- Reduced-motion support and `prefers-contrast: more` styling.
- Responsive desktop and tablet deck layouts.

## Not verified

No axe scan, NVDA/VoiceOver walkthrough or rendered contrast measurement was completed in this environment. The waveform seek surface, live meter announcements, dialog focus return and every navigation path require a manual assistive-technology pass. Do not claim WCAG 2.2 AA compliance until those checks pass on supported browsers.
