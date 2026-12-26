/* Der Levelgenerator von Sternreise: Baupläne, Regeln in fertigen Leveln, Hilfe nach Fehlversuchen, Rätsel */
const test = require("node:test"), assert = require("node:assert/strict"), {rulesOf} = require("./laden.js");
const {createRules, makeStage, rehearse, softer, isPuzzle, partsIn, solid, laid, NAMES, INTRO, FIRST, sketch, introOf} = rulesOf("sternreise", "createRules, makeStage, rehearse, softer, isPuzzle, partsIn, solid, laid, NAMES, INTRO, FIRST, sketch, introOf");
/* Dieselben Level für mehrere Tests, damit sie nur einmal gebaut werden */
const made = new Map(), planOf = stage => { if (!made.has(stage)) made.set(stage, makeStage(5, stage)); return made.get(stage); }, STAGES = Array.from({length: 40}, (_, i) => i + 1), rulesFor = p => createRules(p.size, p.level);
const hole = l => l === " ", ice = l => /^[A-G]$/.test(l ?? ""), LIVES = {"1": 1, "2": 2, "3": 3, u: 1, v: 2, p: 1, q: 2, r: 3};

test("Alle Baupläne taugen etwas, auch gespiegelt", () => {
  assert.ok(NAMES.length > 24); for (const name of NAMES) for (const mirror of [false, true]) {
    const map = laid(name, mirror, false), warps = [..."1234"].flatMap((n, i) => map.at(n).map(a => [a, map.at("ABCD"[i])[0]])); assert.ok(map.size > 6 && map.size < 10, name); assert.ok(map.signs.every(l => "._#o*xG=&~mF1234ABCD".includes(l)), `${name}: unbekanntes Zeichen`);
    assert.ok(solid(map.size, new Set(map.at("_")), warps, map.signs.flatMap((l, c) => "#x=G~oF".includes(l) ? [c] : [])), `${name} passt nicht: siehe „Ein neuer Plan“ in bauplaene.js`); assert.ok(!map.at("=").length || map.at("G").length, `${name}: Kraftfeld ohne Generator`);
  }
  assert.equal(solid(7, new Set([21, 22, 23, 24, 25, 26, 27])), false, "Zwei Inseln ohne Wurmloch"); assert.equal(solid(7, new Set(), [[45, 3]]), false, "Ein Ausgang mitten in der Spalte");
});

test("Generator: gleiche Zahlen ergeben dasselbe Level, jedes ist gültig und zu schaffen", () => {
  const types = new Set(), parts = new Set(), names = new Set(), forms = new Set();
  for (const stage of STAGES) {
    const plan = planOf(stage), R = rulesFor(plan); plan.goals.forEach(g => { types.add(g.type); assert.ok(g.need > 0); }); partsIn(plan).forEach(k => parts.add(k)); names.add(plan.name); forms.add(plan.cells.map(l => hole(l) ? "_" : ".").join(""));
    const s = R.create(stage, {plan}); assert.ok(R.valid(JSON.parse(JSON.stringify(s))), `Stufe ${stage}`); assert.ok(!R.won(s) && !R.over(s)); if (plan.still) continue; assert.ok(plan.fuel >= 8 && plan.fuel <= 45);
    if (stage % 3) continue; if (stage % 9 === 0) assert.deepEqual(plan, makeStage(5, stage)); let won = 0; for (let i = 0; i < 5; i++) { const n = rehearse(plan, 1000 + i, 90); won += !!n && n.fuel <= plan.fuel + 10; } assert.ok(won >= (plan.hard ? 1 : 2), `Stufe ${stage}: nur ${won} von 5`);
  }
  assert.equal(types.size, INTRO.length, "Alle Aufgaben kommen vor"); assert.equal(parts.size, 11, [...parts].join()); assert.ok(names.size > 9, "Viele Baupläne"); assert.ok(forms.size > 20, "Viele Formen"); for (const [i, kind] of FIRST.entries()) assert.equal(planOf(i + 1).still ? "puzzle" : planOf(i + 1).goals[0].type, kind);
});

