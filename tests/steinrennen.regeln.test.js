/* Spielregeln von Sternreise ohne Browser prüfen: node --test tests/*.test.js */
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const html = fs.readFileSync(path.join(__dirname, "..", "Steinrennen.html"), "utf8");
const source = html.slice(html.indexOf("const LEVELS = {"), html.indexOf("/* ---------- Anzeige ---------- */"));
const {createRules, makeStage, rehearse, softer, trend, rise} = new Function(`"use strict"; ${source}; return {createRules, makeStage, rehearse, softer, trend, rise}`)();
const R = createRules(8, "mittel"), at = (r, c) => r * 8 + c;
/* Ein Feld ohne jede Dreierlinie und ohne Quadrat, in das einzelne Steine gelegt werden. Es benutzt nur d, e und f, damit a bis c frei sind. */
const base = () => Array.from({length: 64}, (_, i) => "def"[((i >> 3) + i % 8) % 3]);
const board = (put, more = {}) => { const s = R.create(1, {goal: 1e6}); s.cells = base(); s.hay = []; for (const [c, l] of Object.entries(put)) s.cells[c] = l; return Object.assign(s, more); };
const none = cells => R.matches(cells).length === 0;

test("Das leere Testfeld enthält keine Linie", () => assert.ok(none(base())));

test("Austeilen: ohne fertige Linie, mit möglichem Zug und bei gleichem Seed gleich", () => {
  for (const level of ["leicht", "mittel", "schwer"]) for (const size of [6, 7, 8]) {
    const rules = createRules(size, level);
    for (let seed = 1; seed < 40; seed++) {
      const s = rules.create(seed, {goal: 500}); assert.ok(rules.valid(s)); assert.ok(rules.options(s.cells).length >= 3); assert.equal(s.hay.length, 2);
      assert.deepEqual(s, rules.create(seed, {goal: 500}));
    }
  }
});

test("Ein Tausch ohne Linie ändert nichts", () => {
  const s = board({}), before = structuredClone(s);
  for (const [a, b] of [[0, 1], [0, 2], [7, 8], [0, 9], [0, 0], [-1, 0], [63, 64], [1.5, 2]]) assert.equal(R.play(s, a, b).ok, false);
  assert.deepEqual(s, before);
});

test("Drei gleiche bringen 3 Punkte, vier 8, fünf 15", () => assert.deepEqual([3, 4, 5, 6].map(R.worth), [3, 8, 15, 18]));

test("Dreierlinie verschwindet und das Feld ist wieder voll", () => {
  const s = board({[at(7, 0)]: "a", [at(7, 1)]: "a", [at(6, 2)]: "a"}), r = R.play(s, at(6, 2), at(7, 2));
  assert.ok(r.ok); assert.deepEqual([...r.steps[0].groups[0].cells].sort((x, y) => x - y), [at(7, 0), at(7, 1), at(7, 2)]); assert.equal(r.steps[0].points, 3); assert.equal(r.steps[0].made.length, 0);
  assert.equal(s.score, r.points); assert.equal(s.count, 1); assert.ok(R.valid(s));
});

test("Vier in einer Linie werden zur Rakete quer dazu, am getauschten Feld", () => {
  const across = board({[at(7, 0)]: "a", [at(7, 1)]: "a", [at(6, 2)]: "a", [at(7, 3)]: "a"}), r = R.play(across, at(6, 2), at(7, 2));
  assert.deepEqual(r.steps[0].made, [{cell: at(7, 2), kind: R.COL}]); assert.equal(r.steps[0].points, 8); assert.equal(r.steps[0].cells[at(7, 2)], R.COL);
  const down = board({[at(2, 0)]: "a", [at(3, 0)]: "a", [at(4, 1)]: "a", [at(5, 0)]: "a"});
  assert.deepEqual(R.play(down, at(4, 1), at(4, 0)).steps[0].made, [{cell: at(4, 0), kind: R.ROW}]);
});

test("Ein L wird zur Bombe, ein T zum Laser, fünf in einer Linie zum Regenbogen", () => {
  const l = board({[at(5, 1)]: "a", [at(5, 2)]: "a", [at(6, 0)]: "a", [at(7, 0)]: "a", [at(4, 0)]: "a"}); // Die Ecke fehlt noch
  assert.deepEqual(R.play(l, at(4, 0), at(5, 0)).steps[0].made, [{cell: at(5, 0), kind: R.BOMB}]);
  const t = board({[at(7, 1)]: "a", [at(7, 2)]: "a", [at(7, 3)]: "a", [at(6, 2)]: "a", [at(5, 2)]: "a"}).cells, shape = R.matches(t); assert.equal(shape.length, 1); assert.deepEqual([shape[0].kind, shape[0].at, shape[0].cells.length], [R.LASER, at(7, 2), 5]);
  const five = board({[at(7, 0)]: "a", [at(7, 1)]: "a", [at(6, 2)]: "a", [at(7, 3)]: "a", [at(7, 4)]: "a"});
  assert.deepEqual(R.play(five, at(6, 2), at(7, 2)).steps[0].made, [{cell: at(7, 2), kind: R.RAINBOW}]);
});

