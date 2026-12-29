"use strict";
/* ---------- Suche ----------
   Nur diese Datei spricht mit anderen Servern. Jede Anfrage geht durch ask() und nur hinaus, wenn ihr Schalter an ist. */
class SearchError extends Error {}
async function ask(service, url, {fails = T.searchFailed, ...options} = {}) {
  if (!settings[service]) throw new SearchError(T.isOff);
  let r; try { r = await fetch(url, {...options, credentials: "omit", referrerPolicy: "no-referrer", signal: AbortSignal.timeout(20000)}); } catch (e) { throw new SearchError(fails); }
  const data = await r.json().catch(() => null);
  if (!r.ok || !data) throw Object.assign(new SearchError(fails), {status: r.status, reason: data?.error?.status});
  return data;
}

/* Adresse: erst nach dem Tipp auf Suchen und höchstens eine Anfrage pro Sekunde, wie es die Regeln von Nominatim verlangen */
let lastAsked = 0;
async function findAddress(q) {
  const rest = lastAsked + 1100 - Date.now(); if (rest > 0) await new Promise(done => setTimeout(done, rest)); lastAsked = Date.now();
  const [hit] = listOf(await ask("address", `https://nominatim.openstreetmap.org/search?${new URLSearchParams({format: "jsonv2", limit: 1, "accept-language": LANG, q})}`, {fails: T.addressFailed})), lat = parseFloat(hit?.lat), lng = parseFloat(hit?.lon);
  return spot(lat, lng) ? {lat, lng} : null;
}

/* Der zweite Dienst kommt nur dran, wenn der erste nicht antwortet. overpass-api.de fehlt hier, weil es Anfragen ohne Referrer ablehnt. */
const OSM = [
  async (at, radius, type) => {
    const data = await ask("osm", "https://overpass.private.coffee/api/interpreter", {method: "POST", body: new URLSearchParams({data: `[out:json][timeout:15][maxsize:67108864];nwr(around:${radius},${at.lat},${at.lng})[amenity~"^(${KINDS[type].osm.join("|")})$"][name];out center tags;`})});
    if (!Array.isArray(data.elements) || /error/i.test(data.remark)) throw new SearchError(T.searchFailed); // Bricht der Server ab, meldet er das hier und schickt trotzdem Status 200
    return {places: fromOsm(data, type), full: false};
  },
  async (at, radius, type) => {
    const q = new URLSearchParams({lat: at.lat, lon: at.lng, radius: radius / 1000, limit: 50}); for (const t of KINDS[type].osm) q.append("osm_tag", `amenity:${t}`);
    const data = await ask("osm", `https://photon.komoot.io/reverse?${q}`); if (!Array.isArray(data.features)) throw new SearchError(T.searchFailed);
    return {places: fromPhoton(data, type), full: data.features.length >= 50};
  },
];
async function searchOsm(...what) {
  for (const [i, server] of OSM.entries()) try { return await server(...what); } catch (e) { if (i === OSM.length - 1 || !settings.osm) throw e; }
}

const GOOGLE = "https://places.googleapis.com/v1/", FIELDS = ["id", "displayName", "location", "shortFormattedAddress", "primaryTypeDisplayName", "rating", "userRatingCount", "priceLevel", "currentOpeningHours", "websiteUri", "nationalPhoneNumber"];
async function askGoogle(path, fields, body) {
  try { return await ask("google", GOOGLE + path, {method: body ? "POST" : "GET", headers: {"X-Goog-Api-Key": settings.key, ...fields && {"X-Goog-FieldMask": fields}, ...body && {"Content-Type": "application/json"}}, body: body && JSON.stringify(body)}); }
  catch (e) { if (e.status) e.message = e.status === 429 ? T.googleLimit : e.status < 500 ? T.googleRefused : T.searchFailed; throw e; }
}
async function searchGoogle(at, radius, type, rank) {
  const data = await askGoogle("places:searchNearby", FIELDS.map(f => `places.${f}`).join(), {...KINDS[type].google, maxResultCount: 20, rankPreference: rank, languageCode: LANG, locationRestriction: {circle: {center: {latitude: at.lat, longitude: at.lng}, radius}}});
  return {places: fromGoogle(data, type), full: listOf(data.places).length >= 20};
}
/* Kostet bei Google extra, deshalb erst auf Wunsch */
async function loadMore(id) {
  const more = moreFromGoogle(await askGoogle(`places/${id}?languageCode=${LANG}`, "photos,reviews,editorialSummary"));
  more.photos = (await Promise.all(more.photos.map(async p => ({...p, url: photoLink((await askGoogle(`${p.name}/media?maxWidthPx=800&skipHttpRedirect=true`).catch(() => ({}))).photoUri)})))).filter(p => p.url);
  return more;
}

const source = () => settings.google && settings.key ? "google" : settings.osm ? "osm" : "";
/* Bis der Standort sich ändert, wird nichts doppelt gefragt. Ein größerer Umkreis reicht auch für einen kleineren Fußweg, wenn der Dienst darin alles genannt hat. */
let found = [];
async function search(from, {type, minutes, rank}) {
  const by = source(), radius = reach(minutes), sort = by === "google" ? rank : "", known = found.find(f => f.by === by && f.type === type && f.sort === sort && (f.radius === radius || f.radius > radius && !f.full)); if (known) return known;
  const cache = found, result = {by, type, sort, radius, ...await (by === "google" ? searchGoogle(coarse(from), radius, type, rank) : searchOsm(coarse(from), radius, type))}; cache.push(result); return result;
}