test("Zu jeder Stufe findet sich schnell ein Entwurf mit der vorgesehenen Aufgabe", () => {
  for (const base of [777, 5, -4]) for (let stage = 1; stage <= 300; stage++) { if (isPuzzle(base, stage)) continue; let n = 0, plan = null; while (!plan && n < 40) plan = sketch(base, stage, n++); assert.ok(plan, `Startzahl ${base}, Stufe ${stage}`); assert.equal(plan.goals[0].type, introOf(base, stage)); }
});

/* Nach jedem Zug: Nichts schwebt, was festsitzt, bleibt an seinem Platz, und die Wege passen zueinander. */
function check(R, s, before, r) {
  let cells = before; const {size = R.SIZE, warps = [], still} = {warps: s.warps, still: s.still}, burnt = new Set();
  for (const step of r.steps) {
    const next = step.cells, chips = new Map(step.chips.map(x => [x.cell, x.left])); for (const m of step.sunk || []) burnt.add(m.to);
    next.forEach((l, c) => { assert.equal(hole(l), hole(cells[c])); if (R.isWall(l) && cells[c] !== l) { assert.equal(chips.get(c), l, "Was festsitzt, bewegt sich nicht"); assert.equal(LIVES[cells[c]], LIVES[l] + 1); } if (ice(l)) assert.equal(cells[c], l, "Eis bewegt sich nicht"); });
    cells.forEach((l, c) => { if (l === "=" && next[c] !== "=") assert.ok(!next.some(x => x === "u" || x === "v"), "Kraftfelder brechen erst ohne Generator zusammen"); });
    const turn = R.tilt(s.pull), upright = next.map((_, c) => next[turn(c)]); if (!still) upright.forEach((l, c) => { if (l !== null) return; const a = R.above(upright, c, warps); assert.ok(a >= 0, "Oben ist immer aufgefüllt"); assert.ok(!R.loose(upright[a]), "Nichts schwebt"); }); else assert.ok(step.moves.every(m => m.from >= 0), "Im Rätsel fällt nichts nach");
    assert.equal(new Set(step.moves.map(m => m.to)).size, step.moves.length); assert.equal(step.moves.length, next.filter(l => l !== null && !hole(l)).length);
    const busy = {}; for (const m of step.moves) { let old = -1; for (const p of m.path) { assert.ok(p.at > p.start && p.start >= old); old = p.at; (busy[p.cell] ??= []).push(p.at); if (p.warp) assert.ok(warps.some(w => w[1] === p.cell)); } if (m.path.length) assert.equal(m.path.at(-1).cell, m.to); }
    for (const list of Object.values(busy)) assert.equal(new Set(list).size, list.length, "Zwei Steine nie gleichzeitig auf einem Feld"); cells = next;
  }
  for (const {from, to, cold} of r.leaps) { assert.ok(/[pqr]/.test(cells[from])); cells = [...cells]; const stone = cells[to]; cells[to] = cells[from]; cells[from] = cold ? stone.toUpperCase() : stone; }
  if (r.spread >= 0) cells = cells.with(r.spread, "s"); assert.deepEqual(s.cells, cells, "Die Schritte ergeben den Spielstand");
}
test("Zufallszüge in Leveln: das Feld bleibt immer gültig", () => {
  let r = 11, moves = 0; const rnd = n => (r = (r * 48271) % 2147483647) % n, seen = {warp: 0, sunk: 0, leaps: 0, thaws: 0, swept: 0};
  for (const stage of STAGES) {
    const plan = planOf(stage), R = rulesFor(plan), s = R.create(stage, {plan: plan.still ? plan : {...plan, fuel: 60}}), fixed = l => R.stays(l) || l === "&" || l === null || hole(l) ? l : "?";
    while (!R.over(s)) {
      if (R.stuck(s)) { const kept = s.cells.map(fixed); R.shuffle(s); assert.deepEqual(s.cells.map(fixed), kept); }
      const extra = s.cells.findIndex(R.isExtra), all = R.options(s.cells), o = all[rnd(all.length || 1)], before = [...s.cells], m = extra >= 0 && (!o || rnd(3) === 0) ? R.tap(s, extra) : R.play(s, o.a, o.b); assert.ok(m.ok); check(R, s, before, m); assert.ok(R.valid(s), `Stufe ${stage}`); moves++;
      for (const x of m.steps) { seen.sunk += !!x.sunk; seen.thaws += x.thaws.length; seen.swept += x.swept.length; seen.warp += x.moves.some(m => m.path.some(p => p.warp)); } seen.leaps += m.leaps.length;
      for (const g of s.goals) {
        assert.ok(g.have <= g.need); const left = {slime: l => l === "s", block: l => "123".includes(l ?? "?"), pod: l => l === "&", core: l => l === "u" || l === "v"}[g.type]; if (left) assert.equal(g.need - g.have, s.cells.filter(left).length, `Stufe ${stage}: ${g.type}`);
        if (g.type === "dust") assert.equal(g.need - g.have, s.dust.length); if (g.type === "imp") assert.equal(g.need - g.have, s.cells.reduce((n, l) => n + (/[pqr]/.test(l) ? LIVES[l] : 0), 0));
      }
    }
  }
  assert.ok(moves > 400, `${moves} Züge`); for (const [k, n] of Object.entries(seen)) assert.ok(n > 5, `${k} kommt nur ${n}-mal vor`);
});