/* Formen als Bild: # ist die Farbe a, die linke obere Ecke liegt auf Zeile 2, Spalte 2 */
const drawn = rows => { const s = board({}); rows.forEach((r, y) => [...r].forEach((l, x) => { if (l === "#") s.cells[at(2 + y, 2 + x)] = "a"; })); return R.matches(s.cells).filter(g => g.color === "a"); };
const turned = rows => [...rows[0]].map((_, x) => rows.map(r => r[x]).reverse().join(""));
test("Jede Form ergibt in jeder Drehung ihr Extra", () => {
  for (const [rows, kinds] of [[["###"], [null]], [["##", "##"], [R.COMET]], [["###", "##."], [R.COMET]], [["####"], [R.ROW, R.COL]], [["####", "##.."], [R.ROW, R.COL]], [["#..", "#..", "###"], [R.BOMB]], [["###", ".#.", ".#."], [R.LASER]], [["#...", "####", "#..."], [R.NOVA]], [["#####"], [R.RAINBOW]], [["#####", "..#..", "..#.."], [R.RAINBOW]], [[".#.", "###", ".#."], [R.NOVA]], [["####", "#...", "#...", "#..."], [R.NOVA]], [["###", "###", "###"], [R.NOVA]]]) {
    let shape = rows; for (let i = 0; i < 4; i++, shape = turned(shape)) { const found = drawn(shape); assert.equal(found.length, 1, shape.join("/")); assert.ok(kinds.includes(found[0].kind), `${shape.join("/")} ergibt ${found[0].kind}`); assert.equal(found[0].cells.length, shape.join("").replaceAll(".", "").length); }
  }
});

test("Ein Quadrat entsteht durch einen Tausch, wird gezählt und steht unter den möglichen Zügen", () => {
  const s = board({[at(6, 0)]: "a", [at(6, 1)]: "a", [at(7, 0)]: "a", [at(7, 2)]: "a"}); assert.ok(R.options(s.cells).some(o => [o.a, o.b].sort((a, b) => a - b).join() === `${at(7, 1)},${at(7, 2)}`));
  const r = R.play(s, at(7, 2), at(7, 1)); assert.deepEqual(r.steps[0].made, [{cell: at(7, 1), kind: R.COMET}]); assert.equal(r.steps[0].points, 8); assert.ok(s.forms[0] >= 1);
});

test("Ohne Extras entsteht auch aus fünf keins", () => {
  const s = board({[at(7, 0)]: "a", [at(7, 1)]: "a", [at(6, 2)]: "a", [at(7, 3)]: "a", [at(7, 4)]: "a"}, {extras: false}), r = R.play(s, at(6, 2), at(7, 2));
  assert.equal(r.steps[0].made.length, 0); assert.ok(!s.cells.some(R.isExtra));
});

const cleared = r => { const all = [], walk = b => { all.push(b.cell, ...b.cells); if (b.partner >= 0) all.push(b.partner); b.next.forEach(walk); }; r.steps[0].blasts.forEach(walk); return all; };
test("Extras treffen genau ihren Bereich, kein Feld doppelt", () => {
  const c = at(3, 3), hit = kind => { const r = R.tap(board({[c]: kind}), c), all = cleared(r); assert.equal(new Set(all).size, all.length); return all.sort((a, b) => a - b); };
  assert.deepEqual(hit(R.ROW), [24, 25, 26, 27, 28, 29, 30, 31]); assert.deepEqual(hit(R.COL), [3, 11, 19, 27, 35, 43, 51, 59]);
  assert.equal(hit(R.BOMB).length, 25); assert.equal(hit(R.LASER).length, 14); assert.equal(hit(R.NOVA).length, 28); assert.ok(hit(R.LASER).every(x => Math.abs((x >> 3) - 3) === Math.abs(x % 8 - 3))); assert.equal(R.tap(board({}), c).ok, false);
});

test("Der Komet räumt seine Nachbarn und schlägt woanders noch einmal ein", () => {
  const s = board({[at(1, 1)]: R.COMET}, {hay: [at(6, 6)]}), r = R.tap(s, at(1, 1)), b = r.steps[0].blasts[0], all = cleared(r);
  const own = [at(1, 1), at(0, 1), at(2, 1), at(1, 0), at(1, 2)]; assert.equal(b.targets.length, 1); assert.ok(!own.includes(b.targets[0])); assert.ok([...own, ...b.targets].every(c => all.includes(c))); assert.equal(new Set(all).size, all.length); assert.ok(all.length <= 10);
  const three = R.play(board({[at(3, 3)]: R.COMET, [at(3, 4)]: R.COMET}), at(3, 3), at(3, 4)).steps[0].blasts[0]; assert.equal(new Set(three.targets).size, 3);
  const carry = R.play(board({[at(3, 3)]: R.COMET, [at(3, 4)]: R.BOMB}), at(3, 3), at(3, 4)).steps[0].blasts[0]; assert.equal(carry.next[0].kind, R.BOMB); assert.equal(carry.next[0].cell, carry.targets[0]);
});

test("Der Regenbogen räumt die Farbe des getauschten Steins", () => {
  const s = board({[at(3, 3)]: R.RAINBOW, [at(3, 4)]: "a", [at(0, 0)]: "a", [at(7, 7)]: "a"}), all = cleared(R.play(s, at(3, 3), at(3, 4))).sort((a, b) => a - b);
  assert.deepEqual(all, [at(0, 0), at(3, 3), at(3, 4), at(7, 7)]);
});

