/** Local audio-file validation shared by the upload and recovery flows. */
export const AUDIO_FORMATS = Object.freeze({
  wav: ["audio/wav", "audio/wave", "audio/x-wav"],
  mp3: ["audio/mpeg", "audio/mp3"],
  flac: ["audio/flac", "audio/x-flac"],
  ogg: ["audio/ogg", "application/ogg"],
  m4a: ["audio/mp4", "audio/x-m4a", "audio/m4a"]
});
export const MAX_AUDIO_BYTES = 200 * 1024 * 1024;
export const MAX_AUDIO_SECONDS = 20 * 60;

export function validateAudioFile(file) {
  if (!(file instanceof Blob)) return { ok: false, code: "NOT_A_FILE", message: "Select a local audio file." };
  const name = typeof file.name === "string" ? file.name : "audio";
  const extension = name.split(".").pop().toLowerCase();
  if (!(extension in AUDIO_FORMATS)) {
    return { ok: false, code: "UNSUPPORTED_FORMAT", message: `Unsupported format: .${extension}. Use WAV, MP3, FLAC, OGG or M4A.` };
  }
  if (file.size === 0) return { ok: false, code: "EMPTY_FILE", message: "This file is empty." };
  if (file.size > MAX_AUDIO_BYTES) {
    return { ok: false, code: "FILE_TOO_LARGE", message: `File is ${(file.size / 1024 / 1024).toFixed(1)} MB. The limit is 200 MB.` };
  }
  return { ok: true, extension, size: file.size, name };
}

export function validateAudioDuration(durationSeconds) {
  if (!Number.isFinite(durationSeconds) || durationSeconds <= 0) {
    return { ok: false, code: "INVALID_DURATION", message: "The audio duration could not be read." };
  }
  if (durationSeconds > MAX_AUDIO_SECONDS) {
    return { ok: false, code: "TRACK_TOO_LONG", message: "The track exceeds the 20-minute limit." };
  }
  return { ok: true, durationSeconds };
}

export function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return "Unknown size";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 ** 3) return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
  return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
}
