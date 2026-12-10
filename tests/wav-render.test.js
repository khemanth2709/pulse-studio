import test from "node:test";
import assert from "node:assert/strict";
import { exportCurrentMix } from "../js/audio/wav-export.js";

class NodeMock {
  constructor() { this.connections = []; this.gain = { value: 1 }; this.frequency = { value: 0 }; this.Q = { value: 1 }; this.threshold = {}; this.knee = {}; this.ratio = {}; this.attack = {}; this.release = {}; this.playbackRate = { value: 1 }; this.type = ""; }
  connect(node) { this.connections.push(node); return node; }
  start() { this.started = true; }
}
class OfflineMock {
  static instances = [];
  constructor(channels, length, sampleRate) { this.channels = channels; this.length = length; this.sampleRate = sampleRate; this.nodes = []; OfflineMock.instances.push(this); }
  createGain() { const n = new NodeMock(); this.nodes.push(n); return n; }
  createDynamicsCompressor() { const n = new NodeMock(); this.nodes.push(n); return n; }
  createBufferSource() { const n = new NodeMock(); this.nodes.push(n); return n; }
  createBiquadFilter() { const n = new NodeMock(); this.nodes.push(n); return n; }
  async startRendering() { return { length: this.length, numberOfChannels: 2, copyFromChannel(target, channel) { target.fill(channel ? -0.25 : 0.25); } }; }
}

test("offline WAV export builds the mix graph from live deck settings and returns a playable PCM Blob", async () => {
  const original = globalThis.OfflineAudioContext;
  globalThis.OfflineAudioContext = OfflineMock;
  OfflineMock.instances.length = 0;
  try {
    const buffer = { duration: 0.1 };
    const engine = { decks: { A: { buffer }, B: { buffer } } };
    const state = {
      decks: {
        A: { gain: 0.7, eq: { low: 2, mid: 0, high: -2 }, filter: 5000, rate: 1 },
        B: { gain: 0.8, eq: { low: 0, mid: 1, high: 0 }, filter: 18000, rate: 1.2 }
      }, crossfade: 0.5, master: 0.75
    };
    const stages = [];
    const blob = await exportCurrentMix(engine, state, { onProgress: info => stages.push(info.stage) });
    assert.equal(blob.type, "audio/wav");
    assert.equal(blob.size, 44 + Math.ceil(0.1 * 44100) * 4);
    const bytes = new Uint8Array(await blob.arrayBuffer());
    assert.equal(String.fromCharCode(...bytes.slice(0, 4)), "RIFF");
    assert.equal(String.fromCharCode(...bytes.slice(8, 12)), "WAVE");
    const offline = OfflineMock.instances[0];
    assert.equal(offline.sampleRate, 44100);
    assert.equal(offline.nodes.filter(node => node.started).length, 2);
    assert.ok(offline.nodes.some(node => node.type === "lowpass" && node.frequency.value === 5000));
    assert.deepEqual(stages, ["render", "encode", "complete"]);
  } finally { globalThis.OfflineAudioContext = original; }
});

test("offline export refuses to run without an audio buffer or OfflineAudioContext", async () => {
  const original = globalThis.OfflineAudioContext;
  globalThis.OfflineAudioContext = OfflineMock;
  try { await assert.rejects(exportCurrentMix({ decks: { A: {}, B: {} } }, { decks: {} }), /Load at least one audio track/); }
  finally { globalThis.OfflineAudioContext = original; }
});

test("offline render rejects a mix that would exceed the memory budget before allocation", async () => {
  const original = globalThis.OfflineAudioContext; globalThis.OfflineAudioContext = OfflineMock; OfflineMock.instances.length = 0;
  try {
    const buffer = { duration: 600 };
    await assert.rejects(exportCurrentMix({ decks: { A: { buffer }, B: {} } }, { decks: { A: { rate: 1 } } }), /temporary render memory/);
    assert.equal(OfflineMock.instances.length, 0);
  } finally { globalThis.OfflineAudioContext = original; }
});
