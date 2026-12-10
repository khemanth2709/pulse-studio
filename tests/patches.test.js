import test from "node:test";
import assert from "node:assert/strict";
import { createPatches, applyPatches } from "../js/store/patches.js";

test("creates compact nested patches and reverses them", () => {
  const before = { decks: { A: { eq: { low: 0, mid: 0 } } }, master: 0.8 };
  const after = { decks: { A: { eq: { low: 4, mid: -2, high: 1 } } }, master: 0.6 };
  const patches = createPatches(before, after);
  assert.ok(patches.length < 6);
  assert.deepEqual(applyPatches(before, patches, "forward"), after);
  assert.deepEqual(applyPatches(after, patches, "backward"), before);
});
test("handles property addition and deletion", () => {
  const before = { a: 1, nested: { keep: true } };
  const after = { nested: { keep: true, add: 5 } };
  const patches = createPatches(before, after);
  assert.deepEqual(applyPatches(before, patches), after);
  assert.deepEqual(applyPatches(after, patches, "backward"), before);
});