test("Zwei Extras zusammen wirken stärker", () => {
  const a = at(3, 3), b = at(3, 4), size = (x, y) => { const s = board({[a]: x, [b]: y}), all = cleared(R.play(s, a, b)); assert.equal(new Set(all).size, all.length); assert.ok(R.valid(s)); return all.length; };
  assert.equal(size(R.ROW, R.COL), 15); assert.equal(size(R.ROW, R.BOMB), 39); assert.equal(size(R.BOMB, R.BOMB), 49); assert.equal(size(R.RAINBOW, R.RAINBOW), 64); assert.ok(size(R.RAINBOW, R.ROW) > 30); assert.ok(size(R.BOMB, R.RAINBOW) > 30);
});

test("Jede Kombination räumt im Schnitt mehr als jedes Extra allein", () => { // Im Schnitt, weil Kometen zufällige Ziele wählen
  const a = at(3, 3), b = at(3, 4), kinds = [R.ROW, R.COL, R.BOMB, R.LASER, R.NOVA, R.COMET, R.RAINBOW], count = r => { const all = cleared(r); assert.equal(new Set(all).size, all.length); return all.length; };
  const mean = run => { let sum = 0; for (let seed = 1; seed <= 20; seed++) sum += count(run(put => board(put, {seed}))); return sum / 20; };
  for (const x of kinds) for (const y of kinds) { const both = mean(make => { const s = make({[a]: x, [b]: y}), r = R.play(s, a, b); assert.ok(R.valid(s)); return r; }); for (const k of [x, y]) if (k !== R.RAINBOW) assert.ok(both > mean(make => R.tap(make({[a]: k}), a)), `${x}${y}: ${both}`); }
});

test("Getroffene Extras zünden mit", () => {
  const s = board({[at(3, 0)]: R.ROW, [at(3, 5)]: R.COL}), r = R.tap(s, at(3, 0)); assert.equal(r.steps[0].lit, 2); assert.equal(cleared(r).length, 15);
});

test("Energie zählt einmal extra und fällt mit seinem Stein", () => {
  const s = board({[at(7, 0)]: "a", [at(7, 1)]: "a", [at(6, 2)]: "a"}, {hay: [at(6, 2), at(2, 0)]}), stone = s.cells[at(2, 0)], r = R.play(s, at(6, 2), at(7, 2));
  assert.equal(r.steps[0].points, 3 + R.HAY); assert.equal(r.steps[0].eaten.length, 1); assert.deepEqual(r.steps[0].hay, [at(3, 0)]); assert.equal(r.steps[0].cells[at(3, 0)], stone);
});

test("Kettenrunden zählen mehr, höchstens fünffach", () => {
  let longest = 0;
  for (let seed = 1; seed < 60; seed++) { const s = createRules(8, "leicht"), st = s.create(seed, {goal: 1e6}); for (let i = 0; i < 30; i++) { if (s.stuck(st)) s.shuffle(st); const o = s.options(st.cells)[0], r = s.play(st, o.a, o.b); r.steps.forEach((x, n) => assert.equal(x.factor, Math.min(n + 1, 5))); longest = Math.max(longest, r.chain); } }
  assert.ok(longest >= 5);
});

test("Mischen: gleiche Steine, keine Linie, ein Zug möglich, Energie bleibt an seinem Stein", () => {
  for (let seed = 1; seed < 80; seed++) {
    const s = R.create(seed), before = [...s.cells], hay = s.hay.map(c => s.cells[c]), order = R.shuffle(s);
    assert.ok(none(s.cells)); assert.ok(!R.stuck(s)); assert.deepEqual([...order].sort((a, b) => a - b), [...before.keys()]); assert.deepEqual(s.hay.map(c => s.cells[c]), hay); assert.deepEqual(order.map(c => before[c]), s.cells);
  }
});

test("Auch ein Feld ohne Lösung wird spielbar", () => { const s = board({}); s.cells = s.cells.map((_, i) => "abcdef"[i % 6 > 3 ? 4 : i % 4]); R.shuffle(s); assert.ok(!R.stuck(s) && none(s.cells)); });

test("Aufholhilfe kommt dazu, und nach dem Ziel ist Schluss", () => {
  const s = board({[at(7, 0)]: "a", [at(7, 1)]: "a", [at(6, 2)]: "a"}, {goal: 5}), r = R.play(s, at(6, 2), at(7, 2), () => 4.9);
  assert.equal(r.help, 4); assert.equal(s.score, r.points); assert.ok(R.won(s)); const o = R.options(s.cells)[0]; assert.equal(R.play(s, o.a, o.b).ok, false);
});

test("Beschädigte Spielstände werden abgelehnt", () => {
  const s = R.create(5); assert.ok(R.valid(JSON.parse(JSON.stringify(s))));
  for (const bad of [null, {}, {...s, cells: s.cells.slice(1)}, {...s, cells: s.cells.with(0, "?")}, {...s, forms: undefined}, {...s, forms: [1, 2]}, {...s, forms: [0, 0, 0, 0, 0, -1]}, {...s, cells: s.cells.map(() => "a")}, {...s, score: -1}, {...s, hay: [99]}, {...s, hay: [1, 1]}, {...s, level: "schwer"}, {...s, seed: "1"}, {...s, goal: 0}]) assert.ok(!R.valid(bad));
});

