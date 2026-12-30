/* Regeln, Bots und Leitung von Würfeln ohne Browser prüfen: node --test tests/wuerfeln.test.js
   Uhr und Zufall stellt der Test selbst, damit ganze Spiele in einem Augenblick vorbei sind. */
const test = require("node:test"), assert = require("node:assert/strict"), {read} = require("./laden.js");
function load(seed = 1) {
  const clock = {at: 1e12}, FakeDate = {now: () => clock.at};
  const x = new Function("Date", "cleanName", "cleanPet", `${["regeln", "bots", "leitung"].map(f => read(`wuerfeln/${f}.js`)).join(";\n")}; return {Rules, Bots, Lead}`)(
    FakeDate, n => String(n ?? "").slice(0, 12), p => typeof p === "string" && p ? p : "brille");
  let s = seed;
  x.Rules.random = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  return {...x, clock};
}
const people = n => [...Array(n).keys()].map(id => ({id, name: `Person ${id}`, pet: "brille"}));
const copy = v => JSON.parse(JSON.stringify(v));
const act = (x, t, id, m) => x.Lead.perform(t, id, {r: t.g.turn, n: t.g.toss, ...m});
/* Ändert nichts und ergibt false */
const refused = (state, call) => { const before = copy(state); assert.equal(call(), false); assert.deepEqual(state, before); };
const score = (x, dice, f) => x.Rules.score(dice, f);

test("Wertung der Felder", () => {
  const x = load();
  assert.deepEqual([8, 6, 12, 1, 2].map(f => score(x, [2, 2, 3, 3, 3], f)), [25, 13, 13, 4, 9]);
  assert.deepEqual([9, 10].map(f => score(x, [1, 2, 3, 4, 6], f)), [30, 0]);
  assert.equal(score(x, [2, 3, 4, 5, 6], 10), 40);
  assert.equal(score(x, [5, 5, 5, 5, 5], 11), 50);
  assert.equal(score(x, [1, 1, 1, 1, 1], 8), 0);
  assert.equal(score(x, [2, 3, 4, 5, 5], 9), 30);
  assert.deepEqual([6, 7].map(f => score(x, [4, 4, 4, 4, 2], f)), [18, 18]);
  assert.equal(score(x, [4, 4, 4, 2, 2], 7), 0);
});

test("Bonus ab 63 und Summen", () => {
  const x = load();
  for (const [upper, bonus] of [[62, 0], [63, 35], [64, 35]]) {
    const card = [upper - 60, 10, 15, 20, 15, 0, 20, null, 25, null, null, 50, null];
    assert.deepEqual(x.Rules.sums(card), {upper, bonus, top: upper + bonus, lower: 95, total: upper + bonus + 95});
  }
});

test("Alle Übergänge der Lage", () => {
  const x = load(), start = ["table", "kept", "cup", "table", "table"];
  assert.deepEqual(x.Rules.move(start, 0), ["kept", "kept", "cup", "table", "table"]);
  assert.deepEqual(x.Rules.move(start, 1), ["table", "cup", "cup", "table", "table"]);
  assert.deepEqual(x.Rules.move(start, 2), ["table", "kept", "kept", "table", "table"]);
  assert.deepEqual(start, ["table", "kept", "cup", "table", "table"]);
});

