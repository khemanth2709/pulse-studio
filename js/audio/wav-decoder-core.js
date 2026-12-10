/** Minimal RIFF/WAVE PCM decoder. Supports PCM 8/16/24/32-bit and IEEE float 32-bit. */
const FOURCC = (view, offset) => String.fromCharCode(
  view.getUint8(offset), view.getUint8(offset + 1), view.getUint8(offset + 2), view.getUint8(offset + 3)
);

export function decodeWavArrayBuffer(buffer) {
  if (!(buffer instanceof ArrayBuffer) || buffer.byteLength < 44) throw new Error("WAV file is too small or invalid.");
  const view = new DataView(buffer);
  if (FOURCC(view, 0) !== "RIFF" || FOURCC(view, 8) !== "WAVE") throw new Error("File is not a RIFF/WAVE audio file.");
  let offset = 12, format = null, dataOffset = -1, dataLength = 0;
  while (offset + 8 <= view.byteLength) {
    const id = FOURCC(view, offset), length = view.getUint32(offset + 4, true), body = offset + 8;
    if (body + length > view.byteLength) throw new Error(`WAV chunk ${id} extends beyond the file.`);
    if (id === "fmt ") {
      if (length < 16) throw new Error("WAV format chunk is incomplete.");
      let audioFormat = view.getUint16(body, true);
      const channels = view.getUint16(body + 2, true);
      const sampleRate = view.getUint32(body + 4, true);
      const blockAlign = view.getUint16(body + 12, true);
      const bitsPerSample = view.getUint16(body + 14, true);
      if (audioFormat === 0xfffe && length >= 40) audioFormat = view.getUint16(body + 24, true);
      format = { audioFormat, channels, sampleRate, blockAlign, bitsPerSample };
    } else if (id === "data") { dataOffset = body; dataLength = length; }
    offset = body + length + (length & 1);
  }
  if (!format || dataOffset < 0) throw new Error("WAV file is missing its format or sample data chunk.");
  const { audioFormat, channels, sampleRate, blockAlign, bitsPerSample } = format;
  if (channels < 1 || channels > 8) throw new Error(`Unsupported WAV channel count: ${channels}.`);
  if (sampleRate < 8000 || sampleRate > 192000) throw new Error(`Unsupported WAV sample rate: ${sampleRate}.`);
  if (![1, 3].includes(audioFormat)) throw new Error(`Unsupported WAV encoding: ${audioFormat}. Use PCM or IEEE float WAV.`);
  if (audioFormat === 1 && ![8, 16, 24, 32].includes(bitsPerSample)) throw new Error(`Unsupported PCM bit depth: ${bitsPerSample}.`);
  if (audioFormat === 3 && bitsPerSample !== 32) throw new Error(`Only 32-bit float WAV is supported by the worker decoder.`);
  const bytesPerSample = bitsPerSample / 8;
  if (blockAlign !== channels * bytesPerSample) throw new Error("WAV block alignment is inconsistent with the channel format.");
  const frames = Math.floor(dataLength / blockAlign);
  if (frames <= 0) throw new Error("WAV file contains no complete audio frames.");
  const output = Array.from({ length: channels }, () => new Float32Array(frames));
  let cursor = dataOffset;
  for (let frame = 0; frame < frames; frame++) {
    for (let channel = 0; channel < channels; channel++) {
      let sample;
      if (audioFormat === 3) sample = view.getFloat32(cursor, true);
      else if (bitsPerSample === 8) sample = (view.getUint8(cursor) - 128) / 128;
      else if (bitsPerSample === 16) sample = view.getInt16(cursor, true) / 32768;
      else if (bitsPerSample === 24) {
        let value = view.getUint8(cursor) | (view.getUint8(cursor + 1) << 8) | (view.getUint8(cursor + 2) << 16);
        if (value & 0x800000) value |= 0xff000000;
        sample = value / 8388608;
      } else sample = view.getInt32(cursor, true) / 2147483648;
      output[channel][frame] = Number.isFinite(sample) ? Math.max(-1, Math.min(1, sample)) : 0;
      cursor += bytesPerSample;
    }
  }
  return { sampleRate, channels: output, frames, duration: frames / sampleRate, format: "wav-pcm-worker" };
}