test("Zehntausend Zufallszüge: das Feld bleibt immer gültig", () => {
  let r = 7; const rnd = n => (r = (r * 48271) % 2147483647) % n;
  for (const level of ["leicht", "mittel", "schwer"]) for (const size of [6, 7, 8]) {
    const rules = createRules(size, level), s = rules.create(size, {goal: 1e9});
    for (let i = 0; i < 1100; i++) {
      if (rules.stuck(s)) rules.shuffle(s);
      const extra = s.cells.findIndex(rules.isExtra), all = rules.options(s.cells), o = all[rnd(all.length)], score = s.score, m = extra >= 0 && rnd(3) === 0 ? rules.tap(s, extra) : rules.play(s, o.a, o.b);
      assert.ok(m.ok); assert.ok(m.points > 0 || m.steps[0].lit); assert.equal(s.score, score + m.points); assert.ok(rules.valid(s)); assert.ok(s.hay.every(c => rules.isStone(s.cells[c])));
      for (const step of m.steps) { assert.equal(step.moves.length, size * size); assert.equal(new Set(step.moves.map(x => x.to)).size, size * size); }
    }
  }
});

/* ---------- Level des Wegs ---------- */
/* Ein kleines Level als Bild: Leerzeichen ist ein Loch, 1 bis 3 Blöcke, s Schleim, & Kapsel, Buchstaben a bis g feste Steine */
const L = createRules(7, "leicht"), staged = (rows, goals, more = {}) => {
  const cells = [...rows.join("")], stone = l => "abcdefg".includes(l), s = L.create(3, {plan: {stage: 1, fuel: 20, goals, cells: cells.map(l => stone(l) ? null : l)}}); s.hay = [];
  cells.forEach((l, c) => { if ("abcdefg".includes(l)) s.cells[c] = l; }); return Object.assign(s, more);
};
const calmField = ["dedbcbd", "ebcdedc", "cdebcbe", "bcdedcd", "dbcbebc", "edbcdeb", "bcedbcd"], withRows = change => calmField.map((r, i) => change[i] ?? r);
const block = need => [{type: "block", need}];

test("Das leere Level-Feld ist ruhig", () => assert.equal(L.matches([...calmField.join("")]).length, 0));

test("Gruppen daneben nehmen einem Block eine Lage, ein Extra zertrümmert ihn sofort", () => {
  const wall = 5 * 7 + 3, near = staged(withRows({5: "aab3deb", 4: "dcacebc"}), block(1)); const n = L.play(near, 4 * 7 + 2, 5 * 7 + 2); assert.deepEqual(n.steps[0].chips, [{cell: wall, left: 2}]); assert.equal(n.steps[0].cells[wall], "2"); assert.equal(n.steps[0].have[0], 0);
  const bomb = staged(withRows({5: "ecb3deb", 3: "bcd*dcd"}), block(1)), b = L.tap(bomb, 3 * 7 + 3); assert.equal(b.steps[0].have[0], 1); assert.ok(L.won(bomb)); assert.ok(!bomb.cells.includes("3"));
});

test("Blöcke halten Steine auf, darunter rutscht es nur von der Seite nach", () => {
  const closed = staged(withRows({3: "2222222"}), block(7)); const under = 6 * 7; closed.cells[under] = closed.cells[under + 1] = "a"; closed.cells[5 * 7 + 2] = "a";
  const r = L.play(closed, 5 * 7 + 2, 6 * 7 + 2); assert.ok(r.ok); assert.equal(closed.cells.filter((l, c) => c > 27 && l === null).length >= 3, true); assert.ok(closed.cells.slice(21, 28).every(l => "12".includes(l))); assert.ok(closed.cells.slice(0, 21).every(l => l !== null)); assert.ok(L.valid(closed));
  const gap = staged(withRows({3: "222d222"}), block(6)); gap.cells[under] = gap.cells[under + 1] = "a"; gap.cells[5 * 7 + 2] = "a"; const g = L.play(gap, 5 * 7 + 2, 6 * 7 + 2); assert.ok(g.ok); assert.ok(gap.cells[4 * 7 + 2] !== null && gap.cells[4 * 7 + 1] === null, "Durch die Lücke kommt nur an, was schräg erreichbar ist"); assert.ok(g.steps[0].moves.some(m => m.from >= 0 && m.from % 7 !== m.to % 7), "schräg nachgerutscht");
});

test("Kapseln sind unten gerettet, Extras tun ihnen nichts", () => {
  const s = staged(withRows({5: "ed&cdeb", 6: "aabacbd"}), [{type: "pod", need: 1}]), pod = 5 * 7 + 2; s.cells[pod] = "&"; const r = L.play(s, 6 * 7 + 2, 6 * 7 + 3); assert.ok(r.ok);
  assert.ok(r.steps.some(x => x.home.length === 1)); assert.ok(L.won(s)); assert.ok(!s.cells.includes("&"));
  const hit = staged(withRows({2: "cd&bcbe", 3: "bc*edcd"}), [{type: "pod", need: 1}]); L.tap(hit, 3 * 7 + 2); assert.ok(hit.cells.includes("&"));
});

