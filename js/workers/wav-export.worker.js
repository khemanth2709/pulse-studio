import { encodeFloat32Wav } from "../audio/wav-export-core.js";
self.onmessage = ({ data }) => {
  try {
    const wav = encodeFloat32Wav(data.channels, data.sampleRate);
    self.postMessage({ id: data.id, wav }, [wav]);
  } catch (error) {
    self.postMessage({ id: data.id, error: error?.message || String(error) });
  }
};
