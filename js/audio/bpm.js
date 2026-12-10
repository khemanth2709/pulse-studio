/** Estimate a steady pulse tempo from decoded PCM using an RMS-onset envelope. */
export function estimateBpm(samples, sampleRate) {
  if (!samples || samples.length < sampleRate * 8) return null;
  const hop = Math.max(1, Math.round(sampleRate / 200));
  const count = Math.floor(Math.min(samples.length, sampleRate * 35) / hop);
  if (count < 100) return null;
  const rms = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const start = i * hop, end = Math.min(samples.length, start + hop);
    let energy = 0;
    for (let j = start; j < end; j++) energy += samples[j] * samples[j];
    rms[i] = Math.sqrt(energy / Math.max(1, end - start));
  }
  const onset = new Float32Array(count);
  let mean = 0;
  for (let i = 1; i < count; i++) { onset[i] = Math.max(0, rms[i] - rms[i - 1]); mean += onset[i]; }
  mean /= count;
  if (mean < 1e-6) return null;
  for (let i = 1; i < count; i++) onset[i] -= mean;
  const rate = sampleRate / hop;
  const minLag = Math.floor(rate * 60 / 180), maxLag = Math.ceil(rate * 60 / 60);
  const correlations = new Float64Array(maxLag + 1);
  let bestLag = -1, best = -Infinity;
  for (let lag = minLag; lag <= maxLag; lag++) {
    let sum = 0, normA = 0, normB = 0;
    for (let i = lag; i < count; i++) { const a = onset[i], b = onset[i - lag]; sum += a * b; normA += a * a; normB += b * b; }
    const score = sum / Math.sqrt(Math.max(1e-12, normA * normB));
    correlations[lag] = score;
    if (score > best) { best = score; bestLag = lag; }
  }
  if (bestLag < 0 || best < 0.04) return null;
  const left = correlations[bestLag - 1] ?? best, center = correlations[bestLag], right = correlations[bestLag + 1] ?? best;
  const denom = left - 2 * center + right;
  const shift = Math.abs(denom) > 1e-9 ? Math.max(-0.5, Math.min(0.5, 0.5 * (left - right) / denom)) : 0;
  const preciseLag = bestLag + shift;
  const bpm = 60 * rate / preciseLag;
  return bpm >= 60 && bpm <= 180 ? Math.round(bpm * 10) / 10 : null;
}