test("Schleim wächst nur, wenn man ihn nicht trifft", () => {
  const far = staged(withRows({0: "aabcbcd", 1: "edacdeb", 6: "bcedbsd"}), [{type: "slime", need: 1}]), f = L.play(far, 7 + 2, 2); assert.ok(f.ok); if (!f.steps.some(x => x.slimed)) { assert.ok(f.spread >= 0); assert.equal(far.cells.filter(l => l === "s").length, 2); assert.equal(far.goals[0].need, 2); }
  const near = staged(withRows({5: "edacdeb", 6: "aabscbd"}), [{type: "slime", need: 1}]), n = L.play(near, 5 * 7 + 2, 6 * 7 + 2); assert.ok(n.steps[0].slimed); assert.equal(n.spread, -1); assert.ok(L.won(near));
});

test("Farbfolge: nur die Farbe, die dran ist, zählt", () => {
  const rows = withRows({5: "edacdeb", 6: "aabcbcd"}), swap = [5 * 7 + 2, 6 * 7 + 2], hit = staged(rows, [{type: "code", what: "ab", need: 2}]), r = L.play(hit, ...swap); assert.equal(r.steps[0].have[0], 1); assert.ok(L.valid(hit));
  const miss = staged(rows, [{type: "code", what: "ba", need: 2}]), m = L.play(miss, ...swap); assert.equal(m.steps[0].have[0], 0);
  assert.ok(!L.valid({...hit, goals: [{type: "code", what: "a?", need: 2, have: 0}]})); assert.ok(!L.valid({...hit, goals: [{type: "code", what: "a", need: 2, have: 0}]})); assert.ok(!L.valid({...hit, goals: [{type: "color", what: "z", need: 2, have: 0}]}));
});

test("Treibstoff: jeder Zug kostet 1, Energie bringt 3 zurück, leer ist Schluss", () => {
  const rows = withRows({5: "edacdeb", 6: "aabcbcd"}), swap = [5 * 7 + 2, 6 * 7 + 2], dry = staged(rows, block(9)); let r = L.play(dry, ...swap); const eaten = m => 3 * m.steps.reduce((n, s) => n + s.eaten.length, 0); assert.equal(dry.fuel, 19 + eaten(r));
  const fed = staged(rows, block(9), {hay: [42], fuel: 1}); r = L.play(fed, ...swap); assert.ok(r.steps[0].eaten.includes(42)); assert.equal(fed.fuel, eaten(r)); assert.ok(!L.over(fed), "Mit dem letzten Tropfen noch nachgetankt");
  const s = staged(calmField, block(1), {fuel: 0}); assert.ok(L.over(s) && !L.won(s)); const o = L.options(s.cells)[0]; assert.equal(L.play(s, o.a, o.b).ok, false);
});

test("Starthilfe: Extras liegen bereit, der Treibstoff bleibt gleich", () => {
  const plan = makeStage(9, 6), R = createRules(plan.size, plan.level); for (const gifts of [0, 1, 4]) { const s = R.create(12, {plan: {...plan, gifts}}); assert.equal(s.cells.filter(R.isExtra).length, gifts); assert.equal(s.fuel, plan.fuel); assert.ok(R.valid(s)); }
});

test("Kometen suchen ihr Ziel zufällig, die Aufgaben spielen keine Rolle", () => {
  const seen = new Set(); for (let seed = 1; seed <= 60; seed++) { const at = goals => { const s = staged(withRows({3: "bcd%dcd", 6: "bcedb3d"}), goals); s.seed = seed; return L.tap(s, 3 * 7 + 3).steps[0].blasts[0].targets; }; const a = at(block(1)); assert.deepEqual(a, at([{type: "color", what: "a", need: 9}])); seen.add(a[0]); }
  assert.ok(seen.size > 20, `nur ${seen.size} verschiedene Ziele`);
});

test("Jedes fünfte Level ist schwer, jedes zehnte sehr schwer", () => {
  for (let stage = 1; stage <= 40; stage++) assert.equal(makeStage(3, stage).hard, stage % 10 === 0 ? 2 : stage % 5 === 0 ? 1 : 0, `Stufe ${stage}`);
  /* Anteil der Probespiele, die mit dem Treibstoff des Levels gelingen */
  const rate = (stages, tries) => { let won = 0, all = 0; for (const base of [21, 22, 23, 24]) for (const stage of stages) { const p = softer(makeStage(base, stage), tries); for (let i = 0; i < 8; i++, all++) { const n = rehearse(p, 500 + i, 45); won += n > 0 && n <= p.fuel; } } return won / all; };
  const usual = rate([9, 18, 27, 36], 0), hard = rate([15, 25, 35, 45], 0), top = rate([10, 20, 30, 40], 0), helped = rate([10, 20, 30, 40], 4), all = [usual, hard, top, helped].map(n => n.toFixed(2)).join(" ");
  assert.ok(usual > hard + .1 && hard > top + .05, all); assert.ok(helped > top + .08 && helped < usual, `Hilfe macht sehr schwere Level etwas leichter, aber nicht leicht: ${all}`);
});

