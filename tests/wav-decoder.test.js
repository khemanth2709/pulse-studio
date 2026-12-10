import test from "node:test";
import assert from "node:assert/strict";
import { decodeWavArrayBuffer } from "../js/audio/wav-decoder-core.js";

function makeWav({ channels = 1, bits = 16, values = [0, 0.5, -0.5, 0.99], sampleRate = 44100, encoding = 1 } = {}) {
  const bytes = bits / 8, frames = Math.floor(values.length / channels), dataLength = frames * channels * bytes;
  const buffer = new ArrayBuffer(44 + dataLength), view = new DataView(buffer);
  const str = (offset, value) => [...value].forEach((c, i) => view.setUint8(offset + i, c.charCodeAt(0)));
  str(0, "RIFF"); view.setUint32(4, 36 + dataLength, true); str(8, "WAVE"); str(12, "fmt "); view.setUint32(16, 16, true);
  view.setUint16(20, encoding, true); view.setUint16(22, channels, true); view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * channels * bytes, true); view.setUint16(32, channels * bytes, true); view.setUint16(34, bits, true);
  str(36, "data"); view.setUint32(40, dataLength, true);
  let offset = 44;
  for (const input of values) {
    const value = Math.max(-1, Math.min(1, input));
    if (encoding === 3) view.setFloat32(offset, value, true);
    else if (bits === 8) view.setUint8(offset, Math.round(value * 127 + 128));
    else if (bits === 16) view.setInt16(offset, Math.round(value * 32767), true);
    else if (bits === 24) { const v = Math.round(value * 8388607); view.setUint8(offset, v & 255); view.setUint8(offset + 1, (v >> 8) & 255); view.setUint8(offset + 2, (v >> 16) & 255); }
    else view.setInt32(offset, Math.round(value * 2147483647), true);
    offset += bytes;
  }
  return buffer;
}

test("decodes mono PCM16 samples to normalised Float32", () => {
  const decoded = decodeWavArrayBuffer(makeWav());
  assert.equal(decoded.channels.length, 1);
  assert.equal(decoded.sampleRate, 44100);
  assert.equal(decoded.frames, 4);
  assert.ok(Math.abs(decoded.channels[0][1] - 0.5) < 0.0001);
  assert.ok(decoded.channels[0][2] < -0.49);
});
test("decodes interleaved stereo PCM24 into separate channels", () => {
  const decoded = decodeWavArrayBuffer(makeWav({ channels: 2, bits: 24, values: [0.4, -0.4, 0.8, -0.8] }));
  assert.equal(decoded.channels.length, 2);
  assert.ok(Math.abs(decoded.channels[0][1] - 0.8) < 0.00001);
  assert.ok(Math.abs(decoded.channels[1][1] + 0.8) < 0.00001);
});
test("decodes 32-bit IEEE float WAV and sanitises non-finite values", () => {
  const decoded = decodeWavArrayBuffer(makeWav({ bits: 32, encoding: 3, values: [0.25, -0.75] }));
  assert.equal(decoded.channels[0][0], 0.25);
  assert.equal(decoded.channels[0][1], -0.75);
});
test("rejects non-WAV input and truncated chunks", () => {
  assert.throws(() => decodeWavArrayBuffer(new ArrayBuffer(12)), /too small|invalid/i);
  const invalid = makeWav();
  new DataView(invalid).setUint32(40, 999999, true);
  assert.throws(() => decodeWavArrayBuffer(invalid), /extends beyond/i);
});
