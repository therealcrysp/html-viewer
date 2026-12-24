/* HTML-Öffner, Copyright (c) 2026 therealcrysp. CC BY-NC-SA 4.0, https://github.com/therealcrysp/html-viewer/blob/main/LIZENZ.md */
// Netz zuerst, damit Updates sofort ankommen; ohne Verbindung hilft die gespeicherte Kopie.
const CACHE = "html-viewer-v1";
self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(["./", "icon.png"]))); });
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || !e.request.url.startsWith(self.registration.scope)) return;
  if (/\/(?:Wortregen|Steinrennen)\.html$/.test(new URL(e.request.url).pathname)) return; // Liegen nach dem Hinzufügen schon als Apps im Browser
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy))); }
    return r;
  }).catch(async () => await caches.match(e.request, {ignoreSearch: true}) || Response.error()));
});
