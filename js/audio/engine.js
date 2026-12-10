import { decodePcmWav } from "./wav-decoder.js";
/** Web Audio graph with persistent deck processing chains and replaceable sources. */
export class DeckEngine {
  constructor(ctx, id, output) {
    this.ctx = ctx; this.id = id; this.buffer = null; this.source = null;
    this.offset = 0; this.startedAt = 0; this.startedOffset = 0; this.playing = false;
    this.rate = 1; this.cue = 0; this.loop = { enabled: false, start: 0, end: 0 }; this.peaks = new Float32Array(0);
    this.trim = ctx.createGain(); this.trim.gain.value = 0.85;
    this.eq = { low: ctx.createBiquadFilter(), mid: ctx.createBiquadFilter(), high: ctx.createBiquadFilter() };
    this.eq.low.type = "lowshelf"; this.eq.low.frequency.value = 250;
    this.eq.mid.type = "peaking"; this.eq.mid.frequency.value = 1000; this.eq.mid.Q.value = 0.8;
    this.eq.high.type = "highshelf"; this.eq.high.frequency.value = 4000;
    this.filter = ctx.createBiquadFilter(); this.filter.type = "lowpass"; this.filter.frequency.value = 18000; this.filter.Q.value = 0.707;
    this.analyser = ctx.createAnalyser(); this.analyser.fftSize = 2048;
    this.timeData = new Float32Array(this.analyser.fftSize);
    this.level = { peak: 0, rms: 0 };
    this.rateChange = null;
    this.xfade = ctx.createGain(); this.xfade.gain.value = Math.SQRT1_2; this.crossfadeValue = Math.SQRT1_2; this.crossfadeStartValue = Math.SQRT1_2; this.crossfadeStartTime = ctx.currentTime; this.crossfadeEndTime = ctx.currentTime;
    this.trim.connect(this.eq.low); this.eq.low.connect(this.eq.mid); this.eq.mid.connect(this.eq.high);
    this.eq.high.connect(this.filter); this.filter.connect(this.analyser); this.analyser.connect(this.xfade); this.xfade.connect(output);
  }
  setParam(param, value, duration = 0.025) {
    const now = this.ctx.currentTime;
    param.cancelScheduledValues(now);
    param.setTargetAtTime(value, now, Math.max(0.005, duration));
  }
  load(buffer) { this.stop(); this.buffer = buffer || null; this.offset = 0; this.startedOffset = 0; this.cue = 0; this.rate = 1; this.rateChange = null; this.loop = { enabled: false, start: 0, end: 0 }; this.peaks = new Float32Array(0); }
  play() {
    if (!this.buffer) return false;
    if (this.playing) return true;
    if (this.offset >= this.buffer.duration - 0.01) this.offset = 0;
    const source = this.ctx.createBufferSource(); this.source = source; source.buffer = this.buffer;
    source.playbackRate.value = this.rate; source.loop = this.loop.enabled; if (this.loop.enabled) { source.loopStart = this.loop.start; source.loopEnd = this.loop.end; } source.connect(this.trim);
    this.startedOffset = this.offset; this.startedAt = this.ctx.currentTime; this.rateChange = null;
    this.playing = true;
    source.onended = () => {
      if (this.source !== source) { source.disconnect(); return; }
      if (this.playing && this.position() >= this.buffer.duration - 0.03) {
        this.playing = false; this.offset = 0; source.disconnect(); this.source = null; this.onended?.();
      }
    };
    source.start(0, this.offset); return true;
  }
  pause() {
    if (!this.playing) return;
    this.offset = this.position(); this.playing = false;
    const node = this.source; this.source = null;
    try { node?.stop(); } catch {} node?.disconnect();
  }
  stop() { this.pause(); this.offset = 0; this.startedOffset = 0; }
  position() {
    if (!this.playing) return this.offset;
    const elapsed = Math.max(0, this.ctx.currentTime - this.startedAt);
    let advanced = elapsed * this.rate;
    if (this.rateChange) {
      const { from, to, duration } = this.rateChange;
      const rampTime = Math.min(elapsed, duration);
      advanced = from * rampTime + (to - from) * rampTime * rampTime / (2 * duration);
      if (elapsed > duration) advanced += (elapsed - duration) * to;
    }
    const rawPosition = this.startedOffset + advanced;
    if (this.loop.enabled && this.loop.end > this.loop.start) {
      const span = this.loop.end - this.loop.start;
      return rawPosition < this.loop.end ? rawPosition : this.loop.start + ((rawPosition - this.loop.start) % span);
    }
    return Math.min(this.buffer?.duration ?? 0, rawPosition);
  }
  seek(seconds) {
    if (!this.buffer) return;
    const resume = this.playing; this.pause();
    this.offset = Math.max(0, Math.min(this.buffer.duration - 0.001, seconds));
    if (resume) this.play();
  }
  setRate(rate, rampSeconds = 0.08) {
    const safe = Math.max(0.5, Math.min(2, Number(rate) || 1));
    if (this.playing && this.source) {
      const now = this.ctx.currentTime, currentPosition = this.position();
      const elapsed = Math.max(0, now - this.startedAt);
      const previousRate = this.rateChange && elapsed < this.rateChange.duration
        ? this.rateChange.from + (this.rateChange.to - this.rateChange.from) * elapsed / this.rateChange.duration
        : this.rate;
      this.startedOffset = currentPosition; this.offset = currentPosition; this.startedAt = now;
      this.rateChange = { from: previousRate, to: safe, duration: Math.max(0.01, rampSeconds) };
      const param = this.source.playbackRate;
      param.cancelScheduledValues(now);
      param.setValueAtTime(previousRate, now);
      param.linearRampToValueAtTime(safe, now + this.rateChange.duration);
    }
    this.rate = safe;
  }
  setFilter(cutoffHz) {
    const safe = Math.max(100, Math.min(18000, Number(cutoffHz) || 18000));
    this.setParam(this.filter.frequency, safe, 0.035);
  }
  setLoop(start, end, enabled = true) {
    if (!enabled) {
      this.loop = { enabled: false, start: 0, end: 0 };
      if (this.source) this.source.loop = false;
      return false;
    }
    if (!this.buffer) return false;
    const safeStart = Math.max(0, Math.min(this.buffer.duration - 0.1, Number(start) || 0));
    const safeEnd = Math.max(safeStart + 0.1, Math.min(this.buffer.duration, Number(end) || 0));
    if (safeEnd - safeStart < 0.1) return false;
    const current = this.position();
    this.loop = { enabled: true, start: safeStart, end: safeEnd };
    if (this.source) { this.source.loop = true; this.source.loopStart = safeStart; this.source.loopEnd = safeEnd; }
    if (current < safeStart || current >= safeEnd) this.seek(safeStart);
    return true;
  }
  setCue(seconds = this.position()) {
    if (!this.buffer) return false;
    this.cue = Math.max(0, Math.min(this.buffer.duration - 0.001, Number(seconds) || 0));
    return true;
  }
  returnToCue() { if (!this.buffer) return false; this.seek(this.cue); return true; }
  getLevel() {
    this.analyser.getFloatTimeDomainData(this.timeData);
    let peak = 0, sum = 0;
    for (const sample of this.timeData) { const value = Math.abs(sample); peak = Math.max(peak, value); sum += sample * sample; }
    this.level = { peak, rms: Math.sqrt(sum / this.timeData.length) };
    return this.level;
  }
  setEQ(band, db) { const filter = this.eq[band]; if (filter) this.setParam(filter.gain, Math.max(-12, Math.min(12, db))); }
  setGain(value) { this.setParam(this.trim.gain, Math.max(0, Math.min(1.5, value))); }
  setCrossfade(value, duration = 0.025) {
    const param = this.xfade.gain, now = this.ctx.currentTime;
    const span = this.crossfadeEndTime - this.crossfadeStartTime;
    const progress = span > 0 ? Math.max(0, Math.min(1, (now - this.crossfadeStartTime) / span)) : 1;
    const current = this.crossfadeStartValue + (this.crossfadeValue - this.crossfadeStartValue) * progress;
    param.cancelScheduledValues(now);
    param.setValueAtTime(current, now);
    const end = Math.max(0.01, duration);
    const target = Math.max(0, Math.min(1, value));
    param.linearRampToValueAtTime(target, now + end);
    this.crossfadeStartValue = current; this.crossfadeStartTime = now; this.crossfadeEndTime = now + end; this.crossfadeValue = target;
  }
  setCrossfadeCurve(values, duration = 0.025) {
    if (!(values instanceof Float32Array) || values.length < 2) throw new TypeError("Crossfade curve requires at least two Float32 samples.");
    const param = this.xfade.gain, now = this.ctx.currentTime, end = Math.max(0.01, duration);
    // Hold the in-flight AudioParam value before scheduling the next segment. A tiny start
    // offset avoids overlapping the hold event with the new curve on stricter implementations.
    if (typeof param.cancelAndHoldAtTime === "function") param.cancelAndHoldAtTime(now);
    else { param.cancelScheduledValues(now); param.setValueAtTime(values[0], now); }
    const startDelay = Math.min(0.002, end * 0.05);
    try {
      param.setValueCurveAtTime(values, now + startDelay, Math.max(0.005, end - startDelay));
    } catch (error) {
      // Compatibility fallback: a series of short AudioParam ramps preserves the equal-power curve.
      param.cancelScheduledValues(now); param.setValueAtTime(values[0], now);
      for (let index = 1; index < values.length; index++) {
        param.linearRampToValueAtTime(values[index], now + end * index / (values.length - 1));
      }
    }
    this.crossfadeStartValue = values[0]; this.crossfadeStartTime = now;
    this.crossfadeEndTime = now + end; this.crossfadeValue = values.at(-1);
  }
}

