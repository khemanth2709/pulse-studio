import test from "node:test";import assert from "node:assert/strict";import {parsePrompt} from "../js/ai/fallback-parser.js";
const state={decks:{A:{},B:{}}};
test("warm prompt creates warm EQ actions",()=>{const p=parsePrompt("make it warmer",state);assert.ok(p.actions.some(a=>a.type==="eq"&&a.band==="high"&&a.gainDb<0))});
test("BPM prompt extracts tempo",()=>{const p=parsePrompt("slow it to 90 BPM",state);assert.ok(p.actions.some(a=>a.type==="tempo"&&a.bpm===90))});
test("transition prompt creates crossfade",()=>{const p=parsePrompt("transition smoothly to the next track",state);assert.ok(p.actions.some(a=>a.type==="crossfade"&&a.durationSec===10))});
test("EQ reset returns zero",()=>{const p=parsePrompt("reset both equalizers",state);assert.equal(p.actions.filter(a=>a.type==="eq").length,6);assert.ok(p.actions.every(a=>a.gainDb===0))});
