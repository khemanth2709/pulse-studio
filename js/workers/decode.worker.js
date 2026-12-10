import { estimateBpm } from "../audio/bpm.js";
function calculatePeaks(samples, count) {
  const peaks = new Float32Array(count), step = samples.length / count;
  for (let i = 0; i < count; i++) {
    const start = Math.floor(i * step), end = Math.min(samples.length, Math.ceil((i + 1) * step));
    let max = 0; for (let j = start; j < end; j++) max = Math.max(max, Math.abs(samples[j]));
    peaks[i] = max;
  }
  return peaks;
}
self.onmessage = ({ data }) => {
  const { id, samples, sampleRate, peakCount = 1000 } = data;
  const peaks = calculatePeaks(samples, peakCount), bpm = estimateBpm(samples, sampleRate);
  self.postMessage({ id, peaks, bpm }, [peaks.buffer]);
};