export class AudioEngine {
  constructor() { this.ctx = null; this.decks = {}; this.master = null; this.limiter = null; this.masterAnalyser = null; this.worklet = null; this.level = { peak: 0, rms: 0 }; this.ready = false; this.spectrum = new Uint8Array(1024); this.timeData = new Float32Array(2048); this.crossfadeAutomation = { from: 0.5, to: 0.5, start: 0, end: 0 }; }
  async init({ resume = true } = {}) {
    if (this.ready) { if (resume && this.ctx.state === "suspended") await this.ctx.resume(); return; }
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) throw new Error("Web Audio API is unavailable in this browser.");
    this.ctx = new Context({ latencyHint: "interactive" });
    this.master = this.ctx.createGain(); this.master.gain.value = 0.8;
    this.limiter = this.ctx.createDynamicsCompressor();
    this.limiter.threshold.value = -6; this.limiter.knee.value = 0; this.limiter.ratio.value = 20;
    this.limiter.attack.value = 0.003; this.limiter.release.value = 0.18;
    this.masterAnalyser = this.ctx.createAnalyser(); this.masterAnalyser.fftSize = 2048;
    this.spectrum = new Uint8Array(this.masterAnalyser.frequencyBinCount); this.timeData = new Float32Array(this.masterAnalyser.fftSize);
    this.master.connect(this.limiter);
    try {
      if (this.ctx.audioWorklet && typeof AudioWorkletNode !== "undefined") {
        await this.ctx.audioWorklet.addModule(new URL("../workers/meter.worklet.js", import.meta.url));
        this.worklet = new AudioWorkletNode(this.ctx, "pulse-meter");
        this.worklet.port.onmessage = event => { this.level = event.data; };
        this.limiter.connect(this.worklet); this.worklet.connect(this.masterAnalyser);
      } else this.limiter.connect(this.masterAnalyser);
    } catch (error) { console.info("AudioWorklet meter fallback", error); this.worklet = null; this.limiter.connect(this.masterAnalyser); }
    this.masterAnalyser.connect(this.ctx.destination);
    this.decks.A = new DeckEngine(this.ctx, "A", this.master);
    this.decks.B = new DeckEngine(this.ctx, "B", this.master);
    this.ready = true; this.setCrossfade(0.5, 0.01);
    if (resume) await this.ctx.resume();
  }
  async decode(file) {
    // PCM WAV is decoded in a dedicated worker. Compressed formats use the browser's native codec.
    await this.init({ resume: false });
    const extension = String(file?.name || "").split(".").pop().toLowerCase();
    if (extension === "wav") {
      try { return await decodePcmWav(file, this.ctx); }
      catch (error) { console.info("Worker WAV decode fallback to browser codec", error); }
    }
    const bytes = await file.arrayBuffer();
    return this.ctx.decodeAudioData(bytes);
  }
  getCrossfadePosition() {
    if (!this.ctx) return this.crossfadeAutomation.to;
    const schedule = this.crossfadeAutomation, span = schedule.end - schedule.start;
    if (span <= 0) return schedule.to;
    const progress = Math.max(0, Math.min(1, (this.ctx.currentTime - schedule.start) / span));
    return schedule.from + (schedule.to - schedule.from) * progress;
  }
  setCrossfade(x, duration = 0.025) {
    const position = Math.max(0, Math.min(1, Number(x)));
    const from = this.getCrossfadePosition(), seconds = Math.max(0.01, Number(duration) || 0.025);
    this.crossfadeAutomation = { from, to: position, start: this.ctx?.currentTime ?? 0, end: (this.ctx?.currentTime ?? 0) + seconds };
    // Apply the equal-power law at every point in the scheduled transition, not just at its endpoint.
    // Linear amplitude ramps would create an audible level dip halfway through an automatic transition.
    const sampleCount = Math.max(2, Math.min(512, Math.ceil(seconds * 16) + 1)), curveA = new Float32Array(sampleCount), curveB = new Float32Array(sampleCount);
    for (let index = 0; index < sampleCount; index++) {
      const t = index / (sampleCount - 1), at = from + (position - from) * t;
      curveA[index] = at <= 0 ? 1 : at >= 1 ? 0 : Math.cos(at * Math.PI / 2);
      curveB[index] = at <= 0 ? 0 : at >= 1 ? 1 : Math.sin(at * Math.PI / 2);
    }
    this.decks.A?.setCrossfadeCurve(curveA, seconds); this.decks.B?.setCrossfadeCurve(curveB, seconds);
  }
  setMaster(value) { if (this.master) { const now = this.ctx.currentTime; this.master.gain.cancelScheduledValues(now); this.master.gain.setTargetAtTime(Math.max(0, Math.min(1, value)), now, 0.025); } }
  getSpectrum() { if (!this.masterAnalyser) return this.spectrum; this.masterAnalyser.getByteFrequencyData(this.spectrum); return this.spectrum; }
  async close() {
    for (const deck of Object.values(this.decks)) deck.stop();
    if (this.ctx && this.ctx.state !== "closed") await this.ctx.close();
    this.ready = false; this.decks = {}; this.worklet = null;
  }
  getLevel() {
    if (!this.masterAnalyser) return this.level;
    if (!this.worklet) {
      this.masterAnalyser.getFloatTimeDomainData(this.timeData); let peak = 0, sum = 0;
      for (const sample of this.timeData) { const value = Math.abs(sample); peak = Math.max(peak, value); sum += sample * sample; }
      this.level = { peak, rms: Math.sqrt(sum / this.timeData.length) };
    }
    return this.level;
  }
}
