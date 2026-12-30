/* Den Berater von Würfeln ohne Browser prüfen: node --test tests/wuerfeln.berater.test.js */
const test = require("node:test"), assert = require("node:assert/strict"), {read} = require("./laden.js");
const load = (...files) => new Function(`${files.map(f => read(`wuerfeln/${f}.js`)).join(";\n")}; return {Rules, Advice}`)();
const {Rules, Advice} = load("regeln", "strategie", "berater");
let seed = 5;
const random = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const below = n => Math.floor(random() * n);
const empty = () => Array(13).fill(null);
/* Karte, auf der nur die genannten Felder frei sind */
const only = (...open) => empty().map((v, f) => open.includes(f) ? null : 0);
const throwDice = () => Array.from({length: 5}, () => 1 + below(6));
const near = (a, b, d, what) => assert.ok(Math.abs(a - b) <= d, `${what || ""} ${a} statt ${b}`);
const percent = (chances, field) => Math.round(1000 * (chances.find(c => c.field === field)?.chance || 0)) / 10;
/* Zufällige Karte mit mindestens einem freien Feld */
function card(filled = below(13)) {
  const c = empty(), order = [...c.keys()].sort(() => random() - .5);
  for (const f of order.slice(0, filled)) c[f] = f < 6 ? below(6) * (f + 1) : f >= 8 && f <= 11 ? [25, 30, 40, 50][f - 8] * below(2) : 5 + below(26);
  return c;
}

test("Tabelle gelesen, Startwert 245,87", async () => {
  assert.equal(await Advice.ready(), true);
  assert.equal(Advice.loaded, true);
  near(Advice.value(0, 0), 245.87, .05);
  near(Advice.goal(empty()), 245.87, .05);
  assert.deepEqual(Advice.size(), {holds: 462, subs: 4368, states: 357632});
});

test("Tabelle und Rechnung passen zusammen", async () => {
  await Advice.ready();
  for (let n = 0; n < 300; n++) {
    let hi = below(64), lo = below(128);
    if (n % 3 === 0) { const open = below(13), mask = 8191 & ~(1 << open); hi = mask & 63; lo = mask >> 6; }
    if (n % 3 === 1) hi = 63 & ~(1 << below(6));
    if ((lo << 6 | hi) === 8191) continue;
    const sums = Advice.reach(hi), high = sums.filter(u => u >= 57), list = n % 3 === 1 && high.length ? high : sums;
    const u = list[below(list.length)], mask = lo << 6 | hi;
    near(Advice.levels(null, mask, u).start, Advice.value(mask, u), .06, `mask ${mask} u ${u}`);
  }
});

test("Von Hand nachrechenbar", async () => {
  await Advice.ready();
  let a = Advice.advise(only(11), [5, 5, 5, 2, 1], 2);
  assert.deepEqual(a.hold, [0, 0, 0, 0, 3, 0]);
  near(a.chances.find(c => c.field === 11).chance, (11 / 36) ** 2, 1e-9);
  a = Advice.advise(only(10), [2, 3, 4, 5, 2], 1);
  assert.deepEqual(a.hold, [0, 1, 1, 1, 1, 0]);
  near(a.chances.find(c => c.field === 10).chance, 1 / 3, 1e-9);
  near(a.chances.find(c => c.field === null).chance, 2 / 3, 1e-9);
  assert.equal(a.chances.find(c => c.field === 10).points, 40);
  a = Advice.advise(only(12), [6, 6, 6, 6, 6], 2);
  assert.equal(a.stop, true);
  assert.deepEqual(a.chances, []);
});

test("Leere Karte", async () => {
  await Advice.ready();
  let a = Advice.advise(empty(), [5, 5, 5, 2, 1], 2);
  assert.deepEqual(a.hold, [0, 0, 0, 0, 3, 0]);
  assert.deepEqual([4, 8, 11, 6].map(f => percent(a.chances, f)), [77.2, 9.6, 9.3, 3.9]);
  near(a.chances.find(c => c.field === 4).points, 17.7, .06);
  a = Advice.advise(empty(), [1, 2, 3, 4, 6], 2);
  assert.deepEqual(a.hold, [1, 1, 1, 1, 0, 0]);
  assert.deepEqual([9, 10].map(f => percent(a.chances, f)), [69.4, 30.6]);
  assert.deepEqual(Advice.advise(empty(), [3, 3, 3, 4, 4], 2).hold, [0, 0, 3, 0, 0, 0]);
});

test("Bonus entscheidet das Feld", async () => {
  await Advice.ready();
  const c = [3, 6, 9, 12, 15, null, 0, 0, 0, 0, 0, 0, null];
  assert.equal(63 - Rules.sums(c).upper, 18);
  assert.equal(Advice.fields(c, [6, 6, 6, 1, 1])[0].field, 5);
});

test("Chancen, Felder und Würfelwahl", async () => {
  await Advice.ready();
  const spots = ["table", "kept", "cup"];
  for (let n = 0; n < 200; n++) {
    const c = card(), dice = throwDice(), left = 1 + below(2), a = Advice.advise(c, dice, left);
    if (a.stop) assert.equal(a.chances.length, 0);
    else near(a.chances.reduce((s, x) => s + x.chance, 0), 1, 1e-6);
    const list = Advice.fields(c, dice);
    assert.deepEqual(list.map(x => x.field).sort((x, y) => x - y), [...c.keys()].filter(f => c[f] === null));
    assert.equal(list[0].loss, 0);
    const place = dice.map(() => spots[below(3)]), picked = Advice.pick(a.hold, dice, place);
    assert.deepEqual([1, 2, 3, 4, 5, 6].map(v => dice.filter((d, i) => picked[i] && d === v).length), a.hold);
    for (const [i, d] of dice.entries()) if (place[i] === "kept" && !picked[i])
      assert.ok(!dice.some((e, k) => e === d && picked[k] && place[k] !== "kept"), "behaltene zuerst");
  }
});

test("Ein Rat dauert unter 20 ms", async () => {
  await Advice.ready();
  const began = performance.now();
  for (let i = 0; i < 100; i++) Advice.advise(card(i % 5), throwDice(), 2);
  assert.ok((performance.now() - began) / 100 < 20);
});

test("Kaputter Text wirft nicht", async () => {
  const x = load("regeln", "berater");
  for (const bad of ["", "%%%", "AAAA", null]) assert.equal(await x.Advice.unpack(bad), false);
  assert.equal(await x.Advice.ready(), false);
  assert.equal(x.Advice.loaded, false);
});
