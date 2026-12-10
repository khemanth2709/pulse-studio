import { decodeWavArrayBuffer } from "../audio/wav-decoder-core.js";
self.onmessage = ({ data }) => {
  const { id, buffer } = data || {};
  try {
    const result = decodeWavArrayBuffer(buffer);
    self.postMessage({ id, ok: true, sampleRate: result.sampleRate, frames: result.frames, duration: result.duration, channels: result.channels }, result.channels.map(channel => channel.buffer));
  } catch (error) {
    self.postMessage({ id, ok: false, error: error?.message || "WAV decoding failed." });
  }
};
