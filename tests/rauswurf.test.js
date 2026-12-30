/* Regeln, Bots und Leitung von Rauswurf ohne Browser prüfen: node --test tests/rauswurf.test.js
   Uhr und Zufall stellt der Test selbst, damit ganze Spiele in einem Augenblick vorbei sind. */
const test = require("node:test"), assert = require("node:assert/strict"), {read} = require("./laden.js");
function load(seed = 1) {
  const clock = {at: 1e12}, FakeDate = {now: () => clock.at};
  const x = new Function("Date", "cleanName", "cleanPet", `${["regeln", "bots", "leitung"].map(f => read(`rauswurf/${f}.js`)).join(";\n")}; return {Rules, Bots, Lead}`)(
    FakeDate, n => String(n ?? "").slice(0, 12), p => typeof p === "string" && p ? p : "krone");
  let s = seed;
  x.Rules.random = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  return {...x, clock};
}
const people = n => [...Array(n).keys()].map(id => ({id, name: `Person ${id}`, pet: "krone", tint: id}));
const copy = v => JSON.parse(JSON.stringify(v));
const act = (x, t, id, m) => x.Lead.perform(t, id, {n: t.g.n, ...m});
/* Ändert nichts und ergibt false */
const refused = (state, call) => { const before = copy(state); assert.equal(call(), false); assert.deepEqual(state, before); };

/* Gestellte Lage: Spieler 0 (Viertel 0) ist dran und hat die Zahl die gewürfelt */
function scene(x, ats, die = 1) {
  const g = x.Rules.create(people(ats.length));
  g.cast.sort((a, b) => a.spot - b.spot);
  ats.forEach((at, i) => g.cast[i].at = [...at]);
  Object.assign(g, {phase: "rolled", die, left: 1, n: 1, toss: 1});
  return g;
}
const HOUSE = [-1, -1, -1, -1];
const face = (x, value) => x.Rules.random = () => (value - 0.5) / 6;

test("Herausziehen nur mit 6, dann ist es Pflicht", () => {
  const x = load();
  assert.deepEqual(x.Rules.moves(scene(x, [HOUSE, HOUSE], 5)), []);
  assert.deepEqual(x.Rules.moves(scene(x, [HOUSE, HOUSE], 6)), [0, 1, 2, 3]);
  const g = scene(x, [[10, -1, -1, 20], HOUSE], 6);
  assert.deepEqual(x.Rules.moves(g), [1, 2]);
  assert.equal(x.Rules.single(g), true);
  refused(g, () => x.Rules.go(g, 0, 0));
  assert.equal(x.Rules.go(g, 0, 1), true);
  assert.deepEqual(g.last, {id: 0, k: 1, from: -1, to: 0, hit: null});
});

test("Das Startfeld wird geräumt, auch bei einer 6", () => {
  const x = load();
  assert.deepEqual(x.Rules.moves(scene(x, [[0, -1, 10, -1], HOUSE], 6)), [0]);
  assert.deepEqual(x.Rules.moves(scene(x, [[10, 0, -1, -1], HOUSE], 3)), [1]);
  assert.deepEqual(x.Rules.moves(scene(x, [[10, 0, 20, 30], HOUSE], 3)), [0, 1, 2, 3], "ohne Stein im Haus frei");
  assert.deepEqual(x.Rules.moves(scene(x, [[0, 3, 10, -1], HOUSE], 3)), [1, 2], "Startstein blockiert");
});

test("In Ruhe drei Würfe, mit Lücke im Ziel nur einer", () => {
  for (const [at, rolls] of [[HOUSE, 3], [[-1, -1, 43, 42], 3], [[-1, -1, -1, 42], 1], [[43, 41, -1, -1], 1], [[5, -1, -1, -1], 1]]) {
    const x = load(), g = scene(x, [HOUSE, HOUSE], 1);
    g.cast[0].at = [...at];
    Object.assign(g, {phase: "roll", turn: 1});
    face(x, 1);
    x.Rules.roll(g, 1);
    g.left = 1;
    x.Rules.next(g);
    assert.equal(x.Rules.active(g).id, 0);
    assert.equal(g.left, rolls, String(at));
  }
  const x = load(), g = scene(x, [HOUSE, HOUSE]);
  Object.assign(g, {phase: "roll", left: 3});
  face(x, 2);
  for (const left of [2, 1]) {
    x.Rules.roll(g, 0);
    assert.equal(x.Rules.next(g), true);
    assert.deepEqual([x.Rules.active(g).id, g.left], [0, left]);
  }
  x.Rules.roll(g, 0);
  x.Rules.next(g);
  assert.equal(x.Rules.active(g).id, 1);
});

