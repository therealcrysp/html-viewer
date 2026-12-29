/* „Um die Ecke“ ohne Browser prüfen: node --test tests/umdieecke.test.js */
const test = require("node:test"), assert = require("node:assert/strict"), {read, versionOf} = require("./laden.js");
const NAMES = "KINDS, MINUTES, PACE, DETOUR, coarse, reach, distance, nearby, fromOsm, openNow, readSettings, source, search, findAddress, SearchError";
/* orte.js und suche.js zusammen, der Netzzugriff ist ersetzt. answer liefert je Anfrage die Antwort oder wirft */
function load(settings = {}, answer = () => ({elements: []})) {
  const asked = [], fetch = async (url, options) => { asked.push({url: String(url), options}); const data = await answer(String(url), options); return {ok: true, status: 200, json: async () => data}; };
  const code = `"use strict"; ${read("umdieecke/orte.js").replace('"use strict";', "")}; ${read("umdieecke/suche.js").replace('"use strict";', "")}; return {${NAMES}}`;
  return {...new Function("fetch", "settings", "T", "LANG", code)(fetch, settings, {searchFailed: "Fehler", isOff: "aus", addressFailed: "Adresse"}, "de"), asked, settings};
}
const BERLIN = {lat: 52.52, lng: 13.405}, place = (id, amenity, name = `Ort ${id}`) => ({type: "node", id, lat: 52.52, lon: 13.405, tags: {amenity, name}});

test("Der Standort wird auf 0,01 Grad gerundet", () => {
  const {coarse} = load(); assert.deepEqual(coarse(BERLIN), {lat: 52.52, lng: 13.41});
  assert.deepEqual(coarse({lat: 52.5249, lng: -0.004}), {lat: 52.52, lng: -0}); assert.deepEqual(coarse({lat: -33.865, lng: 151.2094}), {lat: -33.86, lng: 151.21});
});

test("Der Umkreis hängt nur von den Minuten ab", () => {
  const {reach, MINUTES, PACE, DETOUR} = load(); for (const m of MINUTES) assert.equal(reach(m), Math.ceil(m * PACE / DETOUR) + 800); assert.equal(reach(30), 2647);
});

test("Fünf Minuten: Fußwege von 150 und 390 m bleiben, 520 m nicht, die nächsten zuerst", () => {
  const {nearby, DETOUR} = load(), at = walk => ({name: String(walk), lat: BERLIN.lat + walk / DETOUR / 111195, lng: BERLIN.lng}), list = nearby([at(520), at(390), at(150)], BERLIN, 5, true);
  assert.deepEqual(list.map(p => p.name), ["150", "390"]); assert.deepEqual(list.map(p => Math.round(p.meters)), [150, 390]);
  assert.deepEqual(nearby([at(390), at(150)], BERLIN, 5, false).map(p => p.name), ["390", "150"], "Ohne Sortieren bleibt die Reihenfolge");
});

test("OpenStreetMap: Jeder Ort bekommt seinen Typ, Kaputtes fällt weg", () => {
  const {fromOsm} = load();
  const places = fromOsm({elements: [place(1, "restaurant"), place(2, "cafe"), place(3, "fast_food"), place(4, "food_court"), place(5, "bar"), {type: "node", id: 6, lat: 52, lon: 13}, {...place(7, "cafe"), lat: "x"}, place(8, "cafe", "  "), null, {}, 7]});
  assert.deepEqual(places.map(p => [p.id, p.type]), [["node/1", "restaurant"], ["node/2", "cafe"], ["node/3", "snack"], ["node/4", "snack"]]);
  assert.deepEqual(fromOsm(null), []); assert.deepEqual(fromOsm({elements: "x"}), []);
});

test("Öffnungszeiten, auch über Mitternacht", () => {
  const {openNow} = load(), at = (day, h, m = 0) => new Date(2026, 0, 5 + day, h, m); // Der 5.1.2026 ist ein Montag
  assert.equal(openNow("24/7", at(0, 3)), true); assert.equal(openNow("Mo-Fr 09:00-17:00", at(0, 12)), true); assert.equal(openNow("Mo-Fr 09:00-17:00", at(5, 12)), false);
  assert.equal(openNow("Fr 18:00-02:00", at(4, 23)), true); assert.equal(openNow("Fr 18:00-02:00", at(5, 1, 30)), true); assert.equal(openNow("Fr 18:00-02:00", at(5, 3)), false); assert.equal(openNow("Su 20:00-01:00", at(0, 0, 30)), true);
  assert.equal(openNow("nach Vereinbarung", at(0, 12)), null); assert.equal(openNow("", at(0, 12)), null);
});

test("Einstellungen: Alles ist aus, ein alter Speicherstand behält seinen Schlüssel", () => {
  const {readSettings} = load(), off = s => [s.osm, s.address, s.google];
  for (const text of [null, "", "kaputt", "{}", '{"osm":"true","google":1}']) { const s = readSettings(text); assert.deepEqual(off(s), [false, false, false], String(text)); assert.equal(s.key, ""); }
  const key = "AIza-alter-Schluessel_1234567890", old = readSettings(JSON.stringify({key, type: "cafe"})); assert.equal(old.key, key); assert.equal(old.type, "cafe"); assert.deepEqual(off(old), [false, false, false]);
});

