import test from "node:test";
import assert from "node:assert/strict";
import { encodeFloat32Wav } from "../js/audio/wav-export-core.js";

test("encodes a stereo 16-bit PCM WAV with correct RIFF metadata", () => {
  const left = new Float32Array([-1, -0.5, 0, 0.5, 1]);
  const right = new Float32Array([1, 0.5, 0, -0.5, -1]);
  const buffer = encodeFloat32Wav([left, right], 44100);
  const view = new DataView(buffer);
  const text = (offset, length) => String.fromCharCode(...new Uint8Array(buffer, offset, length));
  assert.equal(text(0, 4), "RIFF"); assert.equal(text(8, 4), "WAVE"); assert.equal(text(36, 4), "data");
  assert.equal(view.getUint16(22, true), 2); assert.equal(view.getUint32(24, true), 44100);
  assert.equal(view.getUint16(34, true), 16); assert.equal(view.getUint32(40, true), 20);
  assert.equal(view.getInt16(44, true), -32768); assert.equal(view.getInt16(46, true), 32767);
});

test("duplicates mono is not done in the encoder and rejects malformed channels", () => {
  assert.throws(() => encodeFloat32Wav([]), /one or two channels/);
  assert.throws(() => encodeFloat32Wav([new Float32Array(2), new Float32Array(1)]), /equally sized/);
  assert.throws(() => encodeFloat32Wav([new Float32Array(2)], 1000), /sample rate/);
});

test("sanitises non-finite and out-of-range samples", () => {
  const buffer = encodeFloat32Wav([new Float32Array([NaN, Infinity, -Infinity, 2, -2])], 48000);
  const view = new DataView(buffer);
  assert.equal(view.getInt16(44, true), 0);
  assert.equal(view.getInt16(46, true), 0);
  assert.equal(view.getInt16(48, true), 0);
  assert.equal(view.getInt16(50, true), 32767);
  assert.equal(view.getInt16(52, true), -32768);
});
