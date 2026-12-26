/* Mein Garten ohne Browser prüfen: node --test tests/meingarten.test.js */
const test = require("node:test"), assert = require("node:assert/strict"), {read} = require("./laden.js");
/* stored: was im Speicher liegt. full: Speichern geht nicht mehr. Gezeichnet wird hier nichts. */
function open(stored, coins = 100, full = false) {
  const bag = {coins}, saved = {"wortregen-garten": stored};
  const code = `${read("wortgarten/meingarten.js")}; return {myGarden, DECOR, buyDecor, putDecor, stowDecor}`;
  const api = new Function("localStorage", "parse", "whole", "bag", "storeBag", "$", code)(
    {getItem: k => saved[k] ?? null, setItem: (k, v) => { if (full) throw new Error("voll"); saved[k] = v; }},
    text => { try { return JSON.parse(text) || {}; } catch (e) { return {}; } },
    n => Number.isInteger(n) && n >= 0 && n < 1e6 ? n : 0, bag, () => {}, () => ({}));
  return {...api, bag, saved: () => JSON.parse(saved["wortregen-garten"])};
}

test("Kaufen kostet Münzen, Setzen, Versetzen und Wegräumen verlieren nichts", () => {
  const g = open(null, 55); assert.equal(Object.keys(g.DECOR).length, 12);
  for (const {price} of Object.values(g.DECOR)) assert.equal(price % 10, 0);
  assert.ok(g.buyDecor("bench")); assert.ok(g.buyDecor("flowers"));
  assert.ok(!g.buyDecor("bush"), "zu teuer"); assert.equal(g.bag.coins, 5);
  g.putDecor({kind: "bench"}, 0); g.putDecor({kind: "bench"}, 1);
  assert.deepEqual([g.myGarden.beds[0], g.myGarden.beds[1], g.myGarden.shed.bench], ["bench", "", 0]);
  g.putDecor({kind: "flowers"}, 0); assert.deepEqual([g.myGarden.beds[0], g.myGarden.shed.bench], ["flowers", 1]);
  g.putDecor({kind: "bench"}, 5); g.putDecor({bed: 0}, 5); assert.deepEqual([g.myGarden.beds[0], g.myGarden.beds[5]], ["bench", "flowers"]);
  g.stowDecor(0); g.stowDecor(0); assert.deepEqual([g.saved().beds[0], g.saved().shed.bench], ["", 1]);
  const again = open(JSON.stringify(g.saved())); assert.deepEqual(again.myGarden, g.myGarden);
});

test("Kaputte Daten geben einen leeren Garten, ohne Speicherplatz wird nicht bezahlt", () => {
  const broken = [null, "x{", "null", "7", '{"beds":"bench","shed":{"bench":-3}}',
    '{"beds":["__proto__","toString",4],"shed":{"tree":"2","gold":9}}'];
  for (const bad of broken) {
    const {myGarden, DECOR} = open(bad); assert.deepEqual(myGarden.beds, Array(12).fill(""));
    assert.deepEqual(Object.keys(myGarden.shed), Object.keys(DECOR));
    assert.ok(Object.values(myGarden.shed).every(n => n === 0));
  }
  const g = open(null, 100, true); assert.ok(!g.buyDecor("tree")); assert.deepEqual([g.bag.coins, g.myGarden.shed.tree], [100, 0]);
});
