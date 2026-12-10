# Manual Release Verification Checklist

Run these checks in Chrome 148+ desktop first, then repeat compatibility checks in current Firefox and Safari. Use local files you own or have permission to use.

## 1. Install / offline

- [ ] Clear site data; start `START-WINDOWS.bat`; open the exact URL printed by the launcher (normally `http://127.0.0.1:8765/`).
- [ ] Confirm no console errors and Service Worker is activated/controlling the app.
- [ ] Reload once online, switch DevTools Network to Offline, reload again.
- [ ] Navigate through every screen; confirm app shell and controls remain available offline.

## 2. Audio / mixing

- [ ] On Welcome, use LOAD INCLUDED DEMO MIX and confirm the two demo WAV tracks appear in separate decks. Then load one WAV file into Deck A and one MP3 file into Deck B.
- [ ] Repeat with FLAC, OGG and M4A samples where browser codecs support them.
- [ ] Try a corrupted file, unsupported extension, file >200 MB and a track >20 minutes.
- [ ] Play both decks, pause independently, cue, click waveform to seek, and use arrow/Home/End on the waveform.
- [ ] Sweep crossfader slowly from A to B and confirm center balance; listen for clicks at both ends and at fast movement.
- [ ] Adjust each low/mid/high band; verify the low shelf at 250 Hz, mid peaking filter at 1 kHz and high shelf at 4 kHz; reset via double-click or Enter.
- [ ] Adjust deck gains and master; inspect peak/RMS meter and confirm no audible clipping at aggressive levels.
- [ ] Confirm the live spectrum reflects the combined live output and responds while both decks play.

## 3. Prompts / history

- [ ] Run all 12 Appendix B prompts from the PRD with AI unavailable.
- [ ] Inspect every plan before applying; cancel one plan and apply another.
- [ ] Undo and redo the applied plan; confirm the audible processing parameters revert and reapply.
- [ ] Test an ambiguous prompt and use one of its suggestions.
- [ ] Save, update, load and delete a preset.
- [ ] Save a session, close the browser, reopen the site and restore both decks without selecting the files again.
- [ ] Try storage quota warning and clear-all-local-data confirmation.

## 4. Keyboard / accessibility

- [ ] Complete the mixing flow using keyboard only.
- [ ] Verify Space, Q/W, arrow and Shift+arrow, Home/End, Ctrl/Cmd+K, Ctrl/Cmd+M, Ctrl/Cmd+Z, Ctrl/Cmd+Shift+Z and ?.
- [ ] Test status/error announcements and dialog focus management with NVDA or VoiceOver.
- [ ] Run axe; remediate every critical/serious issue and measure text/control contrast.
- [ ] Test reduced-motion and high-contrast preferences.

## 5. Performance / lifecycle

- [ ] Capture 60 seconds of simultaneous dual-deck playback; verify >=58 fps and no playback long task >50 ms.
- [ ] Measure INP <100 ms p75, CLS <0.05, prompt-to-audible fallback <150 ms and audio control latency target.
- [ ] Load/unload/replace tracks 10 times; inspect detached DOM, workers, object URLs and AudioContexts for leaks.
- [ ] Resize from desktop to tablet width; verify no overlap or horizontal overflow.

Record browser name/version, OS, test file details, measured values, screenshots and console errors. Do not mark a checklist item passed without recording observed evidence.


## Navigation transitions
- Open ALL SCREENS and visit each of the 22 destinations in sequence.
- Confirm page transitions are smooth, do not leave ghost pages and do not interrupt audio playback.
- Repeat with Reduce Motion enabled.

## Release 1.2.1 performance-tool checks
1. Load both demo WAV files. Start each deck and verify independent play/pause, waveform seek and levels.
2. Sweep the DJ FILTER control from 100 Hz to 18 kHz on each deck. Confirm the audible low-pass effect changes smoothly and independently.
3. Move the PITCH / RATE slider to 90%, then 110%. Confirm the audio speed and pitch change smoothly, and the readout matches the control.
4. Set Deck A hot cue 1 at a known position. Seek elsewhere and click cue 1 to return. Hold Shift and click cue 1 to overwrite it. Repeat with the other slots and Deck B.
5. With a track loaded and a BPM estimate visible, enable the four-beat loop. Confirm the playhead wraps at the loop end. Disable the loop and confirm playback continues to the track end.
6. Open Advanced Mixer, schedule an 8-second transition, then cancel it part-way through. Confirm the fader stops at the current position rather than jumping to either endpoint; inspect that the transition follows an equal-power curve through its midpoint.
7. Export a short two-deck mix to WAV. Play the resulting file in a separate player. Verify that it has stereo PCM audio and reflects the deck gain, EQ, DJ filter, playback rate, crossfade and master settings.
8. Attempt to export a long mix. Confirm the memory guard refuses the allocation with a clear message rather than allowing the tab to run out of memory.

9. Double-click EQ controls and confirm they return to 0 dB. Double-click the deck gain, filter, pitch/rate and crossfader controls and confirm they do not unexpectedly jump to minimum values.
10. Use Settings → Clear all local data; verify that the `pulse-studio-*` cache, app database, app-owned OPFS audio folder and Service Worker registration are removed.
