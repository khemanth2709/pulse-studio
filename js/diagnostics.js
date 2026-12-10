import { decodePcmWav } from "./audio/wav-decoder.js";
import { parsePrompt } from "./ai/fallback-parser.js";
import { exportCurrentMix } from "./audio/wav-export.js";
import { encodeFloat32Wav } from "./audio/wav-export-core.js";
import * as db from "./storage/idb.js";

const results = document.querySelector("#diagnosticResults");
const summary = document.querySelector("#diagnosticSummary");
const button = document.querySelector("#runChecks");
const checks = [];
function record(name, status, detail = "") {
  checks.push({ name, status, detail });
  const item = document.createElement("div");
  item.className = "card row between";
  const title = document.createElement("strong"); title.textContent = name;
  const meta = document.createElement("span"); meta.className = "tiny muted"; meta.textContent = detail;
  const badge = document.createElement("span"); badge.className = "pill"; badge.textContent = status;
  badge.style.color = status === "PASS" ? "#1de879" : status === "SKIP" ? "#ffbf5e" : "#ff5e69";
  badge.className = `pill diagnostic-${status.toLowerCase()}`;
  item.append(title, meta, badge); results.append(item);
}
async function run(name, fn) {
  try { const detail = await fn(); record(name, "PASS", detail || "Check completed"); }
  catch (error) { record(name, "FAIL", error?.message || String(error)); }
}
async function optional(name, supported, fn) {
  if (!supported) { record(name, "SKIP", "API is not available in this browser"); return; }
  await run(name, fn);
}

