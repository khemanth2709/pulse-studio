// Loaded by js/boot-guard.js using a guarded native ES-module import.
window.__pulseBootGuard?.setStage("Evaluating Pulse Studio application module");
try {
  await import("./components/pulse-app.js");
  await customElements.whenDefined("pulse-app");
  const app = document.querySelector("pulse-app");
  if (!customElements.get("pulse-app")) {
    throw new Error('The app module loaded but did not register the "pulse-app" custom element.');
  }
  if (!app) throw new Error('The <pulse-app> mount element is missing from index.html.');
  if (app.shadowRoot?.querySelector(".pulse-fatal-state")) {
    throw new Error(app.shadowRoot.querySelector(".pulse-fatal-state pre")?.textContent || "PulseApp connectedCallback failed.");
  }
  if (!app.shadowRoot?.querySelector(".shell")) {
    throw new Error("PulseApp was registered but did not render its workstation shell.");
  }
} catch (error) {
  console.error("Pulse Studio application startup failed", error);
  window.__pulseBootGuard?.show(error, "The module entry point caught this error; the first error is retained in the diagnostic panel.");
  throw error;
}

// Offline caching is an enhancement; failure must never prevent the mixer from mounting.
if ("serviceWorker" in navigator && location.protocol !== "file:") {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js", { updateViaCache: "none" }).then(registration => registration.update()).catch(error => {
      console.warn("Pulse Studio offline cache could not be registered", error);
    });
  }, { once: true });
}