test("Jeder verlorene Versuch macht das Level leichter, schwere nur in kleinen Schritten", () => {
  const thick = p => p.cells.reduce((n, l) => n + (LIVES[l] || (/^[so&]$/.test(l) ? 1 : 0)), 0), share = [[], [], []];
  for (const stage of STAGES) {
    const plan = planOf(stage), kept = JSON.stringify(plan), R = rulesFor(plan); assert.equal(softer(plan, 0), plan); if (plan.still) continue; let last = plan;
    for (let tries = 1; tries <= 12; tries++) {
      const p = softer(plan, tries), at = `Stufe ${stage}, Versuch ${tries + 1}`; assert.deepEqual(p, softer(plan, tries)); assert.equal(p.fuel, plan.fuel, "Der Treibstoff bleibt"); assert.equal(p.goals.length, plan.goals.length);
      const steps = [thick(last) - thick(p), (p.gifts || 0) - (last.gifts || 0), ...p.goals.map((g, i) => last.goals[i].need - g.need)]; assert.ok(steps.every(n => n >= 0) && (steps.some(n => n > 0) || tries > 8 && last.gifts === 8 && last.goals.every(g => g.need === 1)), `${at}: ${steps}`);
      p.cells.forEach((l, c) => { const old = last.cells[c]; assert.ok(l === old || l === null && !hole(old) || LIVES[l] < LIVES[old], "Es kommt kein Hindernis dazu"); }); assert.ok(!p.cells.includes("=") || p.cells.some(l => l === "u" || l === "v"), `${at}: Kraftfeld ohne Generator`);
      p.goals.forEach((g, i) => { assert.ok(g.need > 0); if (g.type === "code") assert.ok(plan.goals[i].what.startsWith(g.what) && g.what.length === g.need); if (g.type === "score") assert.equal(g.need % 10, 0); if (g.type === "dust") assert.equal(g.need, p.dust.length); const l = {block: /^[123]$/, slime: /^s$/, pod: /^&$/, frost: /^o$/, core: /^[uv]$/}[g.type]; if (l) assert.equal(g.need, p.cells.filter(x => l.test(x)).length); if (g.type === "imp") assert.equal(g.need, p.cells.reduce((n, x) => n + (/^[pqr]$/.test(x) ? LIVES[x] : 0), 0)); });
      let s = null; for (let seed = tries; !s && seed < tries + 200; seed += 20) s = R.create(seed, {plan: p}); assert.ok(s && R.valid(JSON.parse(JSON.stringify(s))) && !R.won(s), at); assert.equal(s.cells.filter(R.isExtra).length, p.gifts); last = p;
      if (tries === 3) for (const [i, g] of p.goals.entries()) if (plan.goals[i].need >= 12) share[plan.hard].push(1 - g.need / plan.goals[i].need);
    }
    assert.ok(softer(plan, 500).goals.every(g => g.need > 0)); assert.equal(JSON.stringify(plan), kept, "Das Level selbst bleibt unverändert");
  }
  const [a, b, c] = share.map(l => l.reduce((x, y) => x + y, 0) / l.length); assert.ok(a > b + .05 && b > c + .02 && c > .05, `Nach drei Fehlversuchen fallen weg: ${a} ${b} ${c}`);
});

