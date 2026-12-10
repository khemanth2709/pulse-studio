import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

test("PulseApp module registers the pulse-app custom element when imported", async () => {
  const definitions = new Map();
  globalThis.HTMLElement = class HTMLElementStub {};
  globalThis.customElements = {
    get: name => definitions.get(name),
    define: (name, constructor) => {
      assert.equal(definitions.has(name), false, `duplicate registration: ${name}`);
      definitions.set(name, constructor);
    }
  };

  await import(`../js/components/pulse-app.js?registration-test=${Date.now()}`);
  assert.equal(typeof definitions.get("pulse-app"), "function");
  assert.equal(definitions.get("pulse-app").name, "PulseApp");

  const html = await readFile(resolve(root, "index.html"), "utf8");
  assert.match(html, /<pulse-app><\/pulse-app>/);
});
