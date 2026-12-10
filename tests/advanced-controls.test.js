import test from "node:test";
import assert from "node:assert/strict";
import { Store } from "../js/store/store.js";
import { readFile } from "node:fs/promises";

test("deck state includes DJ filter, loop and four persistent hot cue slots", () => {
  const store = new Store();
  for (const id of ["A", "B"]) {
    assert.equal(store.state.decks[id].filter, 18000);
    assert.deepEqual([...store.state.decks[id].hotCues], [null, null, null, null]);
    assert.equal(store.state.decks[id].loop.enabled, false);
  }
});

test("loop and hot cue state are restored through patch-based undo/redo", () => {
  const store = new Store();
  store.commit("Set performance controls", state => {
    state.decks.A.loop = { enabled: true, start: 4, end: 6 };
    state.decks.A.hotCues[0] = 12.5;
    state.decks.B.filter = 3200;
  });
  assert.equal(store.state.decks.A.hotCues[0], 12.5);
  store.undo(); assert.equal(store.state.decks.A.loop.enabled, false); assert.equal(store.state.decks.A.hotCues[0], null);
  store.redo(); assert.equal(store.state.decks.B.filter, 3200);
});

test("advanced performance tools are wired to the application and offline exporter", async () => {
  const app = await readFile(new URL("../js/components/pulse-app.js", import.meta.url), "utf8");
  const engine = await readFile(new URL("../js/audio/engine.js", import.meta.url), "utf8");
  assert.match(app, /data-hot-cue/); assert.match(app, /toggleLoop\(/); assert.match(app, /scheduleTransition\(/); assert.match(app, /exportCurrentMix\(/);
  assert.match(engine, /setFilter\(/); assert.match(engine, /setLoop\(/); assert.match(engine, /getCrossfadePosition\(/);
});


test("only EQ sliders receive a reset-to-flat double-click handler", async () => {
  const app = await readFile(new URL("../js/components/pulse-app.js", import.meta.url), "utf8");
  const start = app.indexOf("const bindRange=");
  const end = app.indexOf('qa("[data-eq]")', start);
  assert.ok(start >= 0 && end > start, "shared range helper exists");
  const helper = app.slice(start, end);
  assert.match(helper, /resetValue/);
  assert.match(helper, /if\(resetValue!==undefined\)/);
  assert.match(helper, /element\.value=resetValue/);
  const eqBinding = app.slice(end, app.indexOf('qa("[data-gain]")', end));
  assert.match(eqBinding, /resetValue:0/);
});
test("Clear all data removes every Pulse Studio cache namespace and unregisters the origin service worker", async () => {
  const app = await readFile(new URL("../js/components/pulse-app.js", import.meta.url), "utf8");
  assert.match(app, /cacheNames\.filter\(name=>name\.startsWith\("pulse-studio-"\)\)/);
  assert.match(app, /removeEntry\("pulse-studio-audio",\{recursive:true\}\)/);
  assert.match(app, /registration\.unregister\(\)/);
});


test("welcome screen can load the included two-track demo mix without manual file browsing", async () => {
  const app = await readFile(new URL("../js/components/pulse-app.js", import.meta.url), "utf8");
  assert.match(app, /id="loadDemoMix"/);
  assert.match(app, /loadDemoMix\(\)/);
  assert.match(app, /Demo_A_Warm_Pads\.wav/);
  assert.match(app, /Demo_B_LoFi_Drums\.wav/);
  assert.match(app, /await this\.loadFiles\(files,"A"\)/);
});