button.addEventListener("click", async () => {
  checks.length = 0; results.replaceChildren(); button.disabled = true; summary.textContent = "Running local checks…";
  await run("Native ES module runtime", async () => `JavaScript ${navigator.userAgent}`);
  await run("Canvas 2D", async () => { const canvas = document.createElement("canvas"); if (!canvas.getContext("2d")) throw new Error("2D context unavailable"); return "2D rendering context created"; });
  await optional("Web Animations API transitions", typeof Element.prototype.animate === "function", async () => {
    const node = document.createElement("div");
    const animation = node.animate([{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "translateY(0)" }], { duration: 24, fill: "both" });
    await animation.finished; animation.cancel();
    return "Page transition animation can be created and completed";
  });
  await optional("Web Audio API", !!(window.AudioContext || window.webkitAudioContext), async () => {
    const Context = window.AudioContext || window.webkitAudioContext; const context = new Context({ latencyHint: "interactive" });
    const sample = context.createBuffer(1, 128, 48000); sample.getChannelData(0).fill(0.01);
    const source = context.createBufferSource(); source.buffer = sample; const gain = context.createGain(); source.connect(gain); gain.connect(context.destination);
    await context.close(); return "AudioContext, AudioBuffer, Source and Gain nodes created";
  });
  await optional("AudioWorklet meter module", !!(window.AudioContext && AudioWorkletNode), async () => {
    const context = new AudioContext(); try { await context.audioWorklet.addModule("./js/workers/meter.worklet.js"); return "Meter processor module loaded"; } finally { await context.close(); }
  });
  await run("Worker PCM WAV decode", async () => {
    const response = await fetch("./demo-audio/Demo_A_Warm_Pads.wav"); if (!response.ok) throw new Error(`Demo WAV fetch returned ${response.status}`);
    const file = new File([await response.blob()], "Demo_A_Warm_Pads.wav", { type: "audio/wav" });
    const Context = window.AudioContext || window.webkitAudioContext; const context = new Context();
    try { const audio = await decodePcmWav(file, context); if (Math.abs(audio.duration - 20) > 0.01) throw new Error(`Unexpected decoded duration ${audio.duration}`); return `${audio.numberOfChannels} channel · ${audio.sampleRate} Hz · ${audio.duration.toFixed(1)} s`; }
    finally { await context.close(); }
  });
  await run("WAV PCM encoder", async () => {
    const wav = encodeFloat32Wav([new Float32Array([0, 0.25, -0.25]), new Float32Array([0, -0.25, 0.25])], 44100);
    const view = new DataView(wav);
    if (String.fromCharCode(...new Uint8Array(wav, 0, 4)) !== "RIFF" || view.getUint16(22, true) !== 2 || view.getUint16(34, true) !== 16) throw new Error("WAV header validation failed");
    return "Stereo PCM16 WAV header and sample data encoded";
  });
  await optional("Offline full-mix WAV render", !!(window.OfflineAudioContext || window.webkitOfflineAudioContext), async () => {
    const response = await fetch("./demo-audio/Demo_A_Warm_Pads.wav"); if (!response.ok) throw new Error(`Demo audio fetch returned ${response.status}`);
    const file = new File([await response.blob()], "Demo_A_Warm_Pads.wav", { type: "audio/wav" });
    const Context = window.AudioContext || window.webkitAudioContext; const context = new Context(); let buffer;
    try { buffer = await decodePcmWav(file, context); } finally { await context.close(); }
    const state = { decks: { A: { gain: 0.8, eq: { low: 0, mid: 0, high: 0 }, filter: 18000, rate: 1 }, B: { gain: 0.8, eq: { low: 0, mid: 0, high: 0 }, filter: 18000, rate: 1 } }, crossfade: 0, master: 0.8 };
    const blob = await exportCurrentMix({ decks: { A: { buffer }, B: { buffer: null } } }, state);
    const head = new Uint8Array(await blob.slice(0, 12).arrayBuffer());
    if (String.fromCharCode(...head.slice(0, 4)) !== "RIFF" || String.fromCharCode(...head.slice(8, 12)) !== "WAVE") throw new Error("Offline-rendered WAV did not have a RIFF/WAVE header");
    return `${(blob.size / 1024 / 1024).toFixed(2)} MB stereo WAV rendered locally`;
  });
  await run("IndexedDB write/read/delete", async () => {
    const id = `diagnostic-${crypto.randomUUID()}`; await db.put("settings", { id, marker: "round-trip" });
    const value = await db.get("settings", id); await db.remove("settings", id);
    if (value?.marker !== "round-trip") throw new Error("IndexedDB round-trip returned unexpected data"); return "Temporary record persisted and removed";
  });
  await optional("Origin Private File System", !!navigator.storage?.getDirectory, async () => {
    const root = await navigator.storage.getDirectory(), dir = await root.getDirectoryHandle("pulse-diagnostics", { create: true });
    const name = `check-${crypto.randomUUID()}.txt`, handle = await dir.getFileHandle(name, { create: true });
    const writer = await handle.createWritable(); await writer.write("pulse-ok"); await writer.close();
    const file = await handle.getFile(), text = await file.text(); await dir.removeEntry(name);
    if (text !== "pulse-ok") throw new Error("OPFS round-trip mismatch"); return "Temporary file written, read and removed";
  });
  await run("Local prompt fallback", async () => {
    const plan = parsePrompt("More bass on deck B", { focus: "A", decks: { A: { bpm: 120 }, B: { bpm: 90 } } });
    if (!plan.actions.some(action => action.type === "eq" && action.deck === "B" && action.band === "low")) throw new Error("Expected Deck B low-EQ action not found");
    return "Prompt generated structured Deck B EQ action";
  });
  await optional("Service Worker", "serviceWorker" in navigator, async () => {
    const registration = await navigator.serviceWorker.getRegistration(); if (!registration) throw new Error("No Service Worker registration yet; return to the Studio and reload online");
    return navigator.serviceWorker.controller ? "Registered and controlling this page" : "Registered; reload once to become the controller";
  });
  await run("Responsive viewport overflow", async () => {
    const overflow = document.documentElement.scrollWidth - window.innerWidth;
    if (overflow > 2) throw new Error(`${overflow}px horizontal document overflow at ${window.innerWidth}px viewport`);
    return `${window.innerWidth} × ${window.innerHeight}px · no document overflow`;
  });
  const failed = checks.filter(item => item.status === "FAIL").length;
  const skipped = checks.filter(item => item.status === "SKIP").length;
  const passed = checks.filter(item => item.status === "PASS").length;
  summary.textContent = `${passed} passed · ${failed} failed · ${skipped} skipped`;
  button.disabled = false;
});