test("Ohne Schalter geht keine Anfrage hinaus, Google ohne Schlüssel sucht auch mit OpenStreetMap nicht", async () => {
  const app = load({osm: false, address: false, google: false, key: ""});
  assert.equal(app.source(), ""); await assert.rejects(app.search(BERLIN), app.SearchError); await assert.rejects(app.findAddress("Alexanderplatz 1"), app.SearchError); assert.equal(app.asked.length, 0);
  Object.assign(app.settings, {google: true, osm: true}); assert.equal(app.source(), ""); app.settings.key = "x".repeat(30); assert.equal(app.source(), "google");
  app.settings.google = false; assert.equal(app.source(), "osm");
});

test("OpenStreetMap: genau eine Anfrage je Standort, auch bei zwei gleichzeitigen Suchen", async () => {
  const app = load({osm: true}, () => ({elements: [place(1, "cafe")]})), [a, b] = await Promise.all([app.search(BERLIN), app.search(BERLIN)]);
  assert.equal(a, b); assert.equal(await app.search(BERLIN), a); assert.equal(app.asked.length, 1); assert.deepEqual([a.places.length, a.full], [1, []]);
  const [{url, options}] = app.asked, query = options.body.get("data");
  assert.equal(url, "https://overpass.private.coffee/api/interpreter"); assert.equal(options.method, "POST"); assert.equal(options.referrerPolicy, "no-referrer"); assert.equal(options.credentials, "omit");
  assert.match(query, /\(around:2647,52\.52,13\.41\)\[amenity~"\^\(restaurant\|cafe\|fast_food\|food_court\)\$"\]/); assert.doesNotMatch(query, /13\.405/); assert.deepEqual([...options.body.keys()], ["data"]);
});

test("Nach einem Fehlschlag fragt der nächste Versuch neu", async () => {
  let fail = true; const app = load({osm: true}, () => { if (fail) throw new Error("kein Netz"); return {elements: []}; });
  await assert.rejects(app.search(BERLIN), app.SearchError); fail = false; assert.deepEqual(await app.search(BERLIN), {places: [], full: []}); assert.equal(app.asked.length, 2);
});

test("Ein abgebrochener Overpass-Server gilt als Fehler", async () => {
  const app = load({osm: true}, () => ({elements: [], remark: "runtime error: Query timed out"})); await assert.rejects(app.search(BERLIN), app.SearchError);
});

test("Google: je Typ die beliebten, dann die fehlenden nächsten, full nennt die gekürzten Typen", async () => {
  const g = id => ({id, displayName: {text: id}, location: {latitude: 52.52, longitude: 13.41}});
  const app = load({google: true, key: "k".repeat(30)}, (url, {body}) => {
    const q = JSON.parse(body), type = q.includedTypes ? "r" : q.includedPrimaryTypes[0] === "cafe" ? "c" : "s";
    return {places: q.rankPreference === "POPULARITY" ? [g(`${type}2`), g(`${type}1`)] : type === "c" ? Array.from({length: 20}, (_, i) => g(`c${i + 1}`)) : [g(`${type}1`), g(`${type}3`)]};
  });
  const result = await app.search(BERLIN); assert.equal(app.asked.length, 6); assert.deepEqual(result.full, ["cafe"]);
  assert.deepEqual(result.places.filter(p => p.type === "restaurant").map(p => p.id), ["r2", "r1", "r3"]); assert.equal(result.places.filter(p => p.type === "cafe").length, 20);
  for (const {options} of app.asked) { assert.equal(options.headers["X-Goog-Api-Key"], "k".repeat(30)); assert.equal(JSON.parse(options.body).maxResultCount, 20); }
});

test("Adresse: nur Nominatim bekommt die Herkunft der Website", async () => {
  const app = load({address: true}, () => [{lat: "52.5219", lon: "13.4132"}]); assert.deepEqual(await app.findAddress("Alexanderplatz 1, Berlin"), {lat: 52.5219, lng: 13.4132});
  const [{url, options}] = app.asked; assert.equal(new URL(url).host, "nominatim.openstreetmap.org"); assert.equal(new URL(url).searchParams.get("q"), "Alexanderplatz 1, Berlin"); assert.equal(options.referrerPolicy, "origin");
});

test("Die Hosts in net, Sicherheitsrichtlinie und suche.js stimmen überein", () => {
  const net = JSON.parse(read("index.html").match(/id: "umdieecke".*?net: (\[[^\]]*\])/)[1]).sort();
  const rule = read("umdieecke/index.html").match(/Content-Security-Policy" content="([^"]+)"/)[1], csp = [...rule.matchAll(/https:\/\/([^\s;]+)/g)].map(m => m[1]).sort();
  /* Bilder von Google nennt nicht suche.js, sondern photoLink in orte.js. Er prüft jede Adresse, bevor sie in die Seite kommt. */
  const used = [...read("umdieecke/suche.js").matchAll(/https:\/\/([a-z\d.-]+)/g)].map(m => m[1]).concat(read("umdieecke/orte.js").match(/u\.host === "([^"]+)"/)[1]);
  assert.deepEqual(csp, net); assert.deepEqual([...new Set(used)].sort(), net);
});

test("Die Fassung ist in angaben.js und im Launcher dieselbe", () => {
  assert.equal(versionOf("umdieecke"), +read("index.html").match(/id: "umdieecke".*version: (\d+)\}/)[1]);
});
