/** Decode supported PCM WAV files in a dedicated worker, then materialise an AudioBuffer. */
export async function decodePcmWav(file, audioContext) {
  if (typeof Worker === "undefined") throw new Error("Dedicated workers are unavailable.");
  const worker = new Worker(new URL("../workers/wav-decode.worker.js", import.meta.url), { type: "module" });
  const id = crypto.randomUUID();
  try {
    const buffer = await file.arrayBuffer();
    const result = await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error("WAV decoder worker timed out.")), 30000);
      worker.onmessage = event => {
        if (event.data?.id !== id) return;
        clearTimeout(timeout);
        event.data.ok ? resolve(event.data) : reject(new Error(event.data.error));
      };
      worker.onerror = event => { clearTimeout(timeout); reject(event.error || new Error(event.message)); };
      worker.postMessage({ id, buffer }, [buffer]);
    });
    const audioBuffer = audioContext.createBuffer(result.channels.length, result.frames, result.sampleRate);
    result.channels.forEach((channel, index) => audioBuffer.copyToChannel(channel, index));
    return audioBuffer;
  } finally { worker.terminate(); }
}