test("Nach einer 6 noch ein Wurf, auch ohne möglichen Zug", () => {
  const x = load(), g = scene(x, [[43, 42, 41, 38], HOUSE], 6);
  assert.deepEqual(x.Rules.moves(g), []);
  assert.equal(x.Rules.next(g), true);
  assert.deepEqual([x.Rules.active(g).id, g.phase, g.left], [0, "roll", 1]);
  const h = scene(x, [[10, 20, 30, 35], HOUSE], 6);
  x.Rules.go(h, 0, 0);
  x.Rules.next(h);
  assert.deepEqual([x.Rules.active(h).id, h.phase, h.left], [0, "roll", 1]);
});

test("Rauswerfen über Feld 39/0, eigene Steine sperren, kein Schlagzwang", () => {
  const x = load();
  /* Spieler 1 steht auf Viertel 2: Position 22 ist Feld 2, Spieler 0 kommt von Feld 38 */
  const g = scene(x, [HOUSE, HOUSE, HOUSE, HOUSE], 4);
  g.cast[1].at = [28, -1, -1, -1]; /* Feld 38 */
  g.cast[0].at = [2, -1, -1, -1];  /* Feld 2 */
  g.turn = 1;
  assert.deepEqual(x.Rules.victim(g, 0), {id: g.cast[0].id, k: 0});
  assert.equal(x.Rules.go(g, g.cast[1].id, 0), true);
  assert.deepEqual(g.cast[0].at, HOUSE);
  assert.equal(x.Rules.valid(g), true);
  const own = scene(x, [[5, 8, 20, 30], [33, -1, -1, -1]], 3);
  assert.deepEqual(x.Rules.moves(own), [1, 2, 3]);
  assert.deepEqual(x.Rules.victim(own, 1), null);
  const free = scene(x, [[10, 20, 30, 35], [33, -1, -1, -1]], 3); /* Feld 13 */
  assert.ok(x.Rules.victim(free, 0));
  assert.equal(x.Rules.go(free, 0, 1), true);
});

test("Ziel nur mit passender Zahl und ohne Überspringen", () => {
  const x = load();
  assert.deepEqual(x.Rules.moves(scene(x, [[38, -1, -1, -1], HOUSE], 5)), [0]);
  assert.deepEqual(x.Rules.moves(scene(x, [[38, 43, 42, 41], HOUSE], 3)), []);
  assert.deepEqual(x.Rules.moves(scene(x, [[38, 41, 20, 21], HOUSE], 4)), [2, 3]);
  assert.deepEqual(x.Rules.moves(scene(x, [[39, 20, 31, 35], HOUSE], 5)), [1, 2, 3]);
  assert.deepEqual(x.Rules.moves(scene(x, [[40, 43, 20, 21], HOUSE], 2)), [0, 2, 3]);
});

test("Sieg sofort nach dem vierten Stein, auch mit einer 6", () => {
  for (const die of [2, 6]) {
    const x = load(), g = scene(x, [[43, 42, 41, 40 - die], HOUSE], die);
    assert.equal(x.Rules.go(g, 0, 3), true);
    assert.equal(x.Rules.valid(g), true);
    assert.equal(x.Rules.next(g), true);
    assert.equal(g.phase, "over");
    assert.equal(x.Rules.valid(g), true);
    for (const call of [() => x.Rules.roll(g, 0), () => x.Rules.go(g, 0, 0), () => x.Rules.next(g)]) refused(g, call);
  }
});

test("Rangfolge nach Fortschritt, Gleichstand teilt den Rang", () => {
  const x = load(), g = scene(x, [[0, -1, -1, -1], [5, -1, -1, -1], [-1, 0, -1, -1]]);
  assert.deepEqual(x.Rules.ranking(g), [{id: 1, total: 6, rank: 1}, {id: 0, total: 1, rank: 2}, {id: 2, total: 1, rank: 2}]);
});

