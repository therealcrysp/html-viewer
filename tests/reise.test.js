/* Prüft die Kapitel ohne Ende: Gegenden im Wortgarten, Sektoren in der Sternreise. Beide setzt das Spiel ab dem elften aus den Bausätzen der ersten zehn zusammen. */
const test = require("node:test"), assert = require("node:assert/strict"), {read, packOf, LANGS} = require("./laden.js"), FAR = 300; // FAR: so viele Kapitel werden angesehen
/* Lädt die Bausätze eines Spiels ohne Seite */
const worldOf = (game, files, names, lang) => new Function("T", "document", "$", "make", "twinkle", `"use strict"; ${["gemeinsam/baukasten.js", "gemeinsam/reise.js", ...files.map(f => `${game}/${f}`)].map(read).join(";\n")}; return {T, kitOf, legOf, spotIn, titled, LEG, KITS, ${names}}`)(packOf(["gemeinsam/sprache/*.js", `${game}/sprache/*.js`], lang).T, {head: {append() {}}, documentElement: {dataset: {}}}, () => null, () => ({append() {}}), () => "M0 0z");
const garden = lang => worldOf("wortgarten", ["gaerten.js"], "LANDS, MOTIFS, TURNS, DRAWN, landAt, landName, alike", lang), space = lang => worldOf("sternreise", ["regeln.js", "bauplaene.js", "level.js", "sektoren.js"], "SECTORS, SOILS, SURFACES, DYES, sectorAt, sectorName, nameOf, dyeOf, apart, thingsOf, diceOf", lang);
const all = n => Array.from({length: n}, (_, i) => i), once = (list, what) => assert.equal(new Set(list).size, list.length, `${what}: ${list.find((x, i) => list.indexOf(x) < i)} kommt zweimal vor`);

test("Jeder Bausatz kommt in jeder Runde einmal, derselbe frühestens nach vier Kapiteln", () => {
  const {kitOf, legOf, spotIn, KITS} = garden("de"), kits = all(FAR).map(kitOf); assert.deepEqual(kits.slice(0, KITS), all(KITS)); assert.deepEqual([1, 10, 11, 345].map(legOf), [0, 0, 1, 34]); assert.deepEqual([1, 10, 11, 345].map(spotIn), [0, 9, 0, 4]);
  for (let i = 0; i < FAR; i += KITS) assert.deepEqual(kits.slice(i, i + KITS).sort((a, b) => a - b), all(KITS)); kits.forEach((k, i) => assert.ok(!kits.slice(Math.max(0, i - 3), i).includes(k), `Kapitel ${i + 1}`));
  assert.notDeepEqual(kits.slice(10, 20), kits.slice(20, 30)); assert.deepEqual(all(50).reverse().map(garden("de").kitOf).reverse(), kits.slice(0, 50), "Die Reihenfolge der Fragen spielt keine Rolle");
});

test("Die Wortteile passen in beiden Sprachen zueinander", () => {
  const [de, ru] = LANGS.map(l => garden(l).T), [a, b] = LANGS.map(l => space(l).T), sizes = lists => lists.map(l => l.length);
  assert.deepEqual(Object.keys(de.landParts), Object.keys(de.lands)); assert.deepEqual(Object.keys(a.sectorTails), Object.keys(a.sectors)); assert.equal(space("de").DYES.length, a.sectorHeads.length, "Zu jedem Anfang gehört eine Farbe");
  for (const key of Object.keys(de.landParts)) { assert.deepEqual(sizes(de.landParts[key]), sizes(ru.landParts[key]), key); for (const t of [de, ru]) for (const list of t.landParts[key]) once(list, key); }
  assert.deepEqual(sizes([a.sectorHeads, a.planetHeads, a.planetTails, ...Object.values(a.sectorTails)]), sizes([b.sectorHeads, b.planetHeads, b.planetTails, ...Object.values(b.sectorTails)])); for (const t of [a, b]) for (const list of [t.sectorHeads, t.planetHeads, t.planetTails, ...Object.values(t.sectorTails)]) once(list, "Wortteile");
});