test("Die Grundschwierigkeit ist eine Welle, die immer weiter steigt", () => {
  for (let s = 1; s < 1000; s++) { assert.ok(trend(s + 1) > trend(s)); assert.ok(rise(s + 5) > rise(s), `Stufe ${s + 5} liegt höher als Stufe ${s}`); assert.ok(rise(s) >= 0); }
  for (let s = 15; s < 500; s += 5) { assert.ok(rise(s) > rise(s - 1) && rise(s - 1) > rise(s - 2), "Zum schweren Level steigt sie an"); assert.ok(rise(s) > rise(s + 1) && rise(s + 1) > rise(s + 2), "Danach fällt sie ab"); }
  /* Normale Level in Tal und Anstieg der Welle: Anteil der Probespiele, die mit dem Treibstoff des Levels gelingen */
  const rate = stages => { let won = 0, all = 0; for (const base of [31, 32, 33]) for (const stage of stages) { const p = makeStage(base, stage); for (let i = 0; i < 6; i++, all++) { const n = rehearse(p, 700 + i, 60); won += n > 0 && n <= p.fuel; } } return won / all; };
  const [start, low, late, high] = [[1, 2, 3, 4], [102, 103, 107, 108], [101, 104, 106, 109], [301, 304, 306, 309]].map(rate), all = [start, low, late, high].map(n => n.toFixed(2)).join(" "); assert.ok(start > .85 && start > low + .08 && low > late + .05 && start > late + .25 && late > .25 && high > .1, all);
});

test("Jeder verlorene Versuch macht das Level leichter, schwere nur in kleinen Schritten", () => {
  const thick = p => p.cells.reduce((n, l) => n + (+l || (l === "s" || l === "&" ? 1 : 0)), 0), share = [[], [], []];
  for (const base of [4, 5]) for (let stage = 1; stage <= 40; stage++) {
    const plan = makeStage(base, stage), kept = JSON.stringify(plan), R = createRules(plan.size, plan.level); assert.equal(softer(plan, 0), plan); let last = plan;
    for (let tries = 1; tries <= 12; tries++) {
      const p = softer(plan, tries), at = `Stufe ${stage}, Versuch ${tries + 1}`; assert.deepEqual(p, softer(plan, tries)); assert.equal(p.fuel, plan.fuel, "Der Treibstoff bleibt"); assert.equal(p.goals.length, plan.goals.length);
      const steps = [thick(last) - thick(p), (p.gifts || 0) - (last.gifts || 0), ...p.goals.map((g, i) => last.goals[i].need - g.need)]; assert.ok(steps.every(n => n >= 0) && (steps.some(n => n > 0) || tries > 8 && last.gifts === 8 && last.goals.every(g => g.need === 1)), `${at}: ${steps}`);
      p.cells.forEach((l, c) => { const old = last.cells[c]; assert.ok(l === old || l === null && old !== " " || +l < +old, "Es kommt kein Hindernis dazu"); });
      p.goals.forEach((g, i) => { assert.ok(g.need > 0); if (g.type === "code") assert.ok(plan.goals[i].what.startsWith(g.what) && g.what.length === g.need); if (g.type === "score") assert.equal(g.need % 10, 0); const l = {block: l => +l > 0, slime: l => l === "s", pod: l => l === "&"}[g.type]; if (l) assert.equal(g.need, p.cells.filter(l).length); });
      let s = null; for (let seed = tries; !s && seed < tries + 200; seed += 20) s = R.create(seed, {plan: p}); assert.ok(s && R.valid(JSON.parse(JSON.stringify(s))) && !R.won(s), at); assert.equal(s.cells.filter(R.isExtra).length, p.gifts); last = p;
      if (tries === 3) for (const [i, g] of p.goals.entries()) if (plan.goals[i].need >= 12) share[plan.hard].push(1 - g.need / plan.goals[i].need);
    }
    assert.ok(softer(plan, 500).goals.every(g => g.need > 0)); assert.equal(JSON.stringify(plan), kept, "Das Level selbst bleibt unverändert");
  }
  const [a, b, c] = share.map(l => l.reduce((x, y) => x + y, 0) / l.length); assert.ok(a > b + .05 && b > c + .02 && c > .05, `Nach drei Fehlversuchen fallen weg: ${a} ${b} ${c}`);
});

/* Nach jedem Zug: nichts schwebt, Blöcke bleiben an ihrem Platz, die Wege passen zueinander */
function sound(R, before, r) {
  let cells = before; const size = R.SIZE, hole = l => l === " ";
  for (const step of r.steps) {
    const next = step.cells; next.forEach((l, c) => { assert.equal(hole(l), hole(cells[c])); if (R.isWall(l) && cells[c] !== l) assert.ok(+cells[c] > +l, "Blöcke bewegen sich nicht"); });
    next.forEach((l, c) => { if (l !== null) return; let a = c - size; while (a >= 0 && hole(next[a])) a -= size; assert.ok(a >= 0, "Oben ist immer aufgefüllt"); assert.ok(!R.loose(next[a]), "Nichts schwebt"); });
    assert.equal(new Set(step.moves.map(m => m.to)).size, step.moves.length); assert.equal(step.moves.length, next.filter(l => l !== null && !hole(l)).length);
    const busy = {}; for (const m of step.moves) { let old = -1; for (const p of m.path) { assert.ok(p.at > p.start && p.start >= old); old = p.at; (busy[p.cell] ??= []).push(p.at); } if (m.path.length) assert.equal(m.path.at(-1).cell, m.to); }
    for (const list of Object.values(busy)) assert.equal(new Set(list).size, list.length, "Zwei Steine nie gleichzeitig auf einem Feld"); cells = next;
  }
}

