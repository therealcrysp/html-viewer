"use strict";
/* ---------- Orte ----------
   Rechnet nur, fragt niemanden und zeigt nichts an. Was die Dienste schicken, wird hier geprüft und auf eine gemeinsame Form gebracht:
   {id, type, name, kind, lat, lng, address, phone, website, hours, week, open, extras, stars, count, price}. Was fehlt, ist leer. */
const KINDS = {
  restaurant: {osm: ["restaurant"], google: {includedTypes: ["restaurant"], excludedPrimaryTypes: ["cafe", "coffee_shop", "tea_house", "bakery", "fast_food_restaurant", "meal_takeaway", "snack_bar", "kebab_shop", "hotel"]}},
  cafe: {osm: ["cafe"], google: {includedPrimaryTypes: ["cafe", "coffee_shop", "tea_house"]}},
  snack: {osm: ["fast_food", "food_court"], google: {includedPrimaryTypes: ["fast_food_restaurant", "meal_takeaway", "snack_bar", "kebab_shop", "falafel_restaurant", "shawarma_restaurant", "gyro_restaurant", "hamburger_restaurant", "hot_dog_stand", "sandwich_shop", "food_court"]}},
};
const MINUTES = [5, 10, 15, 30];
const PACE = 80, DETOUR = 1.3; // 80 Meter pro Minute; Fußwege sind im Schnitt etwa 1,3-mal so lang wie die Luftlinie

/* Hinaus geht nur die Ecke eines Rasters von 0,01 Grad, höchstens 1,1 km breit. Der Umkreis wächst immer um denselben Wert, sonst verriete er den genauen Standort. */
const SLACK = 800; // Meter. Weiter als 786 liegt die gerundete Stelle nie weg
const coarse = p => ({lat: +p.lat.toFixed(2), lng: +p.lng.toFixed(2)});
const reach = minutes => Math.ceil(minutes * PACE / DETOUR) + SLACK;

