/* Minispiele und Serie von Blitzbirne ohne Browser prüfen: node --test tests/blitzbirne.test.js
   Jede Aufgabe wird aus einer Startzahl gewürfelt. Hier wird an vielen Startzahlen geprüft, dass sie lösbar ist und genau eine Antwort stimmt. */
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), {root, read, packOf, LANGS} = require("./laden.js"), {mazeWay, pay, frogWay, slingAim, CARS, BREWS} = require("./blitzbirne.loesen.js");
const PARTS = ["gemeinsam/zeichnen.js", "blitzbirne/tiles/liste.js", "blitzbirne/bilder.js", "blitzbirne/serie.js", "blitzbirne/buehne.js", ...fs.readdirSync(path.join(root, "blitzbirne/spiele")).map(f => `blitzbirne/spiele/${f}`)];
const partyOf = lang => { const {T} = packOf(["gemeinsam/sprache/*.js", "blitzbirne/sprache/*.js"], lang); return {T, ...new Function("T", `${PARTS.map(read).join("\n")}; return {GAMES, KINDS, FOOD, STUFF, LEGS, TILES, headArt, beastArt, tileArt, seriesOf, planOf, diceOf, guesses}`)(T)}; };
const party = Object.fromEntries(LANGS.map(l => [l, partyOf(l)])), P = party.de, KEYS = Object.keys(P.GAMES);
/* Viele ausgewürfelte Aufgaben eines Minispiels */
const plans = (key, n = 400, from = P) => Array.from({length: n}, (_, i) => from.planOf(key, i * 7717 + 3, i % 15, i % 3)), once = (list, v) => list.filter(x => x === v).length === 1, distinct = list => new Set(list.map(x => JSON.stringify(x))).size === list.length;
const chosen = (offers, right, n) => { assert.equal(offers.length, n); assert.ok(distinct(offers), `doppelt: ${offers}`); assert.ok(once(offers, right), `${right} fehlt in ${offers}`); };

test("Serie: Jeder Durchgang hat verschiedene Minispiele, nie zwei derselben Art hintereinander, und alle kommen vor", () => {
  assert.equal(KEYS.length, 38); const seen = new Set();
  for (let seed = 0; seed < 500; seed++) for (const n of [5, 7, 10, 15]) {
    const list = P.seriesOf(seed * 104729, n); assert.equal(list.length, n); assert.ok(distinct(list)); assert.deepEqual(list, party.ru.seriesOf(seed * 104729, n), "gleiche Serie in jeder Sprache");
    for (let i = 1; i < n; i++) assert.notEqual(P.GAMES[list[i]].kind, P.GAMES[list[i - 1]].kind, `${seed}: ${list}`); list.forEach(k => seen.add(k)); assert.deepEqual(list.slice(0, 5), P.seriesOf(seed * 104729, 5));
  }
  assert.equal(seen.size, 38); assert.equal(new Set(P.seriesOf(5, Infinity)).size, 38, "Ausdauer: alle, ohne Ende gefragt");
});

test("Aufgaben: Für alle dieselbe, nach einem Fehler eine andere, an jeder Stelle eine eigene", () => {
  for (const key of KEYS) { let same = 0; for (let s = 1; s <= 40; s++) { const a = P.planOf(key, s, 2, 0); assert.deepEqual(P.planOf(key, s, 2, 0), a); for (const b of [P.planOf(key, s, 2, 1), P.planOf(key, s, 3, 0)]) same += JSON.stringify(a) === JSON.stringify(b); } assert.ok(same < (key === "tickle" ? 40 : 16), `${key}: ${same} von 80 gleich`); }
});

test("Texte: Jedes Minispiel hat einen Namen und eine kurze Aufgabe, und nur diese stehen im Paket", () => {
  for (const {T, GAMES} of Object.values(party)) { assert.deepEqual(Object.keys(T.games).sort(), Object.keys(GAMES).sort()); for (const [key, [name, task]] of Object.entries(T.games)) { assert.ok(name.replace("|", "").length <= 18 && task.length <= 60, key); assert.ok(name.split(/[\s|]/).every(w => w.length <= 11), `${key}: langes Wort ohne |`); assert.match(GAMES[key].icon(), /<svg/); } }
});

