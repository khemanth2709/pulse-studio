import test from "node:test";
import assert from "node:assert/strict";
import { AudioEngine } from "../js/audio/engine.js";

class FakeParam {
  constructor(value = 0) { this.value = value; this.calls = []; }
  cancelScheduledValues(time) { this.calls.push(["cancel", time]); }
  cancelAndHoldAtTime(time) { this.calls.push(["hold", time]); }
  cancelAndHoldAtTime(time) { this.calls.push(["hold", time]); }
  setValueAtTime(value, time) { this.value = value; this.calls.push(["set", value, time]); }
  setTargetAtTime(value, time, constant) { this.value = value; this.calls.push(["target", value, time, constant]); }
  linearRampToValueAtTime(value, time) { this.value = value; this.calls.push(["ramp", value, time]); }
  setValueCurveAtTime(values, time, duration) { this.value = values.at(-1); this.calls.push(["curve", Float32Array.from(values), time, duration]); }
}
class FakeNode {
  constructor() { this.connections = []; }
  connect(node) { this.connections.push(node); return node; }
  disconnect() { this.connections = []; }
}
class FakeAudioContext {
  constructor(options) { this.options = options; this.currentTime = 1; this.state = "suspended"; this.destination = new FakeNode(); }
  createGain() { const n = new FakeNode(); n.gain = new FakeParam(1); return n; }
  createBiquadFilter() { const n = new FakeNode(); n.frequency = new FakeParam(0); n.Q = new FakeParam(1); n.gain = new FakeParam(0); return n; }
  createAnalyser() { const n = new FakeNode(); n.fftSize = 2048; n.frequencyBinCount = 1024; n.getByteFrequencyData = data => data.fill(0); n.getFloatTimeDomainData = data => data.fill(0); return n; }
  createDynamicsCompressor() { const n = new FakeNode(); for (const p of ["threshold", "knee", "ratio", "attack", "release"]) n[p] = new FakeParam(); return n; }
  createBufferSource() { const n = new FakeNode(); n.playbackRate = new FakeParam(1); n.startCount = 0; n.start = () => n.startCount++; n.stop = () => {}; return n; }
  async resume() { this.state = "running"; }
  async close() { this.state = "closed"; }
}

test("builds one reusable dual-deck graph with specified EQ frequencies and limiter", async () => {
  const original = globalThis.window;
  globalThis.window = { AudioContext: FakeAudioContext };
  try {
    const engine = new AudioEngine();
    await engine.init({ resume: false });
    assert.equal(engine.ctx.state, "suspended", "decode/restore initialization must not force playback");
    assert.equal(engine.ctx.options.latencyHint, "interactive");
    assert.equal(engine.decks.A.eq.low.frequency.value, 250);
    assert.equal(engine.decks.A.eq.mid.frequency.value, 1000);
    assert.equal(engine.decks.A.eq.high.frequency.value, 4000);
    assert.equal(engine.decks.B.eq.low.frequency.value, 250);
    assert.equal(engine.limiter.ratio.value, 20);
    assert.ok(engine.master.connections.includes(engine.limiter));
    assert.ok(engine.masterAnalyser.connections.includes(engine.ctx.destination));
    await engine.close();
  } finally { globalThis.window = original; }
});

test("crossfader follows an equal-power curve at the centre and endpoints", async () => {
  const original = globalThis.window;
  globalThis.window = { AudioContext: FakeAudioContext };
  try {
    const engine = new AudioEngine(); await engine.init({ resume: false });
    engine.setCrossfade(0.5, 0.1);
    assert.ok(Math.abs(engine.decks.A.xfade.gain.value - Math.SQRT1_2) < 1e-6);
    assert.ok(Math.abs(engine.decks.B.xfade.gain.value - Math.SQRT1_2) < 1e-6);
    engine.setCrossfade(0);
    assert.equal(engine.decks.A.xfade.gain.value, 1);
    assert.equal(engine.decks.B.xfade.gain.value, 0);
    engine.setCrossfade(1);
    assert.equal(engine.decks.A.xfade.gain.value, 0);
    assert.equal(engine.decks.B.xfade.gain.value, 1);
    await engine.close();
  } finally { globalThis.window = original; }
});