function distance(a, b) {
  const r = Math.PI / 180, x = Math.sin((b.lat - a.lat) * r / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((b.lng - a.lng) * r / 2) ** 2;
  return 12742000 * Math.asin(Math.sqrt(x));
}
/* Was zu Fuß in dieser Zeit erreichbar ist. byDistance: die nächsten zuerst, sonst bleibt die Reihenfolge */
function nearby(places, from, minutes, byDistance) {
  const list = places.map(p => ({...p, meters: distance(from, p) * DETOUR})).filter(p => p.meters <= minutes * PACE);
  return byDistance ? list.sort((a, b) => a.meters - b.meters) : list;
}

/* ---------- Fremde Angaben prüfen ---------- */
const plain = (v, most = 120) => typeof v === "string" ? v.replace(/[\s\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069]+/g, " ").trim().slice(0, most) : "";
const listOf = v => Array.isArray(v) ? v : [];
function webLink(v) {
  const text = plain(v, 500).split(/;\s*(?=https?:|www\.)/)[0]; if (!text) return "";
  try { const u = new URL(/^[a-z][a-z\d+.-]*:/i.test(text) && !/^[^/]*\.[^/]*:\d/.test(text) ? text : `https://${text}`); return /^https?:$/.test(u.protocol) && u.hostname.includes(".") && !u.username ? u.href : ""; } catch (e) { return ""; }
}
const phoneOf = v => { const text = plain(v, 60).split(";")[0].trim(); return /^\+?[\d\s()/.-]{4,}$/.test(text) ? text : ""; };
const spot = (lat, lng) => Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;

/* ---------- OpenStreetMap ---------- */
const EXTRAS = {wheelchair: ["yes"], outdoor_seating: ["yes"], takeaway: ["yes", "only"], "diet:vegetarian": ["yes", "only"], "diet:vegan": ["yes", "only"]};
function fromOsm(data, type) {
  return listOf(data?.elements).flatMap(e => {
    const t = e?.tags || {}, lat = e?.lat ?? e?.center?.lat, lng = e?.lon ?? e?.center?.lon, name = plain(t.name);
    if (!name || !spot(lat, lng) || !KINDS[type].osm.includes(t.amenity)) return [];
    const street = plain(`${plain(t["addr:street"] || t["addr:place"])} ${plain(t["addr:housenumber"], 20)}`), town = plain(`${plain(t["addr:postcode"], 12)} ${plain(t["addr:city"])}`);
    return [{id: `${e.type}/${e.id}`, type, name, lat, lng, kind: plain(t.cuisine, 200).toLowerCase().split(/\s*;\s*/).filter(Boolean), address: [street, town].filter(Boolean).join(", "), phone: phoneOf(t.phone || t["contact:phone"]), website: webLink(t.website || t["contact:website"]),
      hours: plain(t.opening_hours, 400), week: [], extras: Object.keys(EXTRAS).filter(k => EXTRAS[k].includes(t[k]))}];
  });
}
/* Photon liefert dieselben Daten in anderer Form und ohne Öffnungszeiten */
const fromPhoton = (data, type) => fromOsm({elements: listOf(data?.features).map(({properties: p = {}, geometry: g} = {}) => ({type: p.osm_type, id: p.osm_id, lat: g?.coordinates?.[1], lon: g?.coordinates?.[0],
  tags: {...p.extra, amenity: p.osm_key === "amenity" ? p.osm_value : "", name: p.name, "addr:street": p.street, "addr:housenumber": p.housenumber, "addr:postcode": p.postcode, "addr:city": p.city}}))}, type);

/* Öffnungszeiten aus OpenStreetMap: true oder false, wenn sie sicher zu lesen sind, sonst null
   shortcut: Feiertage und die Uhrzeit an einem weit entfernten Ort zählen nicht mit, dafür bräuchte es eine Bibliothek. */
const DAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
function openNow(text, now) {
  if (/^24\/7$/.test(text)) return true;
  const day = "(?:Mo|Tu|We|Th|Fr|Sa|Su|PH|SH)", span = "\\d{1,2}:\\d\\d\\s*-\\s*\\d{1,2}:\\d\\d", rule = new RegExp(`^((?:${day}(?:\\s*-\\s*${day})?\\s*,?\\s*)*)(off|closed|${span}(?:\\s*,\\s*${span})*)$`), week = DAYS.map(() => []);
  const rules = text.split(";").map(r => r.trim()).filter(Boolean); if (!rules.length) return null;
  for (const r of rules) {
    const m = r.match(rule); if (!m) return null;
    const times = [...m[2].matchAll(/(\d+):(\d+)\s*-\s*(\d+):(\d+)/g)].map(([, a, b, c, d]) => { const from = a * 60 + +b, to = c * 60 + +d; return [from, to > from ? to : to + 1440]; });
    const days = new Set(m[1] ? [] : DAYS.keys());
    for (const [, a, b] of m[1].matchAll(/([A-Z][a-zH])(?:\s*-\s*([A-Z][a-zH]))?/g)) { const from = DAYS.indexOf(a), to = b ? DAYS.indexOf(b) : from; if (from < 0 || to < 0) { if (b) return null; continue; } for (let d = from; ; d = (d + 1) % 7) { days.add(d); if (d === to) break; } }
    for (const d of days) week[d] = times;
  }
  const today = (now.getDay() + 6) % 7, at = now.getHours() * 60 + now.getMinutes(), within = (d, minute) => week[d].some(([a, b]) => minute >= a && minute < b);
  return within(today, at) || within((today + 6) % 7, at + 1440);
}

/* ---------- Google ---------- */
const PRICES = {PRICE_LEVEL_INEXPENSIVE: 1, PRICE_LEVEL_MODERATE: 2, PRICE_LEVEL_EXPENSIVE: 3, PRICE_LEVEL_VERY_EXPENSIVE: 4};
const starsOf = v => v >= 1 && v <= 5 ? v : 0;
function fromGoogle(data, type) {
  return listOf(data?.places).flatMap(p => {
    const lat = p?.location?.latitude, lng = p?.location?.longitude, name = plain(p?.displayName?.text), id = plain(p?.id, 300), open = p?.currentOpeningHours?.openNow;
    if (!name || !/^[\w-]+$/.test(id) || !spot(lat, lng)) return [];
    return [{id, type, name, lat, lng, kind: plain(p.primaryTypeDisplayName?.text), address: plain(p.shortFormattedAddress, 200), phone: phoneOf(p.nationalPhoneNumber), website: webLink(p.websiteUri), hours: "",
      week: listOf(p.currentOpeningHours?.weekdayDescriptions).slice(0, 7).map(l => plain(l)).filter(Boolean), open: typeof open === "boolean" ? open : null, extras: [], stars: starsOf(p.rating), count: Number.isInteger(p.userRatingCount) && p.userRatingCount > 0 ? p.userRatingCount : 0, price: PRICES[p.priceLevel] || 0}];
  });
}
function moreFromGoogle(data) {
  return {about: plain(data?.editorialSummary?.text, 600), photos: listOf(data?.photos).slice(0, 4).filter(p => /^places\/[\w-]+\/photos\/[\w-]+$/.test(p?.name)).map(p => ({name: p.name, by: plain(p.authorAttributions?.[0]?.displayName)})),
    reviews: listOf(data?.reviews).slice(0, 5).map(r => ({by: plain(r?.authorAttribution?.displayName), when: plain(r?.relativePublishTimeDescription), stars: starsOf(r?.rating), text: plain(r?.text?.text, 1500)})).filter(r => r.by && (r.text || r.stars))};
}
const photoLink = v => { try { const u = new URL(v); return u.protocol === "https:" && u.host === "lh3.googleusercontent.com" ? u.href : ""; } catch (e) { return ""; } };

/* ---------- Einstellungen ----------
   Der Speicherplatz heißt noch wie in der ersten Fassung, so kommen Schlüssel und Auswahl von dort mit. Dienste sind nur an, wenn das ausdrücklich dort steht. */
const STORE = "restaurant-finder", KEY = /^[\w-]{20,200}$/;
function readSettings(text, apple) {
  let s = {}; try { s = JSON.parse(text) || {}; } catch (e) {}
  return {osm: s.osm === true, address: s.address === true, google: s.google === true, key: KEY.test(s.key) ? s.key : "", maps: s.maps === "apple" || s.maps === "google" ? s.maps : apple ? "apple" : "google",
    type: Object.hasOwn(KINDS, s.type) ? s.type : "restaurant", minutes: MINUTES.includes(s.minutes) ? s.minutes : 10, rank: s.rank === "DISTANCE" ? "DISTANCE" : "POPULARITY"};
}
