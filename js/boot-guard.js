/* Classic bootstrap: preserves the first/root startup error and probes module resources. */
(() => {
  let ready = false;
  let overlay = null;
  let firstError = null;
  let stage = "HTML parsed; waiting for bootstrap";
  let stageAt = Date.now();

  const add = (tag, className, value, parent) => {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (value != null) element.textContent = value;
    parent.append(element);
    return element;
  };

  const errorText = error => error?.stack || error?.message || String(error || "Unknown startup error");
  const setStage = value => { stage = value; stageAt = Date.now(); };

  const show = (error, extra = "") => {
    if (error && !firstError) firstError = error;
    if (overlay) {
      const detail = overlay.querySelector("[data-error-detail]");
      if (detail && firstError) detail.textContent = errorText(firstError);
      const note = overlay.querySelector("[data-error-extra]");
      if (note && extra && !note.textContent.includes(extra)) note.textContent += `${note.textContent ? "\n" : ""}${extra}`;
      return;
    }

    overlay = document.createElement("section");
    overlay.id = "pulse-boot-fallback";
    overlay.setAttribute("role", "alert");
    add("p", "eyebrow", "PULSE STUDIO · STARTUP DIAGNOSTICS", overlay);
    add("h1", "", location.protocol === "file:" ? "Use the Windows launcher" : "Pulse Studio could not start", overlay);
    add("p", "", location.protocol === "file:"
      ? "This application requires a local HTTP server. Do not open index.html directly."
      : "The startup process stopped before the workstation became ready. The first error is preserved below.", overlay);
    add("p", "boot-instructions", "1. Extract the ZIP completely.  2. Open the Pulse-Studio folder.  3. Double-click START-WINDOWS.bat.  4. Keep the server terminal open and use the exact localhost URL it opens.", overlay);
    const status = add("p", "status", `Startup stage: ${stage}`, overlay);
    status.dataset.errorExtra = "";
    const detail = add("pre", "boot-error-detail", firstError ? errorText(firstError) : "No exception captured yet.", overlay);
    detail.dataset.errorDetail = "";
    const actions = add("div", "row", null, overlay);
    const reload = add("button", "btn primary", "RELOAD PAGE", actions);
    reload.type = "button";
    reload.addEventListener("click", () => location.reload());
    const readme = add("a", "btn", "OPEN README", actions);
    readme.href = "./README.md"; readme.target = "_blank"; readme.rel = "noopener";
    const diag = add("a", "btn", "OPEN DIAGNOSTICS", actions);
    diag.href = "./diagnostics.html"; diag.target = "_blank"; diag.rel = "noopener";
  };

  const probe = async () => {
    const paths = ["./js/main.js", "./js/components/pulse-app.js", "./js/store/store.js", "./js/audio/engine.js"];
    const results = await Promise.all(paths.map(async path => {
      try {
        const response = await fetch(path, { cache: "no-store", headers: { "X-Pulse-Diagnostic": "startup" } });
        return `${path}: HTTP ${response.status} · ${response.headers.get("content-type") || "no content-type"}`;
      } catch (error) { return `${path}: FETCH FAILED · ${error.message}`; }
    }));
    return results.join("\n");
  };

  window.__pulseBootGuard = {
    show,
    setStage,
    markReady: () => { ready = true; overlay?.remove(); overlay = null; },
    isReady: () => ready
  };
  document.addEventListener("pulse-studio-ready", () => window.__pulseBootGuard.markReady(), { once: true });

  window.addEventListener("error", event => {
    if (event.target instanceof HTMLScriptElement || event.error) {
      const message = event.error || new Error(event.message || `Script resource failed: ${event.target?.src || "unknown script"}`);
      show(message, `Resource: ${event.target?.src || location.href}`);
    }
  }, true);
  window.addEventListener("unhandledrejection", event => show(event.reason || new Error("An unhandled startup promise was rejected.")));

  if (location.protocol === "file:") {
    show(new Error("Unsupported file:// launch. Start Pulse Studio with START-WINDOWS.bat and open its localhost URL."));
    return;
  }

  setStage("Loading js/main.js and the application module graph");
  import("./main.js").catch(error => {
    show(error, "The main JavaScript module graph failed to load or evaluate. See the HTTP probes below.");
  });

  window.setTimeout(async () => {
    if (ready) return;
    const app = document.querySelector("pulse-app");
    const shell = app?.shadowRoot?.querySelector(".shell");
    const fatal = app?.shadowRoot?.querySelector(".pulse-fatal-state");
    const moduleState = customElements.get("pulse-app") ? "pulse-app custom element is registered" : "pulse-app custom element is NOT registered";
    const mountState = shell ? "workstation shell exists" : fatal ? "component rendered its own fatal startup panel" : "workstation shell is missing";
    const resources = await probe();
    const timeoutError = new Error(`Startup did not signal ready after 8 seconds. ${moduleState}; ${mountState}.\n\n${resources}\n\nLast stage: ${stage} (${Date.now() - stageAt} ms in stage).`);
    if (!firstError) show(timeoutError, "Use the exact URL opened by the new launcher. This release uses port 8765+ to avoid old localhost Service Worker caches.");
    else show(null, `Startup timeout also occurred. ${moduleState}; ${mountState}.\n${resources}`);
  }, 8000);
})();
