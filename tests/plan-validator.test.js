import test from "node:test";
import assert from "node:assert/strict";
import { validatePlan } from "../js/ai/schema.js";

test("validator clamps parameters and removes unknown action types", () => {
  const plan = validatePlan({ summary: "test", confidence: 1.4, actions: [
    { type: "eq", deck: "A", band: "high", gainDb: 99 },
    { type: "tempo", deck: "B", bpm: 20 },
    { type: "crossfade", to: "B", position: 50, durationSec: 90 },
    { type: "network", url: "https://example.com" }
  ] });
  assert.equal(plan.actions.length, 3);
  assert.equal(plan.actions[0].gainDb, 12);
  assert.equal(plan.actions[1].bpm, 60);
  assert.equal(plan.actions[2].position, 1);
  assert.equal(plan.actions[2].durationSec, 32);
  assert.equal(plan.confidence, 1);
});

test("validator rejects a malformed plan instead of applying it", () => {
  assert.throws(() => validatePlan({ actions: null }), /Invalid mix plan/);
});
