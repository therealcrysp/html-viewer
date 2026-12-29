/* Spielregeln von Sternreise ohne Browser prüfen: node --test tests/*.test.js. Der Levelgenerator hat eigene Dateien, damit alles gleichzeitig laufen kann. */
const test = require("node:test"), assert = require("node:assert/strict"), {rulesOf} = require("./laden.js");
const {createRules} = rulesOf("sternreise", "createRules");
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

test("Ein L wird zur Bombe, ein T zum Laser, fünf in einer Linie zum Pulsar", () => {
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

test("Der Pulsar räumt die Farbe des getauschten Steins", () => {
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
  for (const bad of [null, {}, {...s, cells: s.cells.slice(1)}, {...s, cells: s.cells.with(0, "?")}, {...s, forms: undefined}, {...s, forms: [1, 2]}, {...s, forms: [0, 0, 0, 0, 0, -1]}, {...s, cells: s.cells.map(() => "a")}, {...s, score: -1}, {...s, hay: [99]}, {...s, hay: [1, 1]}, {...s, level: "schwer"}, {...s, seed: "1"}, {...s, goal: -1}]) assert.ok(!R.valid(bad));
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
  const wall = 5 * 7 + 3, near = staged(withRows({5: "aab3deb", 4: "dcacebc"}), block(1)); const n = L.play(near, 4 * 7 + 2, 5 * 7 + 2); assert.deepEqual(n.steps[0].chips, [{cell: wall, left: "2"}]); assert.equal(n.steps[0].cells[wall], "2"); assert.equal(n.steps[0].have[0], 0);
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

test("Jeder Schleim, der noch da ist, vermehrt sich nach jedem Zug", () => {
  const far = staged(withRows({0: "aabcbcd", 1: "edacdeb", 6: "bcedbsd"}), [{type: "slime", need: 1}]), f = L.play(far, 7 + 2, 2); assert.ok(f.ok); assert.equal(f.spread.length, 1); assert.equal(far.cells.filter(l => l === "s").length, 2); assert.equal(far.goals[0].need, 2);
  const two = staged(withRows({0: "aabcbcd", 1: "edacdeb", 4: "scdbeas", 6: "bcedbad"}), [{type: "slime", need: 2}]), t = L.play(two, 7 + 2, 2), left = two.goals[0].need - two.goals[0].have; assert.equal(t.spread.length, 2, "Jeder für sich"); assert.equal(two.cells.filter(l => l === "s").length, left);
  const near = staged(withRows({5: "edacdeb", 6: "aabscbd"}), [{type: "slime", need: 1}]), n = L.play(near, 5 * 7 + 2, 6 * 7 + 2); assert.deepEqual(n.spread, []); assert.ok(L.won(near));
});

test("Farbfolge: nur die Farbe, die dran ist, zählt", () => {
  const rows = withRows({5: "edacdeb", 6: "aabcbcd"}), swap = [5 * 7 + 2, 6 * 7 + 2], hit = staged(rows, [{type: "code", what: "ab", need: 2}]), r = L.play(hit, ...swap); assert.equal(r.steps[0].have[0], 1); assert.ok(L.valid(hit));
  const miss = staged(rows, [{type: "code", what: "ba", need: 2}]), m = L.play(miss, ...swap); assert.equal(m.steps[0].have[0], 0);
  assert.ok(!L.valid({...hit, goals: [{type: "code", what: "a?", need: 2, have: 0}]})); assert.ok(!L.valid({...hit, goals: [{type: "code", what: "a", need: 2, have: 0}]})); assert.ok(!L.valid({...hit, goals: [{type: "color", what: "z", need: 2, have: 0}]}));
});

test("Treibstoff: jeder Zug kostet 1, Energie bringt 3 dazu, leer ist Schluss", () => {
  const rows = withRows({5: "edacdeb", 6: "aabcbcd"}), swap = [5 * 7 + 2, 6 * 7 + 2], dry = staged(rows, block(9)); let r = L.play(dry, ...swap); const eaten = m => 3 * m.steps.reduce((n, s) => n + s.eaten.length, 0); assert.equal(dry.fuel, 19 + eaten(r));
  const fed = staged(rows, block(9), {hay: [42], fuel: 1}); r = L.play(fed, ...swap); assert.ok(r.steps[0].eaten.includes(42)); assert.equal(fed.fuel, eaten(r)); assert.ok(!L.over(fed), "Mit dem letzten Tropfen noch nachgetankt");
  const s = staged(calmField, block(1), {fuel: 0}); assert.ok(L.over(s) && !L.won(s)); const o = L.options(s.cells)[0]; assert.equal(L.play(s, o.a, o.b).ok, false);
});

test("Kometen suchen ihr Ziel zufällig, die Aufgaben spielen keine Rolle", () => {
  const seen = new Set(); for (let seed = 1; seed <= 60; seed++) { const at = goals => { const s = staged(withRows({3: "bcd%dcd", 6: "bcedb3d"}), goals); s.seed = seed; return L.tap(s, 3 * 7 + 3).steps[0].blasts[0].targets; }; const a = at(block(1)); assert.deepEqual(a, at([{type: "color", what: "a", need: 9}])); seen.add(a[0]); }
  assert.ok(seen.size > 20, `nur ${seen.size} verschiedene Ziele`);
});

test("Gekauftes Extra ersetzt einen Stein: ein Zug, keine Punkte, die Energie ist weg", () => {
  const s = board({}, {hay: [at(3, 3), at(0, 0)]}); assert.ok(R.put(s, at(3, 3), R.BOMB)); assert.equal(s.cells[at(3, 3)], R.BOMB); assert.deepEqual(s.hay, [at(0, 0)]);
  assert.deepEqual([s.score, s.count, s.bought], [0, 1, 1]); assert.ok(R.valid(s));
  const before = structuredClone(s); for (const [c, k] of [[at(3, 3), R.ROW], [-1, R.ROW], [64, R.ROW], [1.5, R.ROW], [0, "a"], [0, "1"], [0, ""]]) assert.equal(R.put(s, c, k), false); assert.deepEqual(s, before);
});

test("Der letzte Treibstoff für ein Extra: Es zündet noch, danach ist gewonnen oder verloren", () => {
  for (const [need, won] of [[1, true], [500, false]]) {
    const s = staged(calmField, [{type: "score", need}], {fuel: 1, hay: []}); assert.ok(L.put(s, 24, L.BOMB)); assert.equal(s.fuel, 0); assert.ok(L.over(s)); assert.equal(L.put(s, 0, L.BOMB), false, "Ohne Treibstoff geht keins mehr"); assert.ok(L.finale(s).ok); assert.equal(L.won(s), won); assert.ok(s.fuel || L.over(s));
  }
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

test("Längste Reihe: die größte Gruppe mit ihrer Farbe", () => {
  const s = board({[at(7, 0)]: "a", [at(7, 1)]: "a", [at(6, 2)]: "a", [at(7, 3)]: "a", [at(7, 4)]: "a"}); R.play(s, at(6, 2), at(7, 2)); assert.ok(s.long >= 5); if (s.long === 5) assert.equal(s.hue, "a"); const long = s.long;
  const o = R.options(s.cells).find(o => o.size === 3) || R.options(s.cells)[0]; R.play(s, o.a, o.b); assert.ok(s.long >= long); assert.equal(R.valid({...s, long: -1}), false); assert.equal(R.valid({...s, bought: "x"}), false);
});

test("Freies Spiel: mehr Ketten und Extras als sonst, aber nicht zu viele, immer gültig und bei gleichem Seed gleich", () => {
  const run = wild => { let chain = 0, lit = 0, n = 0; for (let seed = 1; seed < 9; seed++) { const s = R.create(seed, {goal: 1e6, ...wild && {wild}}), twin = wild && structuredClone(s); for (let i = 0; i < 20; i++) { const all = R.options(s.cells), o = all[(i * 7 + seed) % all.length], r = R.play(s, o.a, o.b); assert.ok(R.valid(s)); if (twin) { R.play(twin, o.a, o.b); assert.deepEqual(twin, s); } chain += r.chain; lit += r.steps.reduce((a, x) => a + x.lit, 0); n++; if (R.stuck(s)) break; } } return [chain / n, lit / n]; };
  const [chain, lit] = run(true), [before, few] = run(false); assert.ok(chain > before * 1.3 && chain < before * 2.5, `Kette ${chain} statt ${before}`); assert.ok(lit > few * 2 && lit < few * 8, `Extras ${lit} statt ${few}`);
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

/* ---------- Besondere Steine ---------- */
/* Unten links entsteht mit diesem Zug eine Dreiergruppe aus a. more: was in der untersten Reihe daneben liegt */
const corner = (more = "dbcd", change = {}, goals = [{type: "score", need: 9999}], rest = {}) => staged(withRows({5: "edacdeb", 6: `aae${more}`, ...change}), goals, rest), shut = s => L.play(s, 5 * 7 + 2, 6 * 7 + 2), low = c => 6 * 7 + c;

test("Eingefrorene Steine stecken fest und tauen beim ersten Treffer nur auf", () => {
  const s = staged(withRows({5: "edacdeb", 6: "aAedbcd"}), [{type: "frost", need: 1}, {type: "color", what: "a", need: 9}]); assert.ok(!L.loose("A") && L.stays("A") && !L.isStone("A")); assert.equal(L.put(s, low(1), "*"), false);
  const [step] = shut(s).steps; assert.deepEqual(step.groups[0].cells.sort(), [low(0), low(1), low(2)]); assert.deepEqual(step.thaws, [low(1)]); assert.equal(step.cells[low(1)], "a", "Der Stein bleibt liegen"); assert.deepEqual(step.have, [1, 3]);
  const held = corner("dbcd", {3: "Bcdedcd"}); const [h] = shut(held).steps; assert.equal(h.cells[21], "B", "Eis fällt nicht"); assert.deepEqual(h.moves.find(m => m.from === 21).path, []);
  const bomb = staged(withRows({3: "bcD*Dcd"}), [{type: "frost", need: 2}]), b = L.tap(bomb, 24).steps[0]; assert.deepEqual(b.thaws.sort(), [23, 25]); assert.ok(L.won(bomb)); assert.equal(b.cells.filter(l => l === "D").length, 0);
});

test("Kraftfelder halten alles aus, bis der letzte Generator steht", () => {
  const s = corner("v==d", {}, [{type: "core", need: 1}]), first = shut(s).steps[0]; assert.deepEqual(first.chips, [{cell: low(3), left: "u"}]); assert.equal(first.have[0], 0); assert.deepEqual(first.cells.slice(low(3), low(6)), ["u", "=", "="]);
  const t = corner("u==d", {}, [{type: "core", need: 1}]), last = shut(t).steps[0]; assert.deepEqual(last.chips.map(x => x.cell), [low(3), low(4), low(5)]); assert.ok(L.won(t)); assert.ok(!last.cells.includes("=") && !last.cells.includes("u"));
  const two = corner("u==u"); assert.ok(shut(two).steps[0].cells.includes("="), "Der zweite läuft noch");
  const bomb = staged(withRows({3: "bc=*=cd", 0: "vedbcbv"}), block(1)); L.tap(bomb, 24); assert.equal(bomb.cells.filter(l => l === "=").length, 2, "Auch eine Bombe richtet nichts aus");
  const hit = staged(withRows({3: "b=v*dcd"}), block(1)); L.tap(hit, 24); assert.ok(!hit.cells.includes("v") && !hit.cells.includes("="), "Ein Extra schaltet einen Generator sofort aus");
});

test("Sternenstaub sammelt man nur ein, wo etwas verschwindet", () => {
  const s = corner("dbcd", {}, [{type: "dust", need: 3}], {dust: [low(0), low(2), low(6)]}), [step] = shut(s).steps; assert.deepEqual(step.swept, [low(0), low(2)]); assert.equal(step.have[0], 2); assert.equal(s.dust.length, 3 - s.goals[0].have);
  const wall = corner("1bcd", {}, [{type: "dust", need: 1}], {dust: [low(3)]}); shut(wall); assert.ok(L.won(wall), "Auch unter einem Block");
});

test("Wurmlöcher: Was unten hineinfällt, kommt am Ausgang heraus", () => {
  /* Oben und unten getrennt. Links oben geht es nach rechts unten, rechts oben nach links unten. Unten rechts entsteht eine Dreiergruppe aus a. */
  const warps = [[14, 34], [20, 28]], s = staged(["dedbcbd", "ebcdedc", "&debcbe", "       ", "dbcbebc", "edbcdea", "bcecaad"], [{type: "pod", need: 1}], {warps}), over = s.cells[7], [step] = L.play(s, 5 * 7 + 6, 6 * 7 + 6).steps;
  const pod = step.moves.find(m => m.from === 14); assert.equal(pod.to, 34); assert.ok(pod.path.some(p => p.warp && p.cell === 34 && p.at - p.start === 2)); assert.equal(step.cells[34], "&"); assert.equal(step.cells[14], over, "Darüber rutscht es nach");
  assert.equal(L.lowest(s.cells, 14, warps), false, "Ein Eingang ist nie das Ende"); assert.equal(L.above(s.cells, 34, warps), 14); assert.equal(L.below(s.cells, 14, warps), 34);
});

test("Ein Prisma passt zu jeder Farbe, auch zu zweien auf einmal", () => {
  const s = staged(withRows({5: "edacdeb", 6: "awedbcd"}), [{type: "color", what: "a", need: 3}]); assert.ok(L.options(s.cells).some(o => o.a === 37 && o.b === low(2))); assert.equal(shut(s).steps[0].have[0], 3);
  const row = l => L.matches([...withRows({6: l}).join("")]).filter(g => g.cells.some(c => c >= low(0))).map(g => [g.color, g.cells.length]).sort(); assert.deepEqual(row("bbwaacd"), [["a", 3], ["b", 3]]); assert.deepEqual(row("aawadcd"), [["a", 4]]); assert.deepEqual(row("cwadbcd"), []);
});

test("Magma sinkt mit jedem Zug, zerstört, was darunter liegt, und lässt sich lenken", () => {
  const top = {0: "dedmcbd"}, s = corner("dbcd", top), r = shut(s), sunk = r.steps.find(x => x.sunk); assert.deepEqual(sunk.sunk, [{from: 3, to: 10}]); assert.equal(sunk.cells[10], "m"); assert.notEqual(sunk.cells[3], null); assert.equal(sunk.points, 1);
  const side = staged(withRows(top), block(1)), m = L.play(side, 3, 4); assert.ok(m.ok, "Zur Seite geht es immer"); assert.equal(side.fuel, 19); assert.deepEqual(m.steps.find(x => x.sunk).sunk, [{from: 4, to: 11}]);
  const end = corner("dbcm"), out = shut(end).steps.find(x => x.sunk); assert.deepEqual(out.sunk, [{from: low(6), to: -1}]); assert.ok(!end.cells.includes("m"), "Unten verglüht er");
  const wall = corner("dbcd", {2: "cdemcbe", 3: "bcd2dcd"}, block(1)); shut(wall); assert.ok(L.won(wall), "Er schmilzt auch dicke Blöcke");
  for (const l of ["=", "&", "r"]) { const held = corner("dbcd", {2: "cdemcbe", 3: `bcd${l}dcd`, 0: "uedbcbd"}); assert.ok(!shut(held).steps.some(x => x.sunk), `Auf ${l} bleibt er liegen`); }
  const bomb = corner("dbcd", {2: "cdemcbe", 3: "bcd*dcd"}), b = shut(bomb).steps; assert.ok(b.some(x => x.blasts.some(y => y.kind === "*"))); assert.ok(!bomb.cells.includes("m") && !bomb.cells.includes("*"));
});

test("Der Frostling braucht drei Treffer, springt nach jedem Zug weiter und lässt Eis zurück", () => {
  const goals = [{type: "imp", need: 3}], s = corner("rbcd", {}, goals), r = shut(s); assert.deepEqual(r.steps[0].chips, [{cell: low(3), left: "q"}]); assert.equal(r.steps[0].have[0], 1); if (r.steps.length === 1) { const [l] = r.leaps; assert.equal(l.from, low(3)); assert.equal(s.cells[l.to], "q"); assert.match(s.cells[l.from], /[A-G]/); assert.ok(Math.abs((l.to / 7 | 0) - 6) + Math.abs(l.to % 7 - 3) > 2); }
  const bomb = staged(withRows({3: "bcr*dcd"}), goals); assert.equal(L.tap(bomb, 24).steps[0].cells.filter(l => l === "q").length, 1, "Auch ein Extra nimmt nur ein Leben");
  const weak = corner("pbcd", {}, [{type: "imp", need: 1}]), end = shut(weak); assert.ok(L.won(weak)); assert.deepEqual(end.leaps, []); assert.ok(!weak.cells.includes("p"));
  let jumped = 0; const calm = corner("dbcd", {0: "dedrcbd"}); for (let i = 0; i < 6; i++) { const o = L.options(calm.cells).find(o => o.size); if (!o) break; const n = L.play(calm, o.a, o.b); jumped++; assert.equal(n.leaps.length, 1, "Auch ohne Treffer springt er nach jedem Zug"); assert.ok(L.valid(calm)); } assert.ok(jumped > 1);
  const cold = corner("rbcd", {0: "DEDBCBD", 1: "EBCdedc"}, goals), last = shut(cold); if (last.leaps.length) assert.equal(last.leaps[0].cold, false, "Mehr als zehn Eissteine kommen nicht dazu");
});

test("Schwerkraft: Alles fällt nur in eine Richtung, und der Nachschub kommt von der anderen Seite", () => {
  for (const [pull, [dx, dy]] of Object.entries({1: [0, -1], 2: [-1, 0], 3: [1, 0]})) {
    const turn = L.tilt(+pull); for (let c = 0; c < 49; c++) assert.equal(turn(turn(c)), c);
    const s = L.create(+pull * 11, {plan: {stage: 20, fuel: 60, pull: +pull, cells: Array(49).fill(null).with(24, " ").with(17, "2").with(30, "o"), goals: [{type: "score", need: 1e6}]}}); assert.ok(L.valid(s)); assert.equal(s.pull, +pull); let fell = 0;
    for (let i = 0; i < 12; i++) {
      const o = L.options(s.cells).find(o => o.size); if (!o) break; const r = L.play(s, o.a, o.b); assert.ok(r.ok); assert.ok(L.valid(s)); assert.ok(!s.cells.includes(null) || s.cells.includes("2") || s.cells.some(l => /[A-G]/.test(l || "")));
      for (const {from, path} of r.steps.flatMap(x => x.moves)) for (let j = 0, old = from; j < path.length; old = path[j++].cell) { const {cell} = path[j], x = cell % 7, y = cell / 7 | 0; if (old < 0) assert.ok(x - dx < 0 || x - dx > 6 || y - dy < 0 || y - dy > 6, "Neues kommt vom Rand"); else { fell++; assert.ok((x - old % 7) * dx + (y - (old / 7 | 0)) * dy > 0, "Es geht immer in Fallrichtung"); } }
    }
    assert.ok(fell > 20);
  }
  assert.ok(!L.valid({...corner("dbcd"), pull: 4})); assert.ok(!L.valid({...corner("dbcd", {}, undefined, {warps: [[14, 34]]}), pull: 1}));
});

test("Beschädigte Level werden abgelehnt", () => {
  const s = corner("dbcd", {}, [{type: "dust", need: 1}], {dust: [3], warps: [[14, 34]], prisms: 1, prismNew: 0, magmas: 1, magmaNew: 0, hop: 1}); /* hop steht noch in älteren Spielständen */ assert.ok(L.valid(s)); assert.ok(L.valid(JSON.parse(JSON.stringify(s))));
  for (const more of [{dust: [3, 3]}, {dust: [49]}, {dust: "3"}, {warps: [[1]]}, {warps: [[1, 99]]}, {warps: 5}, {still: false}, {prisms: -1}, {magmas: "x"}, {cells: s.cells.with(0, "G")}, {cells: s.cells.with(0, "z")}, {goals: [{type: "toString", need: 1, have: 0}]}]) assert.equal(L.valid({...s, ...more}), false, JSON.stringify(more).slice(0, 60));
  assert.equal(R.valid({...board({}), cells: base().with(0, "w")}), false, "Besondere Steine gibt es nur in Leveln");
});

test("Endlos (goal 0): nie gewonnen, keine Punktesumme, Züge zählen weiter", () => {
  const s = R.create(1, {goal: 0, wild: true}), o = R.options(s.cells)[0], r = R.play(s, o.a, o.b); assert.ok(r.ok && r.points > 0); assert.deepEqual([s.score, s.count, R.won(s), R.over(s), R.valid(s)], [0, 1, false, false, true]);
});
