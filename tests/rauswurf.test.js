/* Regeln, Bots und Leitung von Rauswurf ohne Browser prüfen: node --test tests/rauswurf.test.js
   Uhr und Zufall stellt der Test selbst, damit ganze Spiele in einem Augenblick vorbei sind. */
const test = require("node:test"), assert = require("node:assert/strict"), {read} = require("./laden.js");
function load(seed = 1) {
  const clock = {at: 1e12}, FakeDate = {now: () => clock.at};
  const x = new Function("Date", "cleanName", "cleanPet", `${["regeln", "russisch", "bots", "leitung"].map(f => read(`rauswurf/${f}.js`)).join(";\n")}; return {Rules, Bots, Lead}`)(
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
    assert.deepEqual(x.Lead.readLook(copy(t.g)), t.g);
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

/* Regelwerk Russisch */
/* Gestellte Lage: Platz 0 ist am Zug und hat beide Würfel geworfen */
function russian(x, ats, dice = [1, 2]) {
  const g = x.Rules.create(people(ats.length), "russian");
  ats.forEach((at, i) => g.cast[i].at = [...at]);
  Object.assign(g, {phase: "rolled", dice: [...dice], eyes: null, n: 1, toss: 1});
  return g;
}
const faces = (x, ...values) => x.Rules.random = () => (values.shift() - 0.5) / 6;
const offered = (x, g) => x.Rules.options(g).map(o => `${o.to < 0 ? "frei" : g.dice[o.d]}:${o.k}`).sort();
const sound = (x, g) => assert.ok(x.Rules.valid(g), JSON.stringify(g));
const go = (x, g, id, k, d) => { assert.equal(x.Rules.go(g, id, k, d), true, `${id} ${k} ${d}`); sound(x, g); };
const on = (x, g) => { assert.equal(x.Rules.next(g), true); sound(x, g); };
const who = (x, g) => [x.Rules.active(g).id, g.phase];
const FREE = (six, k = [0, 1, 2, 3]) => k.map(i => `${six}:${i}`);

test("Russisch: Möglichkeiten je Lage", () => {
  const x = load(), idle = [33, -1, -1, -1];
  for (const [at, dice, want] of [
    [HOUSE, [5, 4], []], [HOUSE, [3, 3], []],
    [HOUSE, [6, 3], FREE(6)],
    [[10, -1, -1, -1], [6, 3], [...FREE(6), "3:0"]],
    [[0, -1, 10, 20], [3, 5], ["3:0", "5:0"]],
    [[0, -1, 10, 20], [6, 2], ["2:0", "6:0"]],
    [[0, 6, -1, 20], [6, 2], ["2:0", "6:0", "6:1", "6:3"]],
    [[39, 43, 42, 38], [1, 2], ["1:3", "2:0", "2:3"]],
    [[38, 43, 42, -1], [2, 3], ["2:0", "3:0"]],
    [[33, 43, 42, 41], [6, 1], ["1:0", "6:0"]],
    [[-3, 10, 20, 30], [6, 2], ["2:1", "2:2", "2:3", "6:1", "6:2", "6:3", "frei:0"]],
    [[-3, 43, 42, 41], [6, 3], ["frei:0"]],
  ]) {
    const g = russian(x, [at, at[0] === -3 ? idle : HOUSE], dice);
    sound(x, g);
    assert.deepEqual(offered(x, g), want.sort(), `${at} / ${dice}`);
  }
  assert.equal(x.Rules.single(russian(x, [HOUSE, HOUSE], [6, 3])), true);
  const forced = russian(x, [[-3, 10, 20, 30], idle], [6, 2]);
  refused(forced, () => x.Rules.skip(forced, 0));
  const only = russian(x, [[-3, 43, 42, 41], idle], [6, 3]);
  assert.equal(x.Rules.single(only), false);
  assert.equal(x.Rules.skip(only, 0), true);
  assert.deepEqual(who(x, only), [1, "roll"]);
  sound(x, only);
});

test("Russisch: beide Würfel, Verfall und Sieg", () => {
  const x = load(), g = russian(x, [[10, 20, 30, 35], HOUSE], [4, 4]);
  assert.deepEqual(x.Rules.options(g).map(o => [o.d, o.k]), [[0, 0], [0, 1], [0, 2], [0, 3]]);
  go(x, g, 0, 0, 0);
  on(x, g);
  assert.deepEqual(x.Rules.options(g).map(o => o.d), [1, 1, 1, 1]);
  go(x, g, 0, 0, 1);
  on(x, g);
  assert.deepEqual(who(x, g), [1, "roll"]);
  const lost = russian(x, [[38, 43, 42, -1], HOUSE], [2, 3]);
  go(x, lost, 0, 0, 0);
  on(x, lost);
  assert.deepEqual(who(x, lost), [0, "rolled"]);
  assert.deepEqual(x.Rules.options(lost), []);
  on(x, lost);
  assert.deepEqual(who(x, lost), [1, "roll"]);
  for (const first of [0, 1]) {
    const w = russian(x, [[33, 43, 42, 41], HOUSE], [6, 1]);
    go(x, w, 0, 0, first);
    on(x, w);
    go(x, w, 0, 0, 1 - first);
    on(x, w);
    assert.equal(w.phase, "over");
    for (const call of [() => x.Rules.roll(w, 0), () => x.Rules.go(w, 0, 0, 0), () => x.Rules.skip(w, 0), () => x.Rules.next(w)]) refused(w, call);
  }
});

test("Russisch: je Zug genau ein Wurf", () => {
  const x = load(), g = russian(x, [HOUSE, HOUSE]);
  g.phase = "roll";
  faces(x, 2, 5);
  assert.equal(x.Rules.roll(g, 0), true);
  assert.deepEqual(g.dice, [2, 5]);
  on(x, g);
  assert.deepEqual(who(x, g), [1, "roll"]);
  const six = russian(x, [[10, -1, -1, -1], HOUSE], [6, 6]);
  go(x, six, 0, 0, 0);
  on(x, six);
  go(x, six, 0, 0, 1);
  on(x, six);
  assert.deepEqual(who(x, six), [1, "roll"]);
  /* Freikaufen, der Fänger nutzt die 6, dann mit der zweiten 6 heraus */
  const buy = russian(x, [[-3, 43, 42, 41], [33, -1, -1, -1]], [6, 6]);
  go(x, buy, 0, 0, 0);
  assert.deepEqual(buy.last, {id: 0, k: 0, d: 0, from: -3, to: -1, hit: null});
  on(x, buy);
  assert.deepEqual(who(x, buy), [1, "rolled"]);
  go(x, buy, 1, 0, 0);
  on(x, buy);
  assert.deepEqual(who(x, buy), [0, "rolled"]);
  assert.deepEqual(x.Rules.options(buy), [{d: 1, k: 0, to: 0}]);
  go(x, buy, 0, 0, 1);
  on(x, buy);
  assert.deepEqual(who(x, buy), [1, "roll"]);
});

test("Russisch: Schlagen nimmt gefangen", () => {
  for (const n of [2, 4]) {
    const x = load(), ats = Array.from({length: n}, () => HOUSE);
    const g = russian(x, ats, [3, 1]);
    g.cast[0].at = [10, -1, -1, -1];
    /* Gegner auf Feld 13, mit einem eigenen Gefangenen von Platz 0 */
    g.cast[1].at = [(13 - g.cast[1].spot * 10 + 40) % 40, -1, -1, -1];
    g.cast[0].at[3] = -3;
    g.cast[1].at[1] = -2;
    g.used = [false, true];
    sound(x, g);
    go(x, g, 0, 0, 0);
    assert.deepEqual(g.last.hit, {id: 1, k: 0});
    assert.deepEqual(g.cast[1].at.slice(0, 2), [-2, -2]);
    assert.equal(g.cast[0].at[3], -3, "Gefangene des Schlagenden bleiben");
    const h = russian(x, ats, [3, 1]);
    h.turn = 1;
    h.cast[1].at = [1, -1, -1, -1];
    h.cast[0].at = [(h.cast[1].spot * 10 + 4) % 40, -3, -1, -1];
    h.used = [false, true];
    go(x, h, 1, 0, 0);
    assert.deepEqual(h.cast[0].at.slice(0, 2), [-3, -3]);
  }
});

test("Russisch: die erhaltene 6", () => {
  const x = load();
  const paid = (ats, dice = [6, 2]) => { const g = russian(x, ats, dice); go(x, g, 0, 0, 0); on(x, g); return g; };
  /* Fänger zieht sofort, danach der Zahler mit dem Restwürfel */
  let g = paid([[-3, 10, -1, -1], [5, -1, -1, -1]]);
  refused(g, () => x.Rules.go(g, 0, 1, 1));
  go(x, g, 1, 0, 0);
  on(x, g);
  assert.deepEqual(who(x, g), [0, "rolled"]);
  assert.equal(g.gift, null);
  go(x, g, 0, 1, 1);
  on(x, g);
  assert.deepEqual(who(x, g), [1, "roll"]);
  /* Kette 0 -> 1 -> 2 */
  g = paid([[-3, 10, -1, -1], [-4, 5, -1, -1], [8, -1, -1, -1]]);
  assert.deepEqual(who(x, g), [1, "rolled"]);
  go(x, g, 1, 0, 0);
  on(x, g);
  assert.deepEqual(who(x, g), [2, "rolled"]);
  go(x, g, 2, 0, 0);
  on(x, g);
  assert.deepEqual(who(x, g), [0, "rolled"]);
  /* Kette zurück zum Zahler */
  g = paid([[-3, 10, -1, -1], [-2, 25, -1, -1]]);
  go(x, g, 1, 0, 0);
  on(x, g);
  assert.deepEqual(who(x, g), [0, "rolled"]);
  assert.deepEqual(g.gift, {id: 0, d: 0});
  go(x, g, 0, 0, 0);
  on(x, g);
  assert.deepEqual(who(x, g), [0, "rolled"]);
  assert.equal(g.gift, null);
  /* Die 6 verfällt */
  g = paid([[-3, 10, -1, -1], [43, 42, 40, 38]]);
  assert.deepEqual(x.Rules.options(g), []);
  on(x, g);
  assert.deepEqual([...who(x, g), g.gift], [0, "rolled", null]);
  /* Der Fänger schlägt den Zahler */
  g = paid([[-3, 26, -1, -1], [0, -1, -1, -1]]);
  go(x, g, 1, 0, 0);
  assert.deepEqual([g.last.hit, g.cast[0].at[1]], [{id: 0, k: 1}, -3]);
  /* Der Fänger gewinnt damit */
  g = paid([[-3, 10, -1, -1], [43, 42, 41, 34]]);
  go(x, g, 1, 3, 0);
  on(x, g);
  assert.deepEqual(who(x, g), [1, "over"]);
  /* Der Fänger verzichtet */
  g = paid([[-3, 10, -1, -1], [43, 42, 41, -2]]);
  assert.equal(x.Rules.skip(g, 1), true);
  sound(x, g);
  assert.deepEqual([...who(x, g), g.gift], [0, "rolled", null]);
});

test("Russisch: Anfangswurf", () => {
  for (const [n, rounds, first] of [[3, [[2, 5, 3]], 1], [3, [[5, 2, 5], [1, 4]], 2], [3, [[4, 4, 4], [6, 2, 3]], 0],
    [4, [[6, 1, 6, 6], [2, 5, 5], [3, 1]], 2]]) {
    const x = load(), g = x.Rules.create(people(n), "russian");
    sound(x, g);
    assert.equal(g.first, 0);
    for (const round of rounds) {
      const seats = g.eyes.flatMap((v, i) => v === 0 ? [i] : []);
      assert.equal(seats.length, round.length);
      round.forEach((value, i) => {
        const id = seats[i];
        assert.deepEqual(who(x, g), [id, "roll"]);
        refused(g, () => x.Rules.roll(g, (id + 1) % n));
        faces(x, value);
        assert.equal(x.Rules.roll(g, id), true);
        sound(x, g);
        assert.deepEqual([...who(x, g), g.dice[0], x.Rules.options(g)], [id, "rolled", value, []]);
        refused(g, () => x.Rules.skip(g, id));
        on(x, g);
      });
    }
    assert.deepEqual([g.eyes, g.first, g.turn, g.phase, x.Rules.active(g).id], [null, first, 0, "roll", first]);
  }
});

test("Russisch: verbotene, doppelte und fremde Taten ändern nichts", () => {
  const x = load(), t = x.Lead.open({people: people(2), bots: 0, rule: "russian"});
  t.g = russian(x, [[-3, 10, -1, -1], [5, -1, -1, -1]], [6, 2]);
  refused(t, () => act(x, t, 1, {do: "go", k: 0, d: 0}));
  refused(t, () => act(x, t, 0, {do: "go", k: 1}));
  refused(t, () => act(x, t, 0, {do: "go", k: 1, d: "0"}));
  refused(t, () => act(x, t, 0, {do: "go", k: 0, d: 1}));
  refused(t, () => act(x, t, 0, {do: "go", k: 1, d: 2}));
  refused(t, () => act(x, t, 0, {do: "skip"}));
  refused(t, () => act(x, t, 0, {do: "roll"}));
  const n = t.g.n;
  assert.equal(act(x, t, 0, {do: "go", k: 0, d: 0}), true);
  assert.equal(t.at - x.clock.at, 900 + 100);
  refused(t, () => x.Lead.perform(t, 0, {do: "go", k: 0, d: 0, n}));
  run(x, t, 1);
  assert.deepEqual(who(x, t.g), [1, "rolled"]);
  refused(t, () => act(x, t, 0, {do: "go", k: 1, d: 1}));
});

test("Russisch: verstümmelte Stände fallen durch, klassische bleiben", () => {
  const x = load(), g = russian(x, [[-3, 10, -1, -1], [5, -1, -1, -1]], [6, 2]);
  go(x, g, 0, 0, 0);
  on(x, g);
  const seen = x.Lead.readLook({...copy(g), extra: 1});
  assert.deepEqual(seen, {...g, cast: g.cast.map(p => ({...p, pet: "krone"}))});
  assert.notEqual(x.Lead.readLook(g).dice, g.dice);
  const breaks = [s => s.rule = "x", s => delete s.rule, s => s.cast[0].at[1] = -2, s => s.cast[0].at[1] = -4, s => s.cast[0].at[1] = -6,
    s => s.first = 2, s => s.dice = [6], s => s.dice[1] = 7, s => s.used = [true, 0], s => s.eyes = [0, 0], s => delete s.eyes,
    s => s.gift.id = 3, s => s.gift.d = 2, s => s.gift.d = 1, s => delete s.gift, s => s.used[0] = false, s => s.phase = "roll",
    s => s.phase = "over", s => s.phase = "moved", s => s.runs = 9, s => s.toss = 9, s => s.last.d = 2, s => s.last.to = 0,
    s => s.last.hit = {id: 1, k: 0}, s => s.last = null, s => s.cast[0].at = [40, 41, 42, 43]];
  for (const spoil of breaks) {
    const s = copy(g);
    spoil(s);
    assert.equal(x.Rules.valid(s), false, String(spoil));
    assert.equal(x.Lead.readLook(s), null);
  }
  const start = x.Rules.create(people(3), "russian");
  for (const spoil of [s => s.turn = 1, s => s.eyes = [0, -1, -1], s => s.eyes = [1, 2, 3], s => s.phase = "rolled", s => s.cast[0].at[0] = 3, s => s.eyes.pop()]) {
    const s = copy(start);
    spoil(s);
    assert.equal(x.Rules.valid(s), false, String(spoil));
  }
  const old = x.Rules.create(people(2));
  assert.equal("rule" in old, false);
  assert.deepEqual(x.Lead.readLook(copy(old)), {...old, cast: old.cast.map(p => ({...p, pet: "krone"}))});
});

/* Leitung mit gestellter Lage für zwei Menschen */
function table(x, make) {
  const t = x.Lead.open({people: people(2), bots: 0, rule: "russian"});
  if (make) t.g = make();
  t.at = 0;
  return t;
}

test("Russisch: Vertretung und Frist im Anfangswurf und beim Fänger", () => {
  const x = load(3), t = table(x);
  run(x, t, 89);
  assert.deepEqual([t.g.toss, t.wait.id], [0, 0]);
  run(x, t, 2);
  assert.equal(t.g.cast[0].auto, true);
  assert.equal(t.g.toss, 1);
  run(x, t, 3);
  assert.deepEqual([t.wait.turn, t.wait.id], [0, 1], "neue Frist für den Nächsten");
  assert.ok(x.clock.at - t.wait.since < 3000);
  assert.equal(t.g.cast[1].auto, false);
  assert.ok(x.Lead.valid(copy(t)));
  const old = copy(t);
  delete old.wait.id;
  assert.ok(x.Lead.valid(old));

  const y = load(4), gift = () => {
    const g = russian(y, [[-3, 10, 21, -1], [5, 8, -1, -1]], [6, 2]);
    y.Rules.go(g, 0, 0, 0);
    y.Rules.next(g);
    return g;
  };
  const u = table(y, gift);
  run(y, u, 89);
  assert.deepEqual([u.g.gift.id, u.wait.id, u.g.cast[1].auto], [1, 1, false]);
  run(y, u, 2);
  assert.equal(u.g.cast[1].auto, true);
  assert.equal(u.g.last.id, 1, "der Bot nutzt die 6");
  run(y, u, 3);
  assert.equal(u.g.gift, null);
  assert.equal(u.wait.id, 0, "der Zahler bekommt eine eigene Frist");
  assert.ok(y.clock.at - u.wait.since <= 3000);
  /* Abriss mit offener 6 */
  const v = table(y, gift);
  run(y, v, 46, id => id !== 1);
  assert.equal(v.g.gift, null);
  assert.equal(v.g.cast[1].auto, true);
});

test("Russisch: Wartezeiten der Leitung", () => {
  const x = load(), t = table(x);
  const wait = (id, m) => { assert.equal(act(x, t, id, m), true); return t.at - x.clock.at; };
  faces(x, 3, 5);
  assert.equal(wait(0, {do: "roll"}), 900 + 700);
  run(x, t, 2);
  assert.equal(wait(1, {do: "roll"}), 900 + 1500);
  t.g = russian(x, [[-3, 43, 42, 41], [5, -1, -1, -1]], [6, 3]);
  assert.equal(wait(0, {do: "skip"}), 300);
});

test("Russisch: der Bot verzichtet, wenn der Freikauf zu teuer ist", () => {
  const x = load();
  /* Der Fänger auf Feld 38 schlüge mit der 6 nichts, stünde aber vor dem Ziel oder gewänne */
  assert.equal(x.Bots.choose(russian(x, [[-3, 43, 42, 41], [43, 42, 41, 34]], [6, 3])), null);
  assert.deepEqual(x.Bots.choose(russian(x, [[-3, 43, 42, 41], [43, 42, 40, 38]], [6, 3])), {k: 0, d: 0});
  assert.deepEqual(x.Bots.choose(russian(x, [[33, 43, 42, 41], HOUSE], [6, 1])).k, 0);
});

test("Russisch: ganze Spiele der Bots enden", () => {
  for (const bots of [2, 3, 4]) {
    const x = load(200 + bots), turns = [];
    for (let game = 0; game < 50; game++) {
      const t = x.Lead.open({people: [], bots, rule: "russian"});
      while (t.g.phase !== "over") {
        x.clock.at = Math.max(x.clock.at + 250, t.at);
        assert.equal(x.Lead.tick(t), true);
        sound(x, t.g);
        assert.ok(t.g.turn < 3000);
      }
      assert.equal(x.Lead.winners(t).length, 1);
      assert.ok(x.Lead.valid(copy(t)));
      turns.push(t.g.turn);
    }
    console.log(`Russisch, ${bots} Bots: im Mittel ${Math.round(turns.reduce((a, b) => a + b) / turns.length)} Züge, höchstens ${Math.max(...turns)}`);
  }
});

test("Russisch: der Bot schlägt zufälliges Ziehen deutlich", () => {
  for (const [n, least] of [[2, 0.7], [4, 0.45]]) {
    const x = load(300 + n);
    let wins = 0;
    for (let game = 0; game < 1000; game++) {
      const g = x.Rules.create(people(n), "russian");
      while (g.phase !== "over") {
        const p = x.Rules.active(g), list = x.Rules.options(g);
        if (g.phase === "roll") x.Rules.roll(g, p.id);
        else if (g.phase === "rolled" && list.length) {
          let choice;
          if (p.id === 0) choice = x.Bots.choose(g);
          else {
            const pass = list.every(o => o.to < 0) ? 1 : 0, i = Math.floor(x.Rules.random() * (list.length + pass));
            choice = list[i];
          }
          assert.equal(choice ? x.Rules.go(g, p.id, choice.k, choice.d) : x.Rules.skip(g, p.id), true);
        } else x.Rules.next(g);
        sound(x, g);
        assert.ok(g.turn < 3000);
      }
      if (x.Rules.active(g).id === 0) wins++;
    }
    console.log(`Russisch, ${n} Spieler: Bot gewinnt ${Math.round(wins / 10)} %`);
    assert.ok(wins / 1000 >= least, `${n} Spieler: ${wins / 1000}`);
  }
});

/* Gegner (Platz 1) auf das Feld, das für Platz 0 das Feld n ist */
const facing = (g, n) => (n - g.cast[1].spot * 10 + 40) % 40;
function open(x, at, dice, foe = 13) {
  const g = russian(x, [at, HOUSE], dice);
  g.cast[1].at = [facing(g, foe), -1, -1, -1];
  sound(x, g);
  return g;
}
const reload = (x, g) => { const t = x.Lead.open({people: people(2), bots: 0, rule: "russian"}); t.g = g; const back = x.Lead.readLook(copy(x.Lead.look(t))); assert.deepEqual(copy(back), copy(g)); };

test("Russisch: wer weiterzieht, schlägt nur auf dem letzten Feld", () => {
  const x = load();
  /* Allein unterwegs: beide Würfel wie eine 8 */
  const g = open(x, [10, -1, -1, -1], [3, 5]), foe = g.cast[1].at[0];
  assert.equal(x.Rules.strikes(g, {d: 0, k: 0, to: 13}), false, "er muss weiter");
  assert.deepEqual(copy(x.Rules.sums(g)), [{k: 0, d: 0, to: 18, via: 13}, {k: 0, d: 1, to: 18, via: 15}]);
  go(x, g, 0, 0, 0);
  assert.deepEqual([g.open, g.last.hit, g.cast[1].at[0]], [0, null, foe]);
  reload(x, g);
  on(x, g);
  go(x, g, 0, 0, 1);
  assert.deepEqual([g.open, g.last.hit, g.cast[0].at[0], g.cast[1].at[0]], [null, null, 18, foe]);
  /* Auf dem Summenziel wird geschlagen */
  const end = open(x, [10, -1, -1, -1], [3, 5], 18);
  go(x, end, 0, 0, 0); on(x, end); go(x, end, 0, 0, 1);
  assert.deepEqual([end.last.hit, end.cast[1].at[0]], [{id: 1, k: 0}, -2]);
});

test("Russisch: zieht ein anderer, gilt der offene Schlag zuerst", () => {
  const x = load(), g = open(x, [10, 20, -1, -1], [3, 5]), foe = g.cast[1].at[0];
  assert.equal(x.Rules.strikes(g, {d: 0, k: 0, to: 13}), true);
  go(x, g, 0, 0, 0); on(x, g);
  go(x, g, 0, 1, 1);
  assert.deepEqual([g.last.from, g.last.to, g.last.hit, g.then], [13, 13, {id: 1, k: 0}, {k: 1, d: 1}]);
  assert.deepEqual([g.cast[0].at[1], g.cast[1].at[0]], [20, -2], "erst der Schlag, dann der Zug");
  assert.notEqual(foe, -2);
  reload(x, g);
  on(x, g);
  assert.deepEqual([g.then, g.cast[0].at[1], g.last.from, g.phase], [null, 25, 20, "moved"]);
  on(x, g);
  assert.deepEqual(who(x, g), [1, "roll"]);
  /* Auch ein Freikauf lässt den Schlag gelten, vor der 6 des Fängers */
  const buy = open(x, [10, -3, -1, -1], [3, 6]);
  go(x, buy, 0, 0, 0); on(x, buy); go(x, buy, 0, 1, 1);
  assert.deepEqual([buy.last.hit, buy.cast[0].at[1], buy.gift], [{id: 1, k: 0}, -3, null]);
  on(x, buy);
  assert.equal(buy.cast[0].at[1], -1);
  on(x, buy);
  assert.deepEqual([buy.gift, who(x, buy)], [{id: 1, d: 1}, [1, "rolled"]]);
});

test("Russisch: auch mit der zurückgekommenen 6 schlägt nur, wer dort stehen bleibt", () => {
  const x = load();
  /* Freikaufkette: Platz 0 kauft frei, Platz 1 kauft mit dessen 6 frei, die 6 kommt zurück */
  const chain = second => {
    const g = open(x, [10, -3, second, 43], [6, 3], 16);
    g.cast[1].at[1] = -2;
    go(x, g, 0, 1, 0); on(x, g); go(x, g, 1, 1, 0); on(x, g);
    assert.deepEqual([g.gift, who(x, g)], [{id: 0, d: 0}, [0, "rolled"]]);
    return g;
  };
  const alone = chain(42), foe = alone.cast[1].at[0];
  assert.equal(x.Rules.strikes(alone, {d: 0, k: 0, to: 16}), false, "er muss weiter");
  go(x, alone, 0, 0, 0);
  assert.deepEqual([alone.open, alone.last.hit, alone.cast[1].at[0]], [0, null, foe]);
  reload(x, alone);
  on(x, alone);
  assert.deepEqual([alone.gift, who(x, alone)], [null, [0, "rolled"]]);
  go(x, alone, 0, 0, 1);
  assert.deepEqual([alone.cast[0].at[0], alone.cast[1].at[0]], [19, foe]);
  /* Nimmt ein anderer Stein die 3, gilt der Schlag dann */
  const other = chain(20);
  assert.equal(x.Rules.strikes(other, {d: 0, k: 0, to: 16}), true);
  go(x, other, 0, 0, 0); on(x, other); go(x, other, 0, 2, 1);
  assert.deepEqual([other.last.hit, other.cast[1].at[0]], [{id: 1, k: 0}, -2]);
});

test("Russisch: über eigene Steine hinweg, aber nie zwei auf einem Feld", () => {
  const x = load(), g = russian(x, [[10, 13, -1, -1], HOUSE], [3, 5]);
  const through = x.Rules.options(g).filter(o => o.to === 13);
  assert.deepEqual(copy(through), [{d: 0, k: 0, to: 13}]);
  go(x, g, 0, 0, 0);
  assert.equal(g.open, 0);
  reload(x, g);
  on(x, g);
  assert.deepEqual(offered(x, g), ["5:0"], "er muss weiter");
  go(x, g, 0, 0, 1);
  assert.deepEqual([g.cast[0].at.slice(0, 2), g.open], [[18, 13], null]);
  /* Endfeld besetzt: dann geht der Weg auch nicht über den eigenen Stein */
  assert.ok(!x.Rules.options(russian(x, [[10, 13, 18, -1], HOUSE], [3, 5])).some(o => o.k === 0 && o.to === 13));
  /* Im Ziel wird weiterhin nicht übersprungen */
  assert.ok(!x.Rules.options(russian(x, [[38, 40, -1, -1], HOUSE], [2, 1])).some(o => o.k === 0 && o.to === 40));
  /* Mit der 6 heraus und gleich weiter: auf dem Startfeld wird nicht geschlagen */
  const out = open(x, HOUSE, [6, 4], 0);
  go(x, out, 0, 0, 0);
  assert.equal(out.last.hit, null);
  on(x, out); go(x, out, 0, 0, 1);
  assert.deepEqual([out.cast[0].at[0], out.cast[1].at[0] >= 0], [4, true]);
});

test("Russisch: von selbst läuft nur, was nichts zu entscheiden lässt", () => {
  const x = load(), idle = [33, -1, -1, -1];
  for (const [at, dice, runs] of [
    [[10, -1, -1, -1], [3, 5], true],
    [[10, -1, -1, -1], [4, 4], true],
    [HOUSE, [6, 3], true],
    [HOUSE, [6, 6], true], // erzwungen: heraus, dann muss derselbe das Startfeld räumen
    [[10, -1, -1, -1], [6, 3], false], // herausholen oder laufen
    [[10, 20, -1, -1], [3, 5], false],
    [[38, 43, 42, -1], [2, 3], false], // nur ein Würfel geht
    [[-3, 10, -1, -1], [3, 6], false], // freikaufen wäre möglich
    [[-3, 43, 42, 41], [6, 3], false],
  ]) assert.equal(!!x.Rules.auto(russian(x, [at, at[0] === -3 ? idle : HOUSE], dice)), runs, `${at} / ${dice}`);
  /* Beim Menschen laufen beide Würfel nacheinander, die erste Station schlägt nicht */
  const t = x.Lead.open({people: people(2), bots: 0, rule: "russian"});
  t.g = open(x, [10, -1, -1, -1], [3, 5]);
  const foe = t.g.cast[1].at[0];
  t.at = x.clock.at;
  for (let i = 0; i < 40 && t.g.turn === 0; i++) { x.clock.at += 250; x.Lead.tick(t); sound(x, t.g); }
  assert.deepEqual([t.g.turn, t.g.cast[0].at[0], t.g.cast[1].at[0]], [1, 18, foe]);
  /* Mit Wahl wartet die Leitung */
  t.g = open(x, [10, 20, -1, -1], [3, 5]);
  t.at = x.clock.at;
  for (let i = 0; i < 20; i++) { x.clock.at += 250; x.Lead.tick(t); }
  assert.equal(t.g.runs, 0);
});

test("Farben: der Wunsch zuerst, sonst die nächste freie; die Ecken folgen den Farben, Bots nehmen die übrigen Tiere", () => {
  const x = load(), who = pets => pets.map((pet, id) => ({id, name: `Person ${id}`, pet}));
  assert.deepEqual(x.Lead.paint(who(["krabbe2", "papagei2", "krabbe3", "papagei0"])), [2, 1, 3, 0]);
  assert.deepEqual(x.Lead.paint(who(["krabbe", "krabbe"])), [0, 1]);
  const t = x.Lead.open({people: who(["krabbe3", "krabbe3"]), bots: 2});
  assert.deepEqual(t.g.cast.map(p => p.tint).sort(), [0, 1, 2, 3]);
  const corners = [...t.g.cast].sort((a, b) => a.spot - b.spot);
  assert.deepEqual(corners.map(p => p.tint), [0, 1, 2, 3]);
  assert.deepEqual(corners.map(p => p.id).filter(id => id < 10), [1, 0], "Der zweite bekommt die nächste freie Farbe nach seiner");
  assert.deepEqual(t.g.cast.filter(p => !p.bot).map(p => p.pet), ["krabbe", "krabbe"]);
  assert.deepEqual(t.g.cast.filter(p => p.bot).map(p => p.pet).sort(), ["papagei", "schildkroete"]);
  assert.ok(x.Rules.valid(t.g));
  const all = x.Lead.open({people: who(["papagei0", "krabbe1", "schildkroete2"]), bots: 1});
  assert.equal(all.g.cast.find(p => p.bot).tint, 3);
  assert.equal(all.g.cast.find(p => p.bot).pet, "papagei", "Sind alle Tiere vergeben, geht es von vorn los");
});
