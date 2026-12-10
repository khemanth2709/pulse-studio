import { encodeFloat32Wav } from "./wav-export-core.js";

/** Render the current two-deck state through an offline Web Audio graph, then encode locally to WAV. */
export async function exportCurrentMix(engine, state, { onProgress = () => {} } = {}) {
  const Offline = globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext;
  if (!Offline) throw new Error("OfflineAudioContext is not supported in this browser.");
  const deckStates = ["A", "B"].map(id => ({ id, settings: state.decks[id], buffer: engine.decks[id]?.buffer })).filter(x => x.buffer);
  if (!deckStates.length) throw new Error("Load at least one audio track before exporting.");
  const sampleRate = 44100;
  const durations = deckStates.map(({ settings, buffer }) => buffer.duration / Math.max(0.5, Math.min(2, settings.rate || 1)));
  const duration = Math.max(...durations);
  if (!Number.isFinite(duration) || duration <= 0 || duration > 1200) throw new Error("The mix duration is outside the 20-minute export limit.");
  const frames = Math.ceil(duration * sampleRate);
  // OfflineAudioBuffer + two copied float channels + encoded PCM can briefly coexist in memory.
  // Refuse pathological allocations instead of risking a tab/process crash.
  const estimatedTransientBytes = frames * 20;
  const safeMemoryBudget = 256 * 1024 * 1024;
  if (estimatedTransientBytes > safeMemoryBudget) {
    const estimatedMb = (estimatedTransientBytes / 1024 / 1024).toFixed(0);
    throw new Error(`This mix would require approximately ${estimatedMb} MB of temporary render memory. Shorten the tracks to about five minutes or less, then export again.`);
  }
  const context = new Offline(2, frames, sampleRate);
  const master = context.createGain(); master.gain.value = Math.max(0, Math.min(1, state.master ?? 0.8));
  const limiter = context.createDynamicsCompressor(); limiter.threshold.value = -6; limiter.knee.value = 0; limiter.ratio.value = 20; limiter.attack.value = 0.003; limiter.release.value = 0.18;
  master.connect(limiter); limiter.connect(context.destination);
  const crossfade = Math.max(0, Math.min(1, state.crossfade ?? 0.5));
  const gains = [Math.cos(crossfade * Math.PI / 2), Math.sin(crossfade * Math.PI / 2)];
  for (const { id, settings, buffer } of deckStates) {
    const source = context.createBufferSource(); source.buffer = buffer; source.playbackRate.value = Math.max(0.5, Math.min(2, settings.rate || 1));
    const trim = context.createGain(); trim.gain.value = Math.max(0, Math.min(1.5, settings.gain ?? 0.85));
    const low = context.createBiquadFilter(); low.type = "lowshelf"; low.frequency.value = 250; low.gain.value = Math.max(-12, Math.min(12, settings.eq?.low ?? 0));
    const mid = context.createBiquadFilter(); mid.type = "peaking"; mid.frequency.value = 1000; mid.Q.value = 0.8; mid.gain.value = Math.max(-12, Math.min(12, settings.eq?.mid ?? 0));
    const high = context.createBiquadFilter(); high.type = "highshelf"; high.frequency.value = 4000; high.gain.value = Math.max(-12, Math.min(12, settings.eq?.high ?? 0));
    const filter = context.createBiquadFilter(); filter.type = "lowpass"; filter.frequency.value = Math.max(100, Math.min(18000, settings.filter ?? 18000)); filter.Q.value = 0.707;
    const deckGain = context.createGain(); deckGain.gain.value = gains[id === "A" ? 0 : 1];
    source.connect(trim); trim.connect(low); low.connect(mid); mid.connect(high); high.connect(filter); filter.connect(deckGain); deckGain.connect(master);
    source.start(0);
  }
  onProgress({ stage: "render", progress: 0.15, message: "Rendering the mix through the offline audio graph…" });
  const rendered = await context.startRendering();
  onProgress({ stage: "encode", progress: 0.82, message: "Encoding stereo WAV locally…" });
  const channels = [new Float32Array(rendered.length), new Float32Array(rendered.length)];
  rendered.copyFromChannel(channels[0], 0);
  if (rendered.numberOfChannels > 1) rendered.copyFromChannel(channels[1], 1); else channels[1].set(channels[0]);
  let wav;
  if (typeof Worker !== "undefined") {
    const worker = new Worker(new URL("../workers/wav-export.worker.js", import.meta.url), { type: "module" });
    try {
      wav = await new Promise((resolve, reject) => {
        const id = crypto.randomUUID();
        const timeout = setTimeout(() => reject(new Error("WAV encoding worker timed out.")), 60000);
        worker.onmessage = event => { if (event.data.id !== id) return; clearTimeout(timeout); event.data.error ? reject(new Error(event.data.error)) : resolve(event.data.wav); };
        worker.onerror = event => { clearTimeout(timeout); reject(event.error || new Error(event.message)); };
        worker.postMessage({ id, channels, sampleRate }, channels.map(channel => channel.buffer));
      });
    } finally { worker.terminate(); }
  } else wav = encodeFloat32Wav(channels, sampleRate);
  onProgress({ stage: "complete", progress: 1, message: "WAV export complete." });
  return new Blob([wav], { type: "audio/wav" });
}