test("Rätsel: Es gibt eine Lösung, aber nur wenige Anfänge führen dorthin", () => {
  const stages = Array.from({length: 90}, (_, i) => i + 1).filter(n => isPuzzle(8, n)); assert.equal(stages[0], 6); assert.ok(stages.length > 9 && stages.every(n => n % 5)); let deep = 0;
  for (const stage of stages.slice(0, 14)) {
    const plan = makeStage(8, stage); assert.ok(plan.still, `Stufe ${stage}`); assert.ok(plan.fuel > 1 && plan.fuel < 4 && plan.way.length === plan.fuel); const R = rulesFor(plan), s = R.create(1, {plan}); assert.deepEqual(s, R.create(99, {plan}), "Bei jedem Versuch liegt dasselbe Feld");
    assert.equal(R.put(s, s.cells.findIndex(R.isStone), "*"), false); for (const [i, [a, b]] of plan.way.entries()) { assert.ok(!R.over(s), "Kürzer geht es nicht"); const before = [...s.cells], r = b === undefined ? R.tap(s, a) : R.play(s, a, b); assert.ok(r.ok); check(R, s, before, r); if (i + 1 < plan.fuel) assert.ok(!R.won(s)); } assert.ok(R.won(s), `Stufe ${stage} ist lösbar`); assert.deepEqual(R.salute(s), []);
    /* Alle Zugfolgen durchspielen. Kometen fliegen zufällig, aber der Zufall steht im Rätsel fest */
    const first = new Set(), go = (s, path) => { for (const m of [...R.options(s.cells).map(o => [o.a, o.b]), ...s.cells.flatMap((l, c) => R.isExtra(l) ? [[c]] : [])]) { const n = structuredClone(s); if (!(m.length > 1 ? R.play(n, ...m) : R.tap(n, m[0])).ok) continue; if (R.won(n)) first.add(String(path[0] || m)); else if (!R.over(n)) go(n, [...path, m]); } }; go(R.create(1, {plan}), []); assert.ok(first.size > 0 && first.size < 3, `Stufe ${stage}: ${first.size} Anfänge`);
    deep += plan.way.some(m => m.length < 2) || plan.fuel === 3; let last = plan; for (let tries = 1; tries < 10; tries++) { const p = softer(plan, tries); assert.ok(p.goals[0].need === p.dust.length && p.dust.length > 0 && p.dust.length <= last.dust.length && p.fuel >= last.fuel); assert.deepEqual(p.cells, plan.cells); last = p; }
  }
  assert.ok(deep > 3, "Oft muss man erst ein Extra bauen oder drei Züge planen");
});

test("Starthilfe: Extras liegen bereit, der Treibstoff bleibt gleich", () => {
  const plan = planOf(4), R = rulesFor(plan), p = {...plan, gifts: 3}, s = R.create(8, {plan: p}); assert.equal(s.cells.filter(R.isExtra).length, 3); assert.deepEqual([s.fuel, s.tank], [plan.fuel, plan.fuel]); assert.ok(R.valid(s)); assert.ok(s.hay.every(c => R.isStone(s.cells[c])));
});

test("Schlusszünden im Level: Aufgaben zählen mit, ein leerer Tank kann noch zum Sieg führen", () => {
  let turned = 0, more = 0, ended = 0;
  for (const stage of STAGES) for (const seed of [1, 2]) {
    const plan = planOf(stage), rules = rulesFor(plan), s = rules.create(stage + 100 * seed, {plan}); if (!s || plan.still) continue; const free = s.cells.flatMap((c, i) => rules.isStone(c) ? [i] : []); s.fuel = 0; for (const c of [free[3], free[free.length >> 1], free[free.length - 4]]) s.cells[c] = rules.BOMB; s.hay = s.hay.filter(c => rules.isStone(s.cells[c]));
    assert.ok(rules.over(s)); const have = s.goals.map(g => g.have), r = rules.finale(s); assert.ok(r.ok); assert.ok(rules.valid(s), `Stufe ${stage}`); assert.ok(s.goals.every((g, i) => g.have >= have[i])); if (rules.won(s)) turned++; else if (s.fuel) more++; else ended++;
  }
  assert.ok(ended > 0); assert.ok(turned + more > 0);
});
