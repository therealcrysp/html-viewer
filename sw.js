/* App-Launcher, Copyright (c) 2026 therealcrysp. CC BY-NC-SA 4.0, https://github.com/therealcrysp/html-viewer/blob/main/LIZENZ.md */
// Netz zuerst und immer nachgefragt, damit Updates sofort und alle Dateien in derselben Fassung ankommen; ohne Verbindung hilft die gespeicherte Kopie.
const CACHE = "html-viewer-v4";
self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(["./", "icon.png", "gemeinsam/sprache.js", "gemeinsam/fenster.js", "launcher/de.js", "launcher/ru.js"]))); });
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(names => Promise.all(names.filter(n => n.startsWith("html-viewer-") && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || !e.request.url.startsWith(self.registration.scope)) return;
  const path = new URL(e.request.url).pathname; if (/\/(?:wortgarten|sternreise|blitzbirne|quatschkopf|wuerfeln|rauswurf|umdieecke)\/(?!symbol\.svg$)|\/gemeinsam\/(?!(?:sprache|fenster)\.js$)|\/(?:Wortregen|Steinrennen)\.html$/.test(path)) return; // Liegen nach dem Hinzufügen schon als Apps im Browser
  e.respondWith(fetch(e.request, {cache: "no-cache"}).then(r => {
    if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy))); }
    return r;
  }).catch(async () => await caches.match(e.request, {ignoreSearch: true}) || Response.error()));
});
