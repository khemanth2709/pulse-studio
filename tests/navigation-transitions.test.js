import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const component = await readFile(new URL("../js/components/pulse-app.js", import.meta.url), "utf8");
const css = await readFile(new URL("../css/main.css", import.meta.url), "utf8");
const notes = await readFile(new URL("../docs/UI-TRANSITIONS.md", import.meta.url), "utf8");

test("screen navigation animates both entering and leaving pages", () => {
  assert.match(component, /previous\.animate\(/);
  assert.match(component, /next\.animate\(/);
  assert.match(component, /duration:190/);
  assert.match(component, /duration:340/);
});

test("rapid screen changes cancel previous animations and stale exits are cleaned", () => {
  assert.match(component, /this\.pageAnimations\|\|\[\]/);
  assert.match(component, /animation\.cancel\(\)/);
  assert.match(component, /page\.classList\.remove\("screen-leaving"\)/);
});

test("navigation updates current page and accessible hidden states", () => {
  assert.match(component, /button\.setAttribute\("aria-current","page"\)/);
  assert.match(component, /page\.inert=!active/);
  assert.match(component, /page\.setAttribute\("aria-hidden","true"\)/);
});

test("transition styles include reduced-motion support", () => {
  assert.match(css, /\.screen\.screen-leaving/);
  assert.match(css, /\.nav \.btn\.nav-current::after/);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  assert.match(notes, /Web Animations API/);
});