test("Kein Kapitel heißt wie ein anderes", () => {
  for (const [load, name, made] of [[garden, "landName", "lands"], [space, "sectorName", "sectors"]]) {
    const [de, ru] = LANGS.map(load);
    for (const w of [de, ru]) { const names = all(FAR).map(i => w[name](i * 10 + 1)); once(names, name); assert.deepEqual(names.slice(0, 10), Object.values(w.T[made])); assert.ok(names.every(n => n.length < 26 && !/undefined/.test(n)), names.find(n => n.length > 25)); assert.equal(w[name](200), names[19]); w.titled.forEach(({head}, i) => assert.ok(!w.titled.slice(Math.max(0, i - 7), i).some(t => t.head === head), `${head} kommt zu schnell wieder`)); }
    if (made === "sectors") assert.deepEqual(...[de, ru].map(({T, titled}) => titled.map(t => T.sectorHeads.indexOf(t.head))), "Auf Russisch heißen sie genauso, denn der Name bestimmt die Farbe");
  }
});

test("Jede Gegend hat zehn verschiedene Gärten, ähnliche nie nebeneinander und das Wahrzeichen am Schluss", () => {
  const {LANDS, MOTIFS, TURNS, DRAWN, landAt, alike, kitOf, T} = garden("de"), seen = new Set();
  for (const i of all(FAR)) {
    const l = landAt(i), kit = LANDS[kitOf(i)]; assert.equal(l.spots.length, 10); assert.equal(l.spots[9], kit.spots[9]); assert.equal(landAt(i), l);
    for (const s of l.spots) for (const m of [s, ...Object.values(TURNS[s] || {})]) { assert.ok(MOTIFS[DRAWN[m] || m], m); assert.ok(T.gardens[m], m); }
    if (i < 10) { assert.ok(l.near.every(k => k !== l.key && LANDS.some(x => x.key === k))); assert.ok(l.more.every(m => !l.spots.includes(m)), l.key); continue; }
    once(l.spots, `Gegend ${i + 1}`); l.spots.forEach((s, k) => assert.ok(!k || !alike(s, l.spots[k - 1]), `Gegend ${i + 1}: ${l.spots[k - 1]} und ${s} nebeneinander`)); assert.ok(l.spots.filter(s => kit.spots.includes(s)).length > 5);
    for (const [list, key] of [[l.fences, "fences"], [l.gates, "gates"], [l.trees, "trees"]]) assert.ok(list.length > (key === "trees" ? 0 : 1) && list.every(x => LANDS.some(k => k[key].includes(x))), key); assert.ok(l.fields.every(([k, n]) => LANDS.some(x => x.key === k) && n >= 0 && n < 3)); seen.add(JSON.stringify([l.kit, l.spots, l.fences, l.gates, l.fields]));
  }
  assert.equal(seen.size, FAR - 10, "Keine zwei Gegenden sind gleich");
});

test("Jeder Sektor hat eigene Planeten und eine Farbe, die sich von der vorigen abhebt", () => {
  for (const lang of LANGS) {
    const {SECTORS, SOILS, SURFACES, sectorAt, nameOf, dyeOf, apart, thingsOf, titled, kitOf, diceOf, T} = space(lang), names = all(1000).map(s => nameOf(s + 1)); once(names, "Planeten"); assert.deepEqual(names.slice(0, 100), Object.values(T.planets).flat()); assert.ok(names.every(n => n.length < 15)); assert.equal(space(lang).nameOf(777), names[776], "Die Reihenfolge der Fragen spielt keine Rolle");
    for (const i of all(100).slice(10)) {
      const s = sectorAt(i), worlds = s.own.map(w => w.split(" ")); assert.equal(worlds.length, 10); assert.ok([...s.deep, s.mist, s.glow].every(c => /^#[0-9a-f]{6}$/.test(c)), s.key);
      worlds.forEach(([kind, soil], k) => { assert.ok(SURFACES[kind] && SOILS[soil], `${kind} ${soil}`); assert.ok(!k || kind !== worlds[k - 1][0] && soil !== worlds[k - 1][1], `${s.key}: Zwei gleiche Planeten nebeneinander`); }); if (i > 10) assert.ok(apart(dyeOf(titled[i - 10].head)[0], dyeOf(titled[i - 11].head)[0]) > 48, s.key);
      const things = thingsOf(s); assert.equal(things.length, 4); for (const t of things) { const [w, tall, art] = t(diceOf(5, i, 58)); assert.ok(w > 0 && tall > 0 && !/NaN|undefined/.test(art)); } assert.equal(thingsOf(SECTORS[kitOf(i)])[3](diceOf(5, i, 58))[0], things[3](diceOf(5, i, 58))[0], "Das Wahrzeichen gehört zum Bausatz");
    }
  }
});