test("Verbotene und doppelte Taten ändern nichts", () => {
  const x = load(), t = x.Lead.open({people: people(2), bots: 0}), me = x.Rules.active(t.g).id, other = 1 - me;
  const table = Array(5).fill("table"), kept = ["kept", "kept", "table", "table", "table"];
  refused(t, () => act(x, t, me, {do: "keep"}));
  refused(t, () => act(x, t, me, {do: "place", place: Array(5).fill("kept")}));
  refused(t, () => act(x, t, other, {do: "roll"}));
  const first = {do: "roll", r: 0, n: 0, place: ["x"]};
  assert.equal(x.Lead.perform(t, me, first), true);
  refused(t, () => x.Lead.perform(t, me, first));
  for (const bad of [null, {}, {do: "toString"}, {do: ["keep"]}]) refused(t, () => x.Lead.perform(t, me, bad && {r: t.g.turn, n: t.g.toss, ...bad}));
  refused(t, () => act(x, t, me, {do: "write", f: 12}));
  refused(t, () => act(x, t, me, {do: "roll"}));
  refused(t, () => act(x, t, me, {do: "roll", place: Array(5).fill("kept")}));
  refused(t, () => act(x, t, me, {do: "roll", place: ["table", "table", "table", "table"]}));
  refused(t, () => act(x, t, other, {do: "place", place: kept}));
  assert.equal(act(x, t, me, {do: "place", place: kept}), true);
  refused(t, () => act(x, t, me, {do: "place", place: table}));
  const held = t.g.dice.slice(0, 2);
  assert.equal(act(x, t, me, {do: "roll", place: kept}), true);
  assert.deepEqual(t.g.dice.slice(0, 2), held);
  assert.deepEqual(t.g.place, kept);
  assert.equal(act(x, t, me, {do: "roll", place: kept}), true);
  assert.deepEqual(t.g.dice.slice(0, 2), held);
  refused(t, () => act(x, t, me, {do: "roll", place: kept}));
  refused(t, () => act(x, t, me, {do: "place", place: kept}));
  assert.equal(act(x, t, me, {do: "keep"}), true);
  refused(t, () => act(x, t, me, {do: "keep"}));
  refused(t, () => act(x, t, me, {do: "roll", place: kept}));
  for (const f of ["3", -1, 13, 1.5]) refused(t, () => act(x, t, me, {do: "write", f}));
  refused(t, () => act(x, t, other, {do: "write", f: 12}));
  assert.equal(act(x, t, me, {do: "write", f: 12}), true);
  assert.equal(t.at, x.clock.at + 1600);
  assert.deepEqual(t.g.last, {id: me, field: 12, points: x.Rules.score(t.g.dice, 12)});
  refused(t, () => act(x, t, me, {do: "write", f: 0}));
  assert.equal(x.Rules.next(t.g), true);
  assert.equal(t.g.rolls, 0);
  assert.deepEqual(t.g.place, Array(5).fill("cup"));
  refused(t.g, () => x.Rules.next(t.g));
  t.g.turn = 2; t.g.cast[0].card[0] = 1; t.g.rolls = 1; t.g.kept = true;
  refused(t, () => act(x, t, x.Rules.active(t.g).id, {do: "write", f: 0}));
});

test("Rangfolge mit Gleichstand", () => {
  const x = load(), card = n => [...Array(12).fill(null), n];
  const g = {cast: [{id: 0, card: card(10)}, {id: 1, card: card(20)}, {id: 2, card: card(20)}]};
  assert.deepEqual(x.Rules.ranking(g), [{id: 1, total: 20, rank: 1}, {id: 2, total: 20, rank: 1}, {id: 0, total: 10, rank: 3}]);
  assert.deepEqual(x.Lead.winners({g}), [1, 2]);
});

test("Verstümmelte Stände fallen durch", () => {
  const x = load(), t = x.Lead.open({people: people(1), bots: 2});
  assert.equal(x.Rules.valid(t.g), true);
  assert.equal(x.Lead.valid(t), true);
  for (const v of [null, undefined, 3, "g", [], {}, {cast: null}, {cast: [null]}]) {
    assert.equal(x.Rules.valid(v), false);
    assert.equal(x.Lead.valid(v), false);
    assert.equal(x.Lead.readLook(v), null);
  }
  const breaks = [g => g.cast = [], g => g.cast[1].id = g.cast[0].id, g => g.cast[0].card.pop(), g => g.cast[0].card[0] = 3,
    g => g.cast[0].name = 4, g => g.turn = -1, g => g.turn = 1, g => g.phase = "x", g => g.phase = "over", g => g.rolls = 4,
    g => g.kept = true, g => g.toss = 0.5, g => g.dice[0] = 7, g => g.dice = Array(5), g => g.place[0] = "floor",
    g => g.place[0] = "kept", g => g.last = {id: 0, field: 0, points: 0}, g => delete g.last];
  for (const spoil of breaks) {
    const g = copy(t.g);
    spoil(g);
    assert.equal(x.Rules.valid(g), false, String(spoil));
  }
  for (const spoil of [s => s.at = "1", s => s.want = 1, s => s.off = null, s => s.gone = "", s => s.fast = 0]) {
    const s = copy(t);
    spoil(s);
    assert.equal(x.Lead.valid(s), false, String(spoil));
  }
  const g = copy(t.g);
  g.extra = 1; g.cast.find(p => !p.bot).name = "Ein viel zu langer Name";
  const read = x.Lead.readLook(g);
  assert.equal(read.extra, undefined);
  assert.equal(read.cast.find(p => !p.bot).name.length, 12);
  g.cast.find(p => p.bot).bot = "fremd";
  assert.equal(x.Lead.readLook(g), null);
});

