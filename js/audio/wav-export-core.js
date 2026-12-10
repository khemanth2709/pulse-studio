/** Encode one or two Float32 PCM channels as a standards-compliant 16-bit PCM WAV. */
export function encodeFloat32Wav(channels, sampleRate = 44100) {
  if (!Array.isArray(channels) || channels.length < 1 || channels.length > 2) throw new TypeError("WAV export requires one or two channels.");
  const length = channels[0]?.length ?? 0;
  if (!length || channels.some(channel => !(channel instanceof Float32Array) || channel.length !== length)) throw new TypeError("All WAV channels must be equally sized Float32Array instances.");
  if (!Number.isFinite(sampleRate) || sampleRate < 8000 || sampleRate > 192000) throw new RangeError("Unsupported WAV sample rate.");
  const numChannels = channels.length, bitsPerSample = 16, bytesPerSample = bitsPerSample / 8;
  const blockAlign = numChannels * bytesPerSample, dataSize = length * blockAlign;
  const buffer = new ArrayBuffer(44 + dataSize), view = new DataView(buffer);
  const write = (offset, text) => { for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i)); };
  write(0, "RIFF"); view.setUint32(4, 36 + dataSize, true); write(8, "WAVE"); write(12, "fmt ");
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true); view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true); view.setUint16(34, bitsPerSample, true); write(36, "data"); view.setUint32(40, dataSize, true);
  let offset = 44;
  for (let frame = 0; frame < length; frame++) {
    for (let channel = 0; channel < numChannels; channel++) {
      const sample = Math.max(-1, Math.min(1, Number.isFinite(channels[channel][frame]) ? channels[channel][frame] : 0));
      view.setInt16(offset, sample < 0 ? Math.round(sample * 32768) : Math.round(sample * 32767), true); offset += 2;
    }
  }
  return buffer;
}