test("Generator: gleiche Zahlen ergeben dasselbe Level, jedes ist gültig und zu schaffen", () => {
  const types = new Set(), sizes = new Set();
  for (const base of [1, -99]) for (const stage of base > 0 ? [1, 2, 3, 4, 5, 6, 7, 8, 13] : [9, 20, 33, 47]) {
    const plan = makeStage(base, stage); if (stage % 4 === 1) assert.deepEqual(plan, makeStage(base, stage)); const R = createRules(plan.size, plan.level); plan.goals.forEach(g => { types.add(g.type); assert.ok(g.need > 0); }); sizes.add(plan.cells.filter(l => l !== " ").length);
    assert.ok(plan.fuel >= 8 && plan.fuel <= 45); let won = 0; for (let i = 0; i < 8; i++) { const n = rehearse(plan, 1000 + i, 90); won += n > 0 && n <= plan.fuel + 10; } assert.ok(won >= 3, `Stufe ${stage}: nur ${won} von 8`);
    const s = R.create(stage, {plan}); assert.ok(R.valid(JSON.parse(JSON.stringify(s)))); assert.ok(!R.won(s));
  }
  assert.equal(types.size, 8, "Alle Aufgaben kommen vor"); assert.ok(sizes.size > 6, "Verschiedene Feldformen");
});

test("Zufallszüge in Leveln: das Feld bleibt immer gültig", () => {
  let r = 11; const rnd = n => (r = (r * 48271) % 2147483647) % n; let moves = 0;
  for (let stage = 1; stage <= 40; stage++) {
    const plan = makeStage(5, stage), R = createRules(plan.size, plan.level), s = R.create(stage, {plan: {...plan, fuel: 60}});
    while (!R.over(s)) {
      if (R.stuck(s)) { const kept = s.cells.map(l => R.isWall(l) || l === "&" || l === null || l === " " ? l : "?"); R.shuffle(s); assert.deepEqual(s.cells.map(l => R.isWall(l) || l === "&" || l === null || l === " " ? l : "?"), kept); }
      const extra = s.cells.findIndex(R.isExtra), all = R.options(s.cells), o = all[rnd(all.length || 1)], before = [...s.cells], m = extra >= 0 && (!o || rnd(3) === 0) ? R.tap(s, extra) : R.play(s, o.a, o.b); assert.ok(m.ok); if (m.steps.length) sound(R, before, m); assert.ok(R.valid(s)); moves++;
      s.goals.forEach(g => assert.ok(g.have <= g.need)); if (s.goals.some(g => g.type === "slime")) { const g = s.goals.find(g => g.type === "slime"); assert.equal(g.need - g.have, s.cells.filter(l => l === "s").length); }
      for (const g of s.goals) if (g.type === "block") assert.equal(g.need - g.have, s.cells.filter(l => "123".includes(l ?? "?")).length); else if (g.type === "pod") assert.equal(g.need - g.have, s.cells.filter(l => l === "&").length);
    }
  }
  assert.ok(moves > 500);
});

test("Gekauftes Extra ersetzt einen Stein: kein Zug, keine Punkte, die Energie ist weg", () => {
  const s = board({}, {hay: [at(3, 3), at(0, 0)]}); assert.ok(R.put(s, at(3, 3), R.BOMB)); assert.equal(s.cells[at(3, 3)], R.BOMB); assert.deepEqual(s.hay, [at(0, 0)]);
  assert.deepEqual([s.score, s.count, s.bought], [0, 0, 1]); assert.ok(R.valid(s));
  const before = structuredClone(s); for (const [c, k] of [[at(3, 3), R.ROW], [-1, R.ROW], [64, R.ROW], [1.5, R.ROW], [0, "a"], [0, "1"], [0, ""]]) assert.equal(R.put(s, c, k), false); assert.deepEqual(s, before);
});

test("Gekaufte Extras gibt es nur, wenn Extras erlaubt sind und das Spiel noch läuft", () => {
  assert.equal(R.put(board({}, {extras: false}), 0, R.BOMB), false); assert.equal(R.put(board({}, {goal: 10, score: 10}), 0, R.BOMB), false);
});

test("Am Ende zünden alle übrigen Extras, auch Ketten, und danach ist keins mehr da", () => {
  for (let seed = 1; seed < 30; seed++) {
    const s = R.create(seed, {goal: 100}); s.score = 100; s.count = 7; s.top = 3; s.cells[at(1, 1)] = R.BOMB; s.cells[at(5, 6)] = R.ROW; s.cells[at(6, 2)] = R.RAINBOW; s.cells[at(4, 4)] = R.NOVA; s.hay = s.hay.filter(c => !R.isExtra(s.cells[c]));
    const r = R.finale(s); assert.ok(r.ok); assert.ok(r.points > 0); assert.equal(s.score, 100 + r.points); assert.deepEqual([s.count, s.top], [7, 3]); assert.equal(s.cells.some(R.isExtra), false); assert.ok(R.valid(s)); assert.equal(R.finale(s).ok, false);
  }
});