/* Lässt die Uhr laufen; Menschen ohne Vertretung spielen über Taten mit */
function play(x, t, {online = () => true, until = () => t.g.phase === "over", seconds = 4000} = {}) {
  for (let i = 0; i < seconds * 4; i++) {
    if (until()) return t;
    x.clock.at += 250;
    x.Lead.tick(t, online);
    const g = t.g, p = x.Rules.active(g);
    if (g.phase === "roll" && !p.bot && !p.auto && online(p.id)) {
      if (!g.rolls) assert.ok(act(x, t, p.id, {do: "roll"}));
      else if (!g.kept) assert.ok(act(x, t, p.id, {do: "keep"}));
      else assert.ok(act(x, t, p.id, {do: "write", f: p.card.indexOf(null)}));
    }
    assert.ok(x.Rules.valid(t.g), JSON.stringify(t.g));
  }
  assert.ok(until());
  return t;
}

test("Ganze Spiele laufen bis zum Ende", () => {
  for (const [humans, bots] of [[1, 1], [1, 2], [1, 3], [1, 4], [1, 5], [3, 0]]) {
    const x = load(humans * 10 + bots);
    let t = x.Lead.open({people: people(humans), bots});
    assert.equal(t.g.cast.length, humans + bots);
    assert.equal(t.fast, bots <= 2 ? 1 : 0.75);
    play(x, t, {until: () => t.g.turn === 5});
    const stored = copy(t);
    assert.deepEqual(stored, t);
    assert.ok(x.Lead.valid(stored));
    t = play(x, stored, {until: () => stored.g.phase === "over"});
    assert.ok(t.g.cast.every(p => p.card.every(v => v !== null)));
    assert.equal(x.Lead.tick(t), false);
  }
  assert.equal(load().Lead.open({people: people(3), bots: 5}).g.cast.length, 6);
});

test("Abwesende werden nach 40 Sekunden vertreten und kommen zurück", () => {
  const x = load(7), t = x.Lead.open({people: people(2), bots: 0}), away = x.Rules.active(t.g).id, person = () => t.g.cast.find(p => p.id === away);
  const online = id => id !== away, since = x.clock.at;
  play(x, t, {online, until: () => person().auto});
  assert.ok(x.clock.at - since > 40000 && x.clock.at - since < 41000);
  play(x, t, {online, until: () => person().card.some(v => v !== null)});
  x.clock.at += 250;
  x.Lead.tick(t);
  assert.equal(person().auto, false);
  assert.equal(x.Lead.leave(t, away), true);
  assert.equal(person().auto, true);
  x.Lead.tick(t);
  assert.equal(person().auto, true);
  assert.equal(x.Lead.back(t, away), true);
  assert.equal(person().auto, false);
  assert.deepEqual(t.gone, []);
  play(x, t);
});

test("Untätige werden nach 90 Sekunden vertreten, die nächste Tat beendet das, allein nie", () => {
  const x = load(9), t = x.Lead.open({people: people(2), bots: 0}), id = x.Rules.active(t.g).id, person = () => t.g.cast.find(p => p.id === id);
  const run = seconds => { for (let i = 0; i < seconds * 4; i++) { x.clock.at += 250; x.Lead.tick(t); } };
  run(60);
  assert.equal(act(x, t, id, {do: "roll"}), true);
  run(89);
  assert.equal(person().auto, false);
  run(2);
  assert.equal(person().auto, true);
  assert.ok(x.Lead.valid(copy(t)));
  assert.equal(x.Lead.perform(t, id, {do: "keep", r: -1, n: 0}), true, "auch eine verspätete Tat zählt");
  assert.equal(person().auto, false);
  run(5);
  assert.equal(person().auto, false);
  const solo = x.Lead.open({people: people(1), bots: 1}), own = () => solo.g.cast.find(p => !p.bot);
  for (let i = 0; i < 1200; i++) { x.clock.at += 250; x.Lead.tick(solo); }
  assert.equal(own().auto, false);
});

