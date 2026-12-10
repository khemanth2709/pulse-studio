import test from "node:test";
import assert from "node:assert/strict";
import { Store } from "../js/store/store.js";

test("store updates and undo/redo restore mixer state", () => {
  const store = new Store();
  store.set(["master"], 0.5, "Master");
  assert.equal(store.state.master, 0.5);
  assert.equal(store.undo(), true); assert.equal(store.state.master, 0.8);
  assert.equal(store.redo(), true); assert.equal(store.state.master, 0.5);
});

test("range transaction collapses repeated changes into one history entry", () => {
  const store = new Store(); const starting = store.undoStack.length;
  store.beginTransaction("EQ drag");
  store.set(["decks", "A", "eq", "low"], 1);
  store.set(["decks", "A", "eq", "low"], 2);
  store.set(["decks", "A", "eq", "low"], 3);
  store.endTransaction();
  assert.equal(store.undoStack.length, starting + 1);
  store.undo(); assert.equal(store.state.decks.A.eq.low, 0);
});

test("a complete AI plan is one undo operation", () => {
  const store = new Store();
  store.applyPlan({ actions: [ { type: "eq", deck: "B", band: "low", gainDb: 5 }, { type: "crossfade", to: "B", position: 0.5, durationSec: 8 }, { type: "tempo", deck: "B", bpm: 90 } ] });
  assert.equal(store.state.decks.B.eq.low, 5);
  assert.equal(store.state.crossfade, 0.5);
  assert.equal(store.state.decks.B.targetBpm, 90);
  store.undo();
  assert.equal(store.state.decks.B.eq.low, 0);
  assert.equal(store.state.crossfade, 0.5);
  assert.equal(store.state.decks.B.targetBpm, undefined);
});
