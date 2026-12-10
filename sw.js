const CACHE = "pulse-studio-v8";
const APP_SHELL = [
  "./", "./index.html", "./manifest.webmanifest", "./css/main.css", "./css/tokens.css",
  "./js/main.js", "./js/boot-guard.js", "./js/components/pulse-app.js", "./js/audio/engine.js", "./js/audio/bpm.js", "./js/audio/filter-scale.js", "./js/audio/wav-export.js", "./js/audio/wav-export-core.js",
  "./js/store/store.js", "./js/ai/fallback-parser.js", "./js/ai/schema.js", "./js/ai/prompt-service.js",
  "./js/storage/idb.js", "./js/storage/opfs.js", "./js/storage/audio-library.js",
  "./js/audio/file-validation.js", "./js/audio/wav-decoder.js", "./js/audio/wav-decoder-core.js",
  "./js/store/patches.js", "./js/workers/decode.worker.js", "./js/workers/wav-decode.worker.js", "./js/workers/meter.worklet.js", "./js/workers/wav-export.worker.js",
  "./assets/icon.svg", "./assets/icon-192.png", "./assets/icon-512.png", "./OPEN-ME-FIRST.html", "./OPEN-ME-FIRST.txt",
  "./demo-audio/Demo_A_Warm_Pads.wav", "./demo-audio/Demo_B_LoFi_Drums.wav",
  "./diagnostics.html", "./js/diagnostics.js"
];
self.addEventListener("install", event => event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(APP_SHELL)).then(() => self.skipWaiting())));
self.addEventListener("activate", event => event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim())));
self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;
  const isNavigation = request.mode === "navigate" || new URL(request.url).pathname.endsWith("/index.html");
  if (isNavigation) {
    event.respondWith(fetch(request).then(response => {
      if (response.ok) caches.open(CACHE).then(cache => cache.put("./index.html", response.clone()));
      return response;
    }).catch(async () => (await caches.match("./index.html")) || (await caches.match("./"))));
    return;
  }
  event.respondWith(caches.match(request).then(cached => cached || fetch(request).then(response => {
    if (response.ok) caches.open(CACHE).then(cache => cache.put(request, response.clone()));
    return response;
  })));
});
