import test from "node:test";
import assert from "node:assert/strict";
import { readFile, access } from "node:fs/promises";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = path => readFile(resolve(root, path), "utf8");

test("all 22 screen destinations are present in the prescribed order", async () => {
  const html = await read("js/components/pulse-app.js");
  const screens = [...html.matchAll(/<section class="screen(?: active)?" data-page="(\d+)"/g)].map(m => Number(m[1]));
  assert.deepEqual(screens, Array.from({ length: 22 }, (_, i) => i));
});

test("service worker app-shell cache paths all exist", async () => {
  const sw = await read("sw.js");
  const block = sw.match(/const APP_SHELL = \[([\s\S]*?)\];/);
  assert.ok(block, "APP_SHELL array exists");
  const paths = [...block[1].matchAll(/"(\.\/[^\"]+)"/g)].map(m => m[1]);
  assert.ok(paths.length >= 15);
  for (const path of paths) await access(resolve(root, path.replace(/^\.\//, "")));
});

test("the shipped application uses no framework, CDN script or runtime dependency", async () => {
  const html = await read("index.html");
  const manifest = JSON.parse(await read("manifest.webmanifest"));
  const pkg = JSON.parse(await read("package.json"));
  assert.doesNotMatch(html, /<script[^>]+src=["']https?:/i);
  assert.doesNotMatch(html, /react|vue|angular|tailwind|bootstrap/i);
  assert.deepEqual(pkg.dependencies || {}, {});
  assert.ok(manifest.name.includes("Pulse Studio"));
});

test("responsive desktop/tablet and reduced-motion styling is present", async () => {
  const css = await read("css/main.css");
  assert.match(css, /@media\s*\(max-width:\s*1050px\)/);
  assert.match(css, /@media\s*\(max-width:\s*760px\)/);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  assert.match(css, /prefers-contrast:\s*more/);
});

test("all relative JavaScript imports and worker URLs resolve", async () => {
  const { readdir } = await import("node:fs/promises");
  const walk = async dir => { const result = []; for (const entry of await readdir(dir, { withFileTypes: true })) { if (entry.isDirectory()) result.push(...await walk(resolve(dir, entry.name))); else result.push(resolve(dir, entry.name)); } return result; };
  const files = (await walk(resolve(root, "js"))).filter(path => path.endsWith(".js"));
  for (const filename of files) {
    const source = await readFile(filename, "utf8");
    const refs = [
      ...[...source.matchAll(/(?:from\s*|import\s*)["'](\.{1,2}\/[^"']+)["']/g)].map(match => match[1]),
      ...[...source.matchAll(/new URL\(["'](\.{1,2}\/[^"']+)["']/g)].map(match => match[1])
    ];
    for (const ref of refs) await access(resolve(dirname(filename), ref));
  }
});

test("worker decode, validation, patch history and diagnostics modules exist", async () => {
  for (const file of ["js/audio/file-validation.js", "js/audio/wav-decoder.js", "js/audio/wav-decoder-core.js", "js/storage/audio-library.js", "js/store/patches.js", "js/workers/wav-decode.worker.js", "js/diagnostics.js", "diagnostics.html"]) await access(resolve(root, file));
  const sw = await read("sw.js");
  for (const asset of ["wav-decode.worker.js", "audio-library.js", "diagnostics.html", "Demo_A_Warm_Pads.wav"]) assert.ok(sw.includes(asset), `missing from offline shell: ${asset}`);
});

test("all 22 screens have a direct index entry", async () => {
  const source = await read("js/components/pulse-app.js");
  const definition = source.match(/const SCREENS=\[([\s\S]*?)\];/);
  assert.ok(definition, "screen title inventory exists");
  assert.equal([...definition[1].matchAll(/"[^"]+"/g)].length, 22);
  assert.match(source, /SCREENS\.map\(\(name,index\)=>/);
  assert.match(source, /data-open-screen="\$\{index\}"/);
});


test("boot guard explains file protocol launches and catches module startup failures", async () => {
  const html = await read("index.html");
  const guard = await read("js/boot-guard.js");
  const main = await read("js/main.js");
  const guardPosition = html.indexOf('src="./js/boot-guard.js"');
  assert.ok(guardPosition >= 0, "classic boot guard is loaded from index.html");
  assert.doesNotMatch(html, /type=["']module["']/, "boot guard is the single module entry point");
  assert.match(guard, /import\("\.\/main\.js"\)/, "boot guard dynamically imports main.js");
  assert.match(guard, /location\.protocol\s*===\s*"file:"/);
  assert.match(guard, /START-WINDOWS\.bat/);
  assert.match(guard, /pulse-studio-ready/);
  assert.match(main, /await import\("\.\/components\/pulse-app\.js"\)/);
  assert.match(main, /customElements\.get\("pulse-app"\)/);
  assert.match(main, /__pulseBootGuard\?\.show/);
  assert.match(guard, /firstError/);
  assert.match(guard, /content-type/);
});

test("application component is registered as pulse-app and emits a ready event", async () => {
  const source = await read("js/components/pulse-app.js");
  assert.match(source, /customElements\.define\(\s*["']pulse-app["']\s*,\s*PulseApp\s*\)/,
    "PulseApp must be registered so the <pulse-app> host is upgraded and connectedCallback runs");
  assert.match(source, /pulse-studio-ready/);
  assert.match(source, /renderStartupError\(error\)/);
  assert.match(source, /pulse-fatal-state/);
});

test("new boot guide and boot guard are precached by the current Service Worker", async () => {
  const sw = await read("sw.js");
  assert.match(sw, /pulse-studio-v8/);
  for (const asset of ["./js/boot-guard.js", "./OPEN-ME-FIRST.html", "./OPEN-ME-FIRST.txt"]) {
    assert.ok(sw.includes(asset), `missing from offline shell: ${asset}`);
    await access(resolve(root, asset.slice(2)));
  }
});

test("advanced offline exporter and DJ filter scale are part of the offline app shell", async () => {
  const sw = await read("sw.js");
  for (const asset of ["./js/audio/wav-export.js", "./js/audio/wav-export-core.js", "./js/audio/filter-scale.js", "./js/workers/wav-export.worker.js"]) {
    assert.ok(sw.includes(asset), `missing advanced offline module from app shell: ${asset}`);
    await access(resolve(root, asset.slice(2)));
  }
});

test("deck controls, hot cues, loop, timed crossfade and WAV export are wired", async () => {
  const app = await read("js/components/pulse-app.js");
  assert.match(app, /data-filter=/);
  assert.match(app, /data-rate=/);
  assert.match(app, /data-loop=/);
  assert.match(app, /data-hot-cue=/);
  assert.match(app, /scheduleTransition\(/);
  assert.match(app, /cancelTransition\(/);
  assert.match(app, /exportCurrentMix\(/);
});