test("Verbotene, doppelte und fremde Taten ändern nichts", () => {
  const x = load(), t = x.Lead.open({people: people(2), bots: 0}), id = x.Rules.active(t.g).id, other = 1 - id;
  refused(t, () => act(x, t, other, {do: "roll"}));
  refused(t, () => act(x, t, id, {do: "go", k: 0}));
  refused(t, () => act(x, t, id, {do: "toString"}));
  refused(t, () => x.Lead.perform(t, id, null));
  refused(t, () => x.Lead.perform(t, id, {do: "roll", n: 7}));
  face(x, 6);
  const n = t.g.n;
  assert.equal(act(x, t, id, {do: "roll"}), true);
  refused(t, () => x.Lead.perform(t, id, {do: "roll", n}));
  refused(t, () => act(x, t, id, {do: "roll"}));
  refused(t, () => act(x, t, other, {do: "go", k: 0}));
  refused(t, () => act(x, t, id, {do: "go", k: 4}));
  refused(t, () => act(x, t, id, {do: "go", k: "0"}));
  assert.equal(act(x, t, id, {do: "go", k: 0}), true);
  refused(t, () => act(x, t, id, {do: "go", k: 1}));
  assert.equal(t.at - x.clock.at, x.Lead.span(t.g.last) + 100);
  assert.equal(x.Lead.span(t.g.last), 250 + 2 * 190 + 320);
});

test("Verstümmelte Stände fallen durch", () => {
  const x = load(), t = x.Lead.open({people: people(1), bots: 2});
  assert.equal(x.Rules.valid(t.g), true);
  assert.equal(x.Lead.valid(t), true);
  for (const v of [null, undefined, 3, "g", [], {}, {cast: null}, {cast: [null, null]}]) {
    assert.equal(x.Rules.valid(v), false);
    assert.equal(x.Lead.valid(v), false);
    assert.equal(x.Lead.readLook(v), null);
  }
  const breaks = [g => g.cast = [], g => g.cast.length = 1, g => g.cast[1].id = g.cast[0].id, g => g.cast[1].tint = g.cast[0].tint,
    g => g.cast[1].spot = g.cast[0].spot, g => g.cast[0].spot = 3, g => g.cast[0].at.pop(), g => g.cast[0].at[0] = 44,
    g => g.cast[0].at = [3, 3, -1, -1], g => g.cast[0].name = 4, g => g.cast[0].auto = 0, g => g.cast.find(p => p.bot).id = 3,
    g => g.turn = -1, g => g.phase = "x", g => g.phase = "over", g => g.phase = "moved", g => g.left = 0, g => g.die = 7,
    g => g.n = 0.5, g => g.toss = 1, g => g.runs = 1, g => g.last = {id: 0, k: 0, from: -1, to: 0, hit: null},
    g => g.cast[0].at = [40, 41, 42, 43], g => delete g.last];
  for (const spoil of breaks) {
    const g = copy(t.g);
    spoil(g);
    assert.equal(x.Rules.valid(g), false, String(spoil));
  }
  const two = scene(x, [[10, -1, -1, -1], [30, -1, -1, -1]]);
  assert.equal(x.Rules.valid(two), false, "zwei Steine auf einem Feld");
  for (const spoil of [s => s.at = "1", s => s.off = null, s => s.gone = "", s => s.idle = 1, s => s.wait = {}]) {
    const s = copy(t);
    spoil(s);
    assert.equal(x.Lead.valid(s), false, String(spoil));
  }
  const g = copy(t.g);
  g.extra = 1; g.cast.find(p => !p.bot).name = "Ein viel zu langer Name";
  const seen = x.Lead.readLook(g);
  assert.equal(seen.extra, undefined);
  assert.equal(seen.cast.find(p => !p.bot).name.length, 12);
  g.cast.find(p => p.bot).bot = "fremd";
  assert.equal(x.Lead.readLook(g), null);
});

test("Ganze Spiele der Bots enden", () => {
  for (const bots of [2, 3, 4]) {
    const x = load(bots), t = x.Lead.open({people: [], bots});
    assert.equal(t.g.cast.length, bots);
    while (t.g.phase !== "over") {
      x.clock.at = Math.max(x.clock.at + 250, t.at);
      assert.equal(x.Lead.tick(t), true);
      assert.ok(x.Rules.valid(t.g), JSON.stringify(t.g));
      assert.ok(t.g.turn < 1000);
    }
    assert.deepEqual(x.Lead.readLook(copy(t.g)), {...t.g, cast: t.g.cast.map(p => ({...p, pet: "krone"}))});
    assert.ok(x.Lead.valid(copy(t)));
    assert.equal(x.Lead.winners(t).length, 1);
    assert.equal(x.Lead.tick(t), false);
  }
  const x = load(), t = x.Lead.open({people: people(3), bots: 5});
  assert.equal(t.g.cast.length, 4);
  assert.deepEqual(t.g.cast.map(p => p.tint).sort(), [0, 1, 2, 3]);
});