test("Vor dem Ende und ohne Extras passiert beim Schlusszünden nichts", () => {
  for (const s of [board({0: "*"}), board({}, {goal: 5, score: 5})]) { const before = structuredClone(s); assert.equal(R.finale(s).ok, false); assert.deepEqual(s, before); }
});

test("Schlusszünden im Level: Aufgaben zählen mit, ein leerer Tank kann noch zum Sieg führen", () => {
  let turned = 0, more = 0, ended = 0;
  for (let stage = 1; stage < 60; stage++) {
    const plan = makeStage(7, stage), rules = createRules(plan.size, plan.level), s = rules.create(stage, {plan}), free = s.cells.flatMap((c, i) => rules.isStone(c) ? [i] : []); s.fuel = 0; for (const c of [free[3], free[free.length >> 1], free[free.length - 4]]) s.cells[c] = rules.BOMB; s.hay = s.hay.filter(c => rules.isStone(s.cells[c]));
    assert.ok(rules.over(s)); const have = s.goals.map(g => g.have), r = rules.finale(s); assert.ok(r.ok); assert.ok(rules.valid(s), `Stufe ${stage}`); assert.ok(s.goals.every((g, i) => g.have >= have[i])); if (rules.won(s)) turned++; else if (s.fuel) more++; else ended++;
  }
  assert.ok(ended > 0); assert.ok(turned + more > 0);
});

test("Längste Reihe: die größte Gruppe mit ihrer Farbe", () => {
  const s = board({[at(7, 0)]: "a", [at(7, 1)]: "a", [at(6, 2)]: "a", [at(7, 3)]: "a", [at(7, 4)]: "a"}); R.play(s, at(6, 2), at(7, 2)); assert.ok(s.long >= 5); if (s.long === 5) assert.equal(s.hue, "a"); const long = s.long;
  const o = R.options(s.cells).find(o => o.size === 3) || R.options(s.cells)[0]; R.play(s, o.a, o.b); assert.ok(s.long >= long); assert.equal(R.valid({...s, long: -1}), false); assert.equal(R.valid({...s, bought: "x"}), false);
});

test("Freies Spiel: lange Ketten, viele Extras, immer gültig und bei gleichem Seed gleich", () => {
  const run = wild => { let chain = 0, lit = 0, n = 0; for (let seed = 1; seed < 9; seed++) { const s = R.create(seed, {goal: 1e6, ...wild && {wild}}), twin = wild && structuredClone(s); for (let i = 0; i < 20; i++) { const all = R.options(s.cells), o = all[(i * 7 + seed) % all.length], r = R.play(s, o.a, o.b); assert.ok(R.valid(s)); if (twin) { R.play(twin, o.a, o.b); assert.deepEqual(twin, s); } chain += r.chain; lit += r.steps.reduce((a, x) => a + x.lit, 0); n++; if (R.stuck(s)) break; } } return [chain / n, lit / n]; };
  const [chain, lit] = run(true), [before, few] = run(false); assert.ok(chain > 3 && chain > before * 2, `Kette ${chain} statt ${before}`); assert.ok(lit > few * 3, `Extras ${lit} statt ${few}`);
  const s = R.create(4, {goal: 1e6}); assert.equal(s.wild, undefined); assert.equal(R.valid({...s, wild: 1}), false); assert.equal(R.valid({...s, spare: -1}), false);
});

test("Level geschafft: Jeder übrige Treibstoff wird zu einem zufälligen Extra, dann zünden alle", () => {
  const seen = {}, won = more => { const s = staged(calmField, block(1), more); s.goals[0].have = 1; return s; };
  for (let seed = 1; seed < 200; seed++) {
    const s = won({fuel: 5, seed, hay: [3]}), score = s.score, before = [...s.cells], gifts = L.salute(s); assert.equal(gifts.length, 5); assert.equal(new Set(gifts.map(g => g.cell)).size, 5); assert.ok(gifts.every(g => s.cells[g.cell] === g.kind && L.isStone(before[g.cell]) && g.cell !== 3)); assert.deepEqual([s.fuel, s.spare], [0, 5]); assert.ok(L.valid(s));
    for (const g of gifts) seen[g.kind] = (seen[g.kind] || 0) + 1; assert.deepEqual(L.salute(s), []); const r = L.finale(s); assert.ok(r.ok && r.done && r.points > 0); assert.equal(s.score, score + r.points); assert.equal(s.fuel, 0, "Nach dem Sieg wird nicht mehr getankt"); assert.ok(L.won(s) && L.over(s) && !s.cells.some(L.isExtra)); assert.equal(L.finale(s).ok, false);
  }
  assert.equal(Object.keys(seen).length, 7); assert.ok(seen[L.ROW] > seen[L.BOMB] && seen[L.BOMB] > seen[L.NOVA] && seen[L.NOVA] > seen[L.RAINBOW], "Je stärker, desto seltener");
  for (const s of [staged(calmField, block(1)), won({fuel: 0}), won({extras: false}), board({}, {goal: 5, score: 9})]) { const old = structuredClone(s); assert.deepEqual((s.goals ? L : R).salute(s), []); assert.deepEqual(s, old); }
  const many = won({fuel: 300}); assert.ok(L.salute(many).length <= 49); assert.ok(L.valid(many));
});