test("deck playback creates a fresh one-shot source for replay and clamps EQ/rate", async () => {
  const original = globalThis.window;
  globalThis.window = { AudioContext: FakeAudioContext };
  try {
    const engine = new AudioEngine(); await engine.init();
    const deck = engine.decks.A;
    deck.load({ duration: 30 });
    assert.equal(deck.play(), true);
    const first = deck.source;
    deck.setEQ("low", 20);
    assert.equal(deck.eq.low.gain.value, 12);
    deck.setRate(9);
    assert.equal(deck.rate, 2);
    deck.pause();
    assert.equal(deck.play(), true);
    assert.notEqual(deck.source, first);
    await engine.close();
  } finally { globalThis.window = original; }
});


test("playback-rate automation retains an accurate integrated playhead position", async () => {
  const original = globalThis.window;
  globalThis.window = { AudioContext: FakeAudioContext };
  try {
    const engine = new AudioEngine(); await engine.init();
    const deck = engine.decks.A; deck.load({ duration: 60 }); deck.play();
    engine.ctx.currentTime = 1.04;
    deck.setRate(2, 0.08);
    engine.ctx.currentTime = 1.08;
    assert.ok(Math.abs(deck.position() - 0.09) < 0.001, `Expected integrated position near 0.09s, got ${deck.position()}`);
    await engine.close();
  } finally { globalThis.window = original; }
});

test("cue point stores the live position and can be recalled", async () => {
  const original = globalThis.window;
  globalThis.window = { AudioContext: FakeAudioContext };
  try {
    const engine = new AudioEngine(); await engine.init();
    const deck = engine.decks.A; deck.load({ duration: 30 }); deck.seek(8); deck.setCue(); deck.seek(2);
    deck.returnToCue(); assert.equal(deck.position(), 8);
    await engine.close();
  } finally { globalThis.window = original; }
});

test("DJ low-pass filter is part of each persistent deck graph and clamps safe cutoff", async () => {
  const original = globalThis.window; globalThis.window = { AudioContext: FakeAudioContext };
  try {
    const engine = new AudioEngine(); await engine.init({ resume: false });
    assert.equal(engine.decks.A.filter.type, "lowpass");
    assert.ok(engine.decks.A.eq.high.connections.includes(engine.decks.A.filter));
    engine.decks.A.setFilter(50); assert.equal(engine.decks.A.filter.frequency.value, 100);
    engine.decks.B.setFilter(25000); assert.equal(engine.decks.B.filter.frequency.value, 18000);
    await engine.close();
  } finally { globalThis.window = original; }
});

test("four-beat loop points are applied and playhead wraps inside the loop", async () => {
  const original = globalThis.window; globalThis.window = { AudioContext: FakeAudioContext };
  try {
    const engine = new AudioEngine(); await engine.init();
    const deck = engine.decks.A; deck.load({ duration: 30 }); deck.seek(8);
    assert.equal(deck.setLoop(8, 10, true), true);
    assert.equal(deck.source, null);
    deck.play(); assert.equal(deck.source.loop, true); assert.equal(deck.source.loopStart, 8); assert.equal(deck.source.loopEnd, 10);
    engine.ctx.currentTime = 3; // 2 seconds elapsed since the fake context started at t=1.
    assert.equal(deck.position(), 8);
    deck.setLoop(0, 0, false); assert.equal(deck.source.loop, false);
    await engine.close();
  } finally { globalThis.window = original; }
});

test("timed crossfade reports intermediate position and can be cancelled smoothly", async () => {
  const original = globalThis.window; globalThis.window = { AudioContext: FakeAudioContext };
  try {
    const engine = new AudioEngine(); await engine.init({ resume: false });
    engine.setCrossfade(1, 4); engine.ctx.currentTime = 3;
    assert.equal(engine.getCrossfadePosition(), 0.75);
    engine.setCrossfade(0.75, 0.02);
    assert.equal(engine.getCrossfadePosition(), 0.75);
    await engine.close();
  } finally { globalThis.window = original; }
});


test("timed crossfade follows an equal-power curve throughout the transition", async () => {
  const original = globalThis.window; globalThis.window = { AudioContext: FakeAudioContext };
  try {
    const engine = new AudioEngine(); await engine.init({ resume: false });
    engine.setCrossfade(1, 4);
    const a = engine.decks.A.xfade.gain.calls.findLast(call => call[0] === "curve")[1];
    const b = engine.decks.B.xfade.gain.calls.findLast(call => call[0] === "curve")[1];
    assert.equal(a.length, 65); assert.equal(b.length, 65);
    for (const index of [0, 16, 32, 48, 64]) assert.ok(Math.abs(a[index] ** 2 + b[index] ** 2 - 1) < 1e-5);
    await engine.close();
  } finally { globalThis.window = original; }
});
