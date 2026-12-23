// Netz zuerst, damit Updates sofort ankommen; ohne Verbindung hilft die gespeicherte Kopie.
const CACHE = "html-viewer-v1";
self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(["./", "icon.png"]))); });
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || !e.request.url.startsWith(self.registration.scope)) return;
  if (new URL(e.request.url).pathname.endsWith("/Wortregen.html")) return; // Liegt nach dem ersten Anzeigen schon als App im Browser
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy))); }
    return r;
  }).catch(async () => await caches.match(e.request, {ignoreSearch: true}) || Response.error()));
});
