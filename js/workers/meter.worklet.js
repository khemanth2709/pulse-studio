class PulseMeter extends AudioWorkletProcessor {
  constructor() { super(); this.samples = 0; this.peak = 0; this.sumSquares = 0; this.count = 0; this.interval = Math.max(1, Math.round(sampleRate / 30)); }
  process(inputs, outputs) {
    const input = inputs[0] || [], output = outputs[0] || [];
    const frames = input[0]?.length || 0;
    for (let ch = 0; ch < output.length; ch++) {
      const source = input[Math.min(ch, input.length - 1)];
      if (source) output[ch].set(source); else output[ch].fill(0);
    }
    if (input[0]) for (let ch = 0; ch < input.length; ch++) for (let i = 0; i < input[ch].length; i++) {
      const value = input[ch][i], abs = Math.abs(value); this.peak = Math.max(this.peak, abs); this.sumSquares += value * value; this.count++;
    }
    this.samples += frames;
    if (this.samples >= this.interval) {
      this.port.postMessage({ peak: this.peak, rms: this.count ? Math.sqrt(this.sumSquares / this.count) : 0 });
      this.samples = 0; this.peak = 0; this.sumSquares = 0; this.count = 0;
    }
    return true;
  }
}
registerProcessor("pulse-meter", PulseMeter);
