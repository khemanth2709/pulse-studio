import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = name => fs.readFileSync(path.join(root, name), "utf8");
test("classic boot guard is the single module entry point", () => {
  const html = read("index.html"), guard = read("js/boot-guard.js");
  assert.match(html, /boot-guard\.js/);
  assert.doesNotMatch(html, /type=["']module["']/);
  assert.match(guard, /import\("\.\/main\.js"\)/);
});
test("boot guard retains the first exception rather than overwriting it with timeout", () => {
  const guard = read("js/boot-guard.js");
  assert.match(guard, /if \(error && !firstError\) firstError = error/);
  assert.match(guard, /if \(!firstError\) show\(timeoutError/);
  assert.match(guard, /Startup timeout also occurred/);
});
test("boot timeout probes actual module paths and MIME types", () => {
  const guard = read("js/boot-guard.js");
  assert.match(guard, /\.\/js\/main\.js/);
  assert.match(guard, /\.\/js\/components\/pulse-app\.js/);
  assert.match(guard, /content-type/);
  assert.match(guard, /HTTP \$\{response\.status\}/);
});
test("new launcher port isolates stale caches from previous releases", () => {
  const script = read("scripts/start-server.ps1");
  assert.match(script, /\$Port = 8765/);
  assert.match(script, /\$Port -le 8775/);
});
test("service worker cache version is incremented", () => {
  assert.match(read("sw.js"), /pulse-studio-v8/);
});
test("main module detects a registered-but-unmounted component", () => {
  const main = read("js/main.js");
  assert.match(main, /customElements\.whenDefined\("pulse-app"\)/);
  assert.match(main, /workstation shell/);
  assert.match(main, /throw error/);
});
