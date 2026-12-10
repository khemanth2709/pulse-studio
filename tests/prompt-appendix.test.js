import test from "node:test";
import assert from "node:assert/strict";
import { parsePrompt } from "../js/ai/fallback-parser.js";

const state = { focus: "A", decks: { A: { bpm: 124 }, B: { bpm: 122 } } };
const cases = [
  ["Smoothly transition to a lo-fi rainy night EQ at 90 BPM", p => p.actions.some(a => a.type === "crossfade" && a.durationSec >= 8 && a.durationSec <= 12) && p.actions.some(a => a.type === "eq" && a.band === "high" && a.gainDb <= -4) && p.actions.some(a => a.type === "tempo" && a.bpm === 90)],
  ["Make it warmer", p => p.actions.some(a => a.type === "eq" && a.band === "high" && a.gainDb <= -3) && p.actions.some(a => a.type === "eq" && a.band === "low" && a.gainDb >= 2)],
  ["More bass on deck B", p => p.actions.some(a => a.type === "eq" && a.deck === "B" && a.band === "low" && a.gainDb >= 4)],
  ["Cut the highs on A", p => p.actions.some(a => a.type === "eq" && a.deck === "A" && a.band === "high" && a.gainDb <= -6)],
  ["Switch to the other track quickly", p => p.actions.some(a => a.type === "crossfade" && a.position === 1 && a.durationSec === 2)],
  ["Slow it down to 85", p => p.actions.some(a => a.type === "tempo" && a.deck === "A" && a.bpm === 85)],
  ["Match the tempos", p => p.actions.some(a => a.type === "tempo" && a.deck === "B" && a.bpm === 124)],
  ["Reset the EQ", p => p.actions.filter(a => a.type === "eq").length === 6 && p.actions.every(a => a.type !== "eq" || a.gainDb === 0)],
  ["Brighter and more energetic", p => p.actions.some(a => a.type === "eq" && a.band === "high" && a.gainDb >= 3) && p.actions.some(a => a.type === "eq" && a.band === "mid" && a.gainDb >= 1)],
  ["Blend both tracks evenly", p => p.actions.some(a => a.type === "crossfade" && a.position === 0.5)],
  ["Make it sound like late-night radio", p => ["low", "mid", "high"].every(b => p.actions.some(a => a.type === "eq" && a.band === b))],
  ["Make it better", p => p.actions.length === 0 && p.suggestions.length >= 3]
];
for (const [prompt, check] of cases) test(`Appendix B: ${prompt}`, () => assert.ok(check(parsePrompt(prompt, state)), "Expected the prompt plan to match the PRD fixture"));
