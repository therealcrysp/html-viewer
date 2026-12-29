"use strict";
/* ---------- Suche ----------
   Nur diese Datei spricht mit anderen Servern. Jede Anfrage geht durch ask() und nur hinaus, wenn ihr Schalter an ist. Googles Baustein lädt loadKit() unter derselben Bedingung. */
class SearchError extends Error {}
async function ask(service, url, {fails = T.searchFailed, ...options} = {}) {
  if (!settings[service]) throw new SearchError(T.isOff);
  let r; try { r = await fetch(url, {referrerPolicy: "no-referrer", ...options, credentials: "omit", signal: AbortSignal.timeout(20000)}); } catch (e) { throw new SearchError(fails); }
  const data = await r.json().catch(() => null);
  if (!r.ok || !data) throw Object.assign(new SearchError(fails), {status: r.status, reason: data?.error?.status});
  return data;
}

/* Adresse: erst nach dem Tipp auf Suchen und höchstens eine Anfrage pro Sekunde, wie es die Regeln von Nominatim verlangen.
   Nominatim will außerdem erkennen, woher die Anfrage kommt. Deshalb geht nur hier die Adresse der Website mit. */
let lastAsked = 0;
async function findAddress(q) {
  const rest = lastAsked + 1100 - Date.now(); if (rest > 0) await new Promise(done => setTimeout(done, rest)); lastAsked = Date.now();
  const [hit] = listOf(await ask("address", `https://nominatim.openstreetmap.org/search?${new URLSearchParams({format: "jsonv2", limit: 1, "accept-language": LANG, q})}`, {fails: T.addressFailed, referrerPolicy: "origin"})), lat = parseFloat(hit?.lat), lng = parseFloat(hit?.lon);
  return spot(lat, lng) ? {lat, lng} : null;
}

/* overpass-api.de fehlt hier, weil es Anfragen ohne Referrer ablehnt. Eine Anfrage nennt alle Arten im größten Umkreis, gefiltert wird auf dem Gerät. */
async function searchOsm(at) {
  const amenities = Object.values(KINDS).flatMap(k => k.osm).join("|");
  const data = await ask("osm", "https://overpass.private.coffee/api/interpreter", {method: "POST", body: new URLSearchParams({data: `[out:json][timeout:15][maxsize:67108864];nwr(around:${reach(MINUTES.at(-1))},${at.lat},${at.lng})[amenity~"^(${amenities})$"][name];out center tags;`})});
  if (!Array.isArray(data.elements) || /error/i.test(data.remark)) throw new SearchError(T.searchFailed); // Bricht der Server ab, meldet er das hier und schickt trotzdem Status 200
  return {places: fromOsm(data), full: []};
}

const GOOGLE = "https://places.googleapis.com/v1/places:searchNearby", FIELDS = ["id", "displayName", "location", "shortFormattedAddress", "primaryTypeDisplayName", "rating", "userRatingCount", "priceLevel", "currentOpeningHours", "websiteUri", "nationalPhoneNumber"];
async function askGoogle(body) {
  try { return await ask("google", GOOGLE, {method: "POST", headers: {"X-Goog-Api-Key": settings.key, "X-Goog-FieldMask": FIELDS.map(f => `places.${f}`).join(), "Content-Type": "application/json"}, body: JSON.stringify(body)}); }
  catch (e) { if (e.status) e.message = e.status === 429 ? T.googleLimit : e.status < 500 ? T.googleRefused : T.searchFailed; throw e; }
}
/* Je Art die beliebtesten und die nächsten, weil Google je Anfrage höchstens 20 nennt. Erst die beliebten in Googles Reihenfolge, dann was noch fehlt. */
async function searchGoogle(at) {
  const circle = {center: {latitude: at.lat, longitude: at.lng}, radius: reach(MINUTES.at(-1))};
  const kinds = await Promise.all(Object.keys(KINDS).map(async type => {
    const answers = await Promise.all(["POPULARITY", "DISTANCE"].map(rankPreference => askGoogle({...KINDS[type].google, maxResultCount: 20, rankPreference, languageCode: LANG, locationRestriction: {circle}})));
    const [popular, near] = answers.map(data => fromGoogle(data, type)), known = new Set(popular.map(p => p.id));
    return {type, places: [...popular, ...near.filter(p => !known.has(p.id))], full: answers.some(data => listOf(data.places).length >= 20)};
  }));
  return {places: kinds.flatMap(k => k.places), full: kinds.filter(k => k.full).map(k => k.type)};
}
/* Vorschaubilder, Fotos und Bewertungen zeigt Googles eigener Baustein „Places UI Kit“. Mit dem kostenlosen Demo-Schlüssel gibt es sie nur dort, die Places API lässt sie dann einfach weg.
   Sein Skript kommt erst, wenn die erste Karte zu sehen ist, fragt selbst weiter bei Google an und holt die Bilder von lh3.googleusercontent.com. Es nimmt je Seitenaufruf nur einen Schlüssel an, kitKey merkt sich welchen. */
let kit = null, kitKey = "";
function loadKit() {
  if (source() !== "google") return Promise.reject(new SearchError(T.isOff));
  return kit ||= new Promise((ok, no) => {
    /* Im Launcher öffnen sich die Links im Baustein sonst nicht, weil er sie in verschlossenen Schatten legt */
    const attach = Element.prototype.attachShadow; Element.prototype.attachShadow = function (o) { return attach.call(this, {...o, mode: "open"}); };
    kitKey = settings.key; window.kitReady = () => google.maps.importLibrary("places").then(ok, no); setTimeout(no, 20000);
    const s = document.createElement("script"); s.onerror = no; s.src = `https://maps.googleapis.com/maps/api/js?${new URLSearchParams({key: kitKey, loading: "async", language: LANG, v: "weekly", callback: "kitReady"})}`; document.head.append(s);
  }).catch(() => { kit = null; throw new SearchError(T.kitFailed); });
}

/* Ist Google an, gilt nur Google. Ohne Schlüssel wird dann gar nicht gesucht. */
const source = () => settings.google ? settings.key ? "google" : "" : settings.osm ? "osm" : "";
/* Bis der Standort sich ändert, wird je Quelle nur einmal gefragt, auch nach Vorschaubildern. Hier liegt schon die laufende Anfrage, damit schnelles Umschalten nicht doppelt fragt.
   Scheitert sie, fliegt sie wieder raus, dann fragt der nächste Versuch neu. */
let found = {};
function search(from) {
  const by = source(), cache = found;
  if (!cache[by]) { cache[by] = (by === "google" ? searchGoogle : searchOsm)(coarse(from)); cache[by].catch(() => delete cache[by]); }
  return cache[by];
}
