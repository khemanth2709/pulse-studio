import test from "node:test";
import assert from "node:assert/strict";

test("main entry point imports and validates the registered application mount", async () => {
  const previous = {
    HTMLElement: globalThis.HTMLElement,
    customElements: globalThis.customElements,
    document: globalThis.document,
    window: globalThis.window,
    location: globalThis.location,
    navigator: Object.getOwnPropertyDescriptor(globalThis, "navigator")
  };
  const definitions = new Map();
  globalThis.HTMLElement = class HTMLElementStub {};
  globalThis.customElements = {
    get: name => definitions.get(name),
    define: (name, constructor) => definitions.set(name, constructor),
    whenDefined: async name => { if (!definitions.has(name)) throw new Error(`not defined: ${name}`); }
  };
  globalThis.document = {
    querySelector: selector => selector === "pulse-app"
      ? { shadowRoot: { querySelector: selector => selector === ".shell" ? {} : null } }
      : null
  };
  globalThis.window = { __pulseBootGuard: { setStage() {}, show() {} } };
  globalThis.location = { protocol: "file:" };
  Object.defineProperty(globalThis, "navigator", { configurable: true, value: {} });
  try {
    await import(`../js/main.js?entrypoint-test=${Date.now()}`);
    assert.equal(typeof definitions.get("pulse-app"), "function");
  } finally {
    if (previous.HTMLElement === undefined) delete globalThis.HTMLElement; else globalThis.HTMLElement = previous.HTMLElement;
    if (previous.customElements === undefined) delete globalThis.customElements; else globalThis.customElements = previous.customElements;
    if (previous.document === undefined) delete globalThis.document; else globalThis.document = previous.document;
    if (previous.window === undefined) delete globalThis.window; else globalThis.window = previous.window;
    if (previous.location === undefined) delete globalThis.location; else globalThis.location = previous.location;
    if (previous.navigator) Object.defineProperty(globalThis, "navigator", previous.navigator); else delete globalThis.navigator;
  }
});
