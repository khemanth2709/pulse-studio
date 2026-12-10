import { readdir, readFile, access } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const walk = async directory => {
  const files = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = resolve(directory, entry.name);
    if (entry.isDirectory()) files.push(...await walk(path)); else files.push(path);
  }
  return files;
};
const js = (await walk(resolve(root, "js"))).filter(file => file.endsWith(".js"));
let errors = 0;
for (const file of js) {
  const result = spawnSync(process.execPath, ["--check", file], { encoding: "utf8" });
  if (result.status !== 0) { errors++; process.stderr.write(`${file}\n${result.stderr}`); }
}
const sw = await readFile(resolve(root, "sw.js"), "utf8");
const shell = sw.match(/const APP_SHELL = \[([\s\S]*?)\];/);
if (!shell) throw new Error("Service Worker APP_SHELL array not found");
for (const [, relative] of shell[1].matchAll(/"(\.\/[^"]+)"/g)) await access(resolve(root, relative.slice(2)));
const html = await readFile(resolve(root, "index.html"), "utf8");
const bootGuard = await readFile(resolve(root, "js/boot-guard.js"), "utf8");
if (html.indexOf('src="./js/boot-guard.js"') < 0 || !bootGuard.includes('import("./main.js")')) throw new Error("Classic boot guard must be the sole entry point and load the module graph dynamically");
if (!bootGuard.includes('location.protocol === "file:"') || !bootGuard.includes("START-WINDOWS.bat")) throw new Error("Boot guard file-protocol recovery instructions are missing");
const app = await readFile(resolve(root, "js/components/pulse-app.js"), "utf8");
const pages = [...app.matchAll(/<section class="screen(?: active)?" data-page="(\d+)"/g)].map(match => Number(match[1]));
if (pages.length !== 22 || pages.some((page, index) => page !== index)) throw new Error(`Expected 22 ordered screens; found ${pages.length}`);
console.log(`Checked ${js.length} JavaScript modules; ${pages.length} screen destinations; Service Worker assets resolve.`);
if (errors) process.exit(1);