test("Bots wählen sinnvoll und schnell", () => {
  const x = load(), card = Array(13).fill(null);
  x.Rules.random = () => 0;
  assert.equal(x.Bots.field(card, [6, 6, 6, 6, 6]), 11);
  assert.deepEqual(x.Bots.hold(card, [6, 6, 6, 6, 6], 2), Array(5).fill(true));
  const began = performance.now();
  for (let i = 0; i < 20; i++) x.Bots.hold(card, [1, 2, 3, 5, 6], 2);
  assert.ok((performance.now() - began) / 20 < 20);
});

test("Bots erreichen im Schnitt 180 bis 240 Punkte", () => {
  const x = load(3);
  let total = 0;
  for (let game = 0; game < 200; game++) {
    const g = x.Rules.create([{id: 10, name: "", pet: "", bot: "oma"}]);
    while (g.phase !== "over") {
      x.Rules.roll(g, 10);
      while (g.rolls < 3) {
        const hold = x.Bots.hold(g.cast[0].card, g.dice, 3 - g.rolls);
        if (hold.every(Boolean)) break;
        x.Rules.roll(g, 10, hold.map(h => h ? "kept" : "cup"));
      }
      x.Rules.keep(g, 10);
      x.Rules.write(g, 10, x.Bots.field(g.cast[0].card, g.dice));
      x.Rules.next(g);
    }
    total += x.Rules.sums(g.cast[0].card).total;
  }
  console.log("Schnitt der Bots:", total / 200);
  assert.ok(total / 200 >= 180 && total / 200 <= 240, String(total / 200));
});

test("Bots lassen Zeit zum Zuschauen", () => {
  for (const bots of [2, 5]) {
    const x = load(bots), t = x.Lead.open({people: [], bots});
    let rolled = 0, placed = null, toss = 0, place = "", shown = 0;
    while (t.g.phase !== "over") {
      x.clock.at += 50;
      x.Lead.tick(t);
      const g = t.g, now = x.clock.at;
      if (g.toss !== toss) {
        if (placed) { assert.ok(now - placed >= 700, `Wurf ${now - placed} ms nach der Auswahl`); shown++; }
        toss = g.toss; rolled = now; placed = null;
      } else if (g.phase === "roll" && g.rolls && String(g.place) !== place) {
        assert.ok(now - rolled >= 2000, `Auswahl ${now - rolled} ms nach dem Wurf`);
        placed = now;
      }
      if (g.phase !== "roll") placed = null;
      place = String(g.place);
    }
    assert.ok(shown > 10);
  }
});

test("Stand das führende Gerät still, zählt das nicht als Untätigkeit; neu verbinden startet die Frist neu", () => {
  const x = load(9), t = x.Lead.open({people: people(2), bots: 0}), id = x.Rules.active(t.g).id, person = () => t.g.cast.find(p => p.id === id);
  const run = seconds => { for (let i = 0; i < seconds * 4; i++) { x.clock.at += 250; x.Lead.tick(t); } };
  run(1);
  x.clock.at += 120000;
  x.Lead.tick(t);
  assert.equal(person().auto, false);
  run(85);
  x.Lead.back(t, id);
  run(10);
  assert.equal(person().auto, false);
});

test("Allein ohne Bots läuft bis zum Ende", () => {
  const x = load(3), t = x.Lead.open({people: people(1), bots: 0});
  assert.equal(t.g.cast.length, 1);
  for (let i = 0; i < 2000 && t.g.phase !== "over"; i++) {
    const g = t.g, p = x.Rules.active(g);
    x.clock.at += 2000;
    if (g.phase === "roll") act(x, t, p.id, g.kept ? {do: "write", f: p.card.indexOf(null)} : g.rolls ? {do: "keep"} : {do: "roll"});
    x.Lead.tick(t);
  }
  assert.equal(t.g.phase, "over");
  assert.ok(x.Lead.valid(copy(t)));
});
