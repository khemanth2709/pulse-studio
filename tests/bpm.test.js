import test from "node:test";
import assert from "node:assert/strict";
import { estimateBpm } from "../js/audio/bpm.js";

function syntheticBeat(bpm, seconds = 24, sampleRate = 22050) {
  const samples = new Float32Array(Math.floor(seconds * sampleRate));
  const interval = 60 / bpm;
  for (let beat = 0; beat < seconds / interval; beat++) {
    const start = Math.round(beat * interval * sampleRate);
    for (let i = 0; i < Math.min(160, samples.length - start); i++) samples[start + i] += Math.exp(-i / 24) * 0.9;
  }
  return { samples, sampleRate };
}

test("BPM estimator detects steady synthetic 4/4 pulses near 120 BPM", () => {
  const { samples, sampleRate } = syntheticBeat(120);
  const bpm = estimateBpm(samples, sampleRate);
  assert.ok(bpm && Math.abs(bpm - 120) <= 2, `Expected near 120 BPM, got ${bpm}`);
});

test("BPM estimator rejects a signal too short for a stable estimate", () => {
  assert.equal(estimateBpm(new Float32Array(1000), 44100), null);
});
