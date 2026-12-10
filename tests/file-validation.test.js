import test from "node:test";
import assert from "node:assert/strict";
import { validateAudioFile, validateAudioDuration, formatBytes } from "../js/audio/file-validation.js";

test("accepts all PRD audio extensions under the size limit", () => {
  for (const extension of ["wav", "mp3", "flac", "ogg", "m4a"]) {
    const file = new File([new Uint8Array([1, 2, 3])], `track.${extension}`);
    assert.equal(validateAudioFile(file).ok, true, extension);
  }
});
test("rejects unsupported, empty and oversized files", () => {
  assert.equal(validateAudioFile(new File(["x"], "track.aac")).code, "UNSUPPORTED_FORMAT");
  assert.equal(validateAudioFile(new File([], "empty.wav")).code, "EMPTY_FILE");
  const large = new File([new Uint8Array([1])], "huge.wav");
  Object.defineProperty(large, "size", { value: 200 * 1024 * 1024 + 1 });
  assert.equal(validateAudioFile(large).code, "FILE_TOO_LARGE");
});
test("enforces the 20-minute decoded duration cap", () => {
  assert.equal(validateAudioDuration(1200).ok, true);
  assert.equal(validateAudioDuration(1200.01).code, "TRACK_TOO_LONG");
  assert.equal(validateAudioDuration(NaN).code, "INVALID_DURATION");
});
test("formats storage values predictably", () => {
  assert.equal(formatBytes(1024), "1.0 KB");
  assert.equal(formatBytes(1024 ** 2), "1.0 MB");
});