test("Bilder: Jeder Name, den der Code nennt oder zusammensetzt, steht in tiles/liste.js", () => {
  const {GAMES, KINDS, LEGS, FOOD, STUFF, TILES, headArt, beastArt, tileArt} = P, known = new Set(Object.values(TILES).flatMap(s => s.rows.flatMap(r => Object.keys(r)))); known.add("leg-farbe");
  const art = [...Object.values(GAMES).map(g => g.icon()), ...KINDS.flatMap(k => [{}, {shut: true, open: true}].map(look => headArt(k, look))), ...Object.keys(LEGS).map(beastArt), ...[...FOOD, ...STUFF].map(tileArt)].join(""), code = PARTS.filter(f => /spiele|bilder/.test(f)).concat("blitzbirne/figuren.js", "blitzbirne/streiche.js", "blitzbirne/anleitung.js").map(read).join("");
  for (const [, key] of [...art.matchAll(/#tile-([\w-]+)/g), ...code.matchAll(/\btile(?:Art)?\("([\w-]+)"/g)]) assert.ok(known.has(key), key);
});

test("Zählen: Schafe, Beine und Münzen gehen auf", () => {
  for (const {flock, right, offers} of plans("sheep")) { assert.equal(flock.filter(k => k === "sheep").length, right); chosen(offers, right, 4); assert.ok(right >= 5 && right <= 8 && flock.length <= 11 && Math.min(...offers) > 0); }
  for (const {crew, right, offers} of plans("legs")) { assert.equal(crew.reduce((n, k) => n + P.LEGS[k], 0), right); chosen(offers, right, 4); assert.ok(crew.length > 2 && crew.length < 5 && distinct(crew) && Math.min(...offers) > 0); }
  for (const {stops, right, offers} of plans("bus")) { let n = 0; for (const {on, off} of stops) { assert.ok(off <= n && on + off > 0); n += on - off; assert.ok(n > 0 && n < 9); } assert.equal(n, right); assert.equal(stops.length, 3); chosen(offers, right, 4); assert.ok(Math.min(...offers) > 0); }
  for (const {purse, price, ware} of plans("coins")) { assert.ok(pay(purse, price), `${price} aus ${purse}`); assert.ok(price > 2 && P.FOOD.includes(ware)); }
});

test("Suchen: Es gibt immer genau eine richtige Antwort", () => {
  for (const {socks, pair} of plans("socks")) { assert.equal(socks.length, 9); const same = socks.flatMap((a, i) => socks.map((b, j) => i < j && a.join() === b.join() ? [i, j] : null).filter(Boolean)); assert.deepEqual(same, [[...pair].sort((a, b) => a - b)]); }
  for (const {who, crowd} of plans("wanted")) { const face = ({eyes, top, jaw}) => `${eyes} ${top} ${jaw}`; assert.equal(crowd.length, 6); assert.ok(once(crowd.map(face), face(crowd[who])) && distinct(crowd.map(face)) && distinct(crowd.map(c => c.skin))); }
  for (const {odd} of plans("odd")) assert.ok(odd >= 0 && odd < 20); for (const {offers, who} of plans("shadow")) assert.ok(distinct(offers) && offers.length === 6 && offers[who]);
  for (const {kind, hole, offers} of plans("puzzle")) { assert.ok(P.KINDS.includes(kind)); chosen(offers, hole, 4); }
  for (const {cats, clutter} of plans("cats")) { const all = [...cats, ...clutter]; assert.equal(cats.length, 3); all.forEach(([x, y], i) => { assert.ok(x > 10 && x < 90 && y > 10 && y < 101); for (const [a, b] of all.slice(i + 1)) assert.ok(Math.hypot(a - x, b - y) > 20, "zu dicht"); }); }
});

test("Merken: Hütchen, Vorhang und Chor", () => {
  for (const {start, swaps, right} of plans("cups")) { let at = start; for (const [a, b] of swaps) { assert.notEqual(a, b); at = at === a ? b : at === b ? a : at; } assert.equal(at, right); }
  for (const {before, after, lost, offers} of plans("gone")) { assert.deepEqual([...before].sort(), [...after, lost].sort()); assert.ok(distinct(before)); chosen(offers, lost, 3); for (const k of offers) assert.ok(!after.includes(k)); }
  for (const {things, asked} of plans("where")) assert.ok(things.length === 6 && distinct(things) && asked.length === 2 && distinct(asked) && asked.every(i => things[i]));
  for (const {song} of plans("choir")) assert.ok(song.length === 4 && song.every(n => n >= 0 && n < 4) && new Set(song).size > 1);
});

test("Treffen: Der richtige Moment kommt bald und dauert lange genug", () => {
  for (const {who, steps} of plans("photo")) { assert.ok(distinct(who)); let t = 0, first = 0, gap = 0; for (const s of steps) { const all = s.looks.every(l => !Object.keys(l).length); assert.equal(all, !!s.good); if (s.good) { first ||= t; gap = 0; assert.ok(s.ms >= 900); } else assert.ok((gap += s.ms) < 5200, "zu lange gewartet"); t += s.ms; } assert.ok(first > 800 && first < 4300); }
  const waits = plans("frog", 250).map(({lanes}) => { const cars = lanes.map(l => { const w = CARS[l.kind]; assert.ok(l.gap > w + 40); return Array.from({length: Math.ceil((100 + w * 2) / l.gap) + 1}, (_, k) => l.from + k * l.gap); }), way = frogWay(lanes, cars); assert.ok(way, "kein Weg über die Straße"); assert.equal(way.length, 6); return way.reduce((a, b) => a + b) / 20; }).sort((a, b) => a - b);
  assert.ok(waits.at(-1) < 9 && waits[125] < 3.5, `Wartezeit bis ${waits.at(-1)} s, Mitte ${waits[125]} s`);
  for (const {drops, need} of plans("toast")) { assert.ok(drops.slice(0, 14).filter(d => d.kind === "toast").length > need + 1, "zu wenige Toasts am Anfang"); drops.forEach((d, i) => { assert.ok(d.x >= 12 && d.x <= 88); if (i) assert.ok(Math.abs(d.x - drops[i - 1].x) >= 16 && Math.abs(d.x - drops[i - 1].x) <= 38); }); }
  for (const {gaps} of plans("bridge")) for (const {far, wide} of gaps) assert.ok(gaps.length === 2 && far > 19 && wide > 14 && 26 + far + wide < 92, "der Pfeiler steht im Bild"); for (const {swings} of plans("pancakes")) assert.ok(swings.length === 5 && swings.every(s => s.speed > 1 && s.speed < 2));
  for (const {goal, leak} of plans("pump")) assert.ok(goal > 26 && goal < 33 && leak < 5); for (const {flies, beetles} of plans("flies")) assert.ok(flies > 5 && flies < 9 && beetles === 2);
});

test("Denken: Alles lässt sich aus dem Bild erschließen", () => {
  for (const {rounds, order} of plans("ink")) { assert.equal(rounds.length, 5); assert.ok(distinct(order) && order.length === 4); rounds.forEach((r, i) => assert.ok(r.word !== r.tint && order.includes(r.tint) && r.tint !== rounds[i - 1]?.tint)); }
  for (const {ask, pairs, sinks, right, offers} of plans("scales")) { const over = pairs.map(([a, b], i) => sinks[i] < 0 ? [a, b] : [b, a]), all = new Set(offers); chosen(offers, right, 3); const hits = [...all].filter(k => { const good = new Set([k]); for (let n = 0; n < 2; n++) for (const [heavy, light] of over) if (ask === "heavy" ? good.has(heavy) : good.has(light)) good.add(ask === "heavy" ? light : heavy); return good.size === 3; }); assert.deepEqual(hits, [right]); }
  for (const {wishes, shelf} of plans("potion")) { assert.ok(wishes.length === 2 && distinct(wishes)); for (const w of wishes) assert.ok(BREWS[w].every(c => shelf.includes(c))); } assert.ok(distinct(Object.values(BREWS).map(b => [...b].sort())));
  for (const {labels} of plans("balloons")) { assert.ok(distinct(labels.map(l => l.value))); for (const {value, text} of labels) { const m = text.match(/^(\d+)(?:([+−])(\d+))?$/); assert.equal(m[2] ? +m[1] + (m[2] === "+" ? +m[3] : -m[3]) : +m[1], value, text); assert.ok(value > 0); } assert.equal(labels.filter(l => /[+−]/.test(l.text)).length, 2); }
  for (const {hour, quarter, right, offers} of plans("clock")) { chosen(offers, right, 4); assert.equal(right, `${hour}:${quarter}`); for (const o of offers) assert.match(o, /^([1-9]|1[0-2]):[0-3]$/); }
  for (const {left, start} of plans("butterfly")) assert.equal(left.filter((m, i) => m !== start[i]).length, 4); for (const {list} of plans("arrows")) { assert.equal(list.length, 7); assert.ok(!list[0].dizzy && list.some(a => a.dizzy)); list.forEach((a, i) => assert.notEqual(a.way, list[i - 1]?.way)); }
  for (const {row, right, offers} of plans("train")) { chosen(offers, right, 3); const all = [...row, right], period = [1, 2, 3, 4].find(p => all.every((k, i) => i < p || k === all[i - p])); assert.ok(period > 2, "Muster zu erkennen"); const shown = [1, 2, 3, 4].filter(p => row.every((k, i) => i < p || k === row[i - p])); assert.equal(new Set(shown.map(p => row[7 - p])).size, 1, `${row}: mehrdeutig`); }
  for (const l of LANGS) for (const {thing, word, pile} of plans("letters", 200, party[l])) { assert.equal(party[l].T.spell[thing], word); assert.ok(word.length > 2 && word.length < 8 && word === word.toUpperCase()); assert.deepEqual([...pile].sort(), [...word].sort()); assert.notEqual(pile.join(""), word); }
});

test("Buchstabensuppe: Zu jedem Bild gibt es in jeder Sprache ein Wort", () => {
  for (const {T, KINDS, LEGS, FOOD, STUFF} of Object.values(party)) for (const [key, word] of Object.entries(T.spell)) { assert.ok([...KINDS, ...Object.keys(LEGS), ...FOOD, ...STUFF].includes(key), key); assert.match(word, /^[A-ZÄÖÜА-ЯЁ]{3,7}$/, key); }
});

test("Anfassen: Labyrinth, Rohre, Kabel und Burger führen zum Ziel", () => {
  for (const p of plans("maze")) { const way = mazeWay(p); assert.equal(way[0], p.start); assert.equal(way.at(-1), p.goal); assert.ok(way.length > 9 && way.length <= 42, `${way.length} Schritte`); }
  const PIECES = {line: 5, bend: 3, cross: 7}, spin = (m, n) => (m << n | m >> 4 - n) & 15, WAYS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  const flows = mask => { if (!(mask[0] & 1)) return false; const wet = new Set([0]); for (const c of wet) WAYS.forEach(([dx, dy], d) => { const x = c % 3 + dx, y = Math.floor(c / 3) + dy, n = y * 3 + x; if (mask[c] >> d & 1 && x >= 0 && y >= 0 && x < 3 && y < 3 && mask[n] >> (d + 2) % 4 & 1) wet.add(n); }); return wet.has(8) && !!(mask[8] & 4); };
  for (const {base, turns, need} of plans("pipes")) { assert.ok(!flows(base.map((k, c) => spin(PIECES[k], turns[c]))), "schon fertig"); need.forEach((m, c) => { if (m) assert.ok([0, 1, 2, 3].some(n => spin(PIECES[base[c]], n) === m), "passt nicht"); }); assert.ok(flows(need)); }
  for (const {rows, ends, devices, lamp, right} of plans("cables")) { assert.equal(devices[lamp], "bulb"); assert.ok(distinct(devices)); assert.equal(ends[lamp], right); assert.deepEqual(rows.at(-1), ends); assert.deepEqual(rows[0], [0, 1, 2, 3]); for (const r of rows) assert.deepEqual([...r].sort(), [0, 1, 2, 3]); }
  for (const {layers, shelf} of plans("burger")) { assert.equal(layers.length, 5); assert.ok(distinct(shelf) && layers.every((k, i) => shelf.includes(k) && k !== layers[i - 1])); }
  for (const {list} of plans("hungry")) { assert.equal(list.length, 7); assert.ok(distinct(list.map(x => x.kind))); for (const {kind, food} of list) assert.equal(food, P.FOOD.includes(kind)); }
  for (const {spots} of plans("sling", 40)) { assert.equal(spots.length, 2); for (const s of spots) { assert.ok(s[0] < 88 && s[1] > 14 && s[1] < 80); assert.ok(slingAim(s).far < 2, `Hase bei ${s} ist nicht zu treffen`); } }
  for (const {guest} of plans("window")) assert.ok(P.KINDS.includes(guest));
});
