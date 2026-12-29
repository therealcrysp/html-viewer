"use strict";
/* ---------- Suche ----------
   Nur diese Datei spricht mit anderen Servern. Jede Anfrage geht durch ask() und nur hinaus, wenn ihr Schalter an ist. */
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

const GOOGLE = "https://places.googleapis.com/v1/", FIELDS = ["id", "displayName", "location", "shortFormattedAddress", "primaryTypeDisplayName", "rating", "userRatingCount", "priceLevel", "currentOpeningHours", "websiteUri", "nationalPhoneNumber"];
async function askGoogle(path, fields, body) {
  try { return await ask("google", GOOGLE + path, {method: body ? "POST" : "GET", headers: {"X-Goog-Api-Key": settings.key, ...fields && {"X-Goog-FieldMask": fields}, ...body && {"Content-Type": "application/json"}}, body: body && JSON.stringify(body)}); }
  catch (e) { if (e.status) e.message = e.status === 429 ? T.googleLimit : e.status < 500 ? T.googleRefused : T.searchFailed; throw e; }
}
/* Je Art die beliebtesten und die nächsten, weil Google je Anfrage höchstens 20 nennt. Erst die beliebten in Googles Reihenfolge, dann was noch fehlt. */
async function searchGoogle(at) {
  const mask = FIELDS.map(f => `places.${f}`).join(), circle = {center: {latitude: at.lat, longitude: at.lng}, radius: reach(MINUTES.at(-1))};
  const kinds = await Promise.all(Object.keys(KINDS).map(async type => {
    const answers = await Promise.all(["POPULARITY", "DISTANCE"].map(rankPreference => askGoogle("places:searchNearby", mask, {...KINDS[type].google, maxResultCount: 20, rankPreference, languageCode: LANG, locationRestriction: {circle}})));
    const [popular, near] = answers.map(data => fromGoogle(data, type)), known = new Set(popular.map(p => p.id));
    return {type, places: [...popular, ...near.filter(p => !known.has(p.id))], full: answers.some(data => listOf(data.places).length >= 20)};
  }));
  return {places: kinds.flatMap(k => k.places), full: kinds.filter(k => k.full).map(k => k.type)};
}
/* Kostet bei Google extra, deshalb erst auf Wunsch */
async function loadMore(id) {
  const more = moreFromGoogle(await askGoogle(`places/${id}?languageCode=${LANG}`, "photos,reviews,editorialSummary"));
  more.photos = (await Promise.all(more.photos.map(async p => ({...p, url: photoLink((await askGoogle(`${p.name}/media?maxWidthPx=800&skipHttpRedirect=true`).catch(() => ({}))).photoUri)})))).filter(p => p.url);
  return more;
}

/* Ist Google an, gilt nur Google. Ohne Schlüssel wird dann gar nicht gesucht. */
const source = () => settings.google ? settings.key ? "google" : "" : settings.osm ? "osm" : "";
/* Bis der Standort sich ändert, wird je Quelle nur einmal gefragt. Hier liegt schon die laufende Anfrage, damit schnelles Umschalten nicht doppelt fragt.
   Scheitert sie, fliegt sie wieder raus, dann fragt der nächste Versuch neu. */
let found = {};
function search(from) {
  const by = source(), cache = found;
  if (!cache[by]) { cache[by] = (by === "google" ? searchGoogle : searchOsm)(coarse(from)); cache[by].catch(() => delete cache[by]); }
  return cache[by];
}