const run = (x, t, seconds, online) => { for (let i = 0; i < seconds * 4; i++) { x.clock.at += 250; x.Lead.tick(t, online); } };

test("Der einzige Zug läuft beim Menschen nach der Pause von selbst", () => {
  const x = load(), t = x.Lead.open({people: people(1), bots: 1});
  const own = t.g.cast.findIndex(p => !p.bot);
  t.g.turn = own;
  face(x, 6);
  assert.equal(act(x, t, 0, {do: "roll"}), true);
  assert.equal(t.at - x.clock.at, 900 + 1500);
  run(x, t, 2);
  assert.equal(t.g.phase, "rolled");
  run(x, t, 0.5);
  assert.equal(t.g.phase, "moved");
  assert.equal(t.g.cast[own].at[t.g.last.k], 0);
});

test("40 Sekunden weg oder 90 Sekunden untätig: Vertretung und Rückkehr", () => {
  const x = load(7), t = x.Lead.open({people: people(2), bots: 0}), id = x.Rules.active(t.g).id, person = () => t.g.cast.find(p => p.id === id);
  const off = other => other !== id;
  run(x, t, 40, off);
  assert.equal(person().auto, false);
  run(x, t, 2, off);
  assert.equal(person().auto, true);
  assert.ok(t.g.toss > 0, "der Bot spielt weiter");
  run(x, t, 1);
  assert.equal(person().auto, false);
  x.Lead.leave(t, id);
  assert.equal(person().auto, true);
  x.Lead.back(t, id);
  assert.equal(person().auto, false);
  assert.deepEqual(t.gone, []);

  const y = load(9), u = y.Lead.open({people: people(2), bots: 0}), first = y.Rules.active(u.g).id, me = () => u.g.cast.find(p => p.id === first);
  run(y, u, 89);
  assert.equal(me().auto, false);
  run(y, u, 2);
  assert.equal(me().auto, true);
  assert.ok(y.Lead.valid(copy(u)));
  assert.equal(y.Lead.perform(u, first, {do: "roll", n: -1}), true, "auch eine verspätete Tat zählt");
  assert.equal(me().auto, false);
});

test("Der Bot schlägt, geht ins Ziel und weicht Gefahr aus", () => {
  const x = load();
  assert.equal(x.Bots.pick(scene(x, [[30, 10, -1, -1], [33, -1, -1, -1]], 3)), 1, "schlagen auf Feld 13");
  assert.equal(x.Bots.pick(scene(x, [[30, 37, -1, -1], HOUSE], 4)), 1, "ins Ziel");
  /* Gegner auf Feld 12: der Stein auf Feld 15 ist bedroht */
  assert.equal(x.Bots.pick(scene(x, [[15, 25, -1, -1], [32, -1, -1, -1]], 4)), 0, "aus der Gefahr");
});

test("Der Bot schlägt zufälliges Ziehen deutlich", () => {
  for (const [n, least] of [[2, 0.7], [4, 0.45]]) {
    const x = load(100 + n);
    let wins = 0;
    for (let game = 0; game < 400; game++) {
      const g = x.Rules.create(people(n));
      while (g.phase !== "over") {
        const p = x.Rules.active(g);
        if (g.phase === "roll") x.Rules.roll(g, p.id);
        else if (g.phase === "rolled" && x.Rules.moves(g).length) {
          const list = x.Rules.moves(g);
          x.Rules.go(g, p.id, p.id === 0 ? x.Bots.pick(g) : list[Math.floor(x.Rules.random() * list.length)]);
        } else x.Rules.next(g);
      }
      if (x.Rules.active(g).id === 0) wins++;
    }
    assert.ok(wins / 400 >= least, `${n} Spieler: ${wins / 400}`);
    console.log(`${n} Spieler: Bot gewinnt ${Math.round(wins / 4)} %`);
  }
});
