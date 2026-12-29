/* Der Levelgenerator von Wortgarten: Baupläne, Regeln in fertigen Leveln, Hilfe nach Fehlversuchen, Rätsel */
const test = require("node:test"), assert = require("node:assert/strict"), {rulesOf, wordsOf} = require("./laden.js"), names = "createRules, makeStage, softer, rulesFor, isPuzzle, partsIn, fertile, laid, NAMES, INTRO, FIRST, LANDMARKS, HERBS, SCENERY, sketch, introOf, sceneryOf, needOf, MOTTOS, airy";
const {createRules, makeStage, softer, rulesFor, isPuzzle, partsIn, fertile, laid, NAMES, INTRO, FIRST, LANDMARKS, SCENERY, sketch, introOf, sceneryOf, airy} = rulesOf("wortgarten", names, "de"), packed = wordsOf("de");
const words = createRules(8, "mittel").lexicon(packed.list, packed.common, packed.hard, packed.easy), lexOf = level => ({...words, tips: words.deal[level].tips}), copy = s => JSON.parse(JSON.stringify(s));
/* Dieselben Level für mehrere Tests, damit sie nur einmal gebaut werden */
const made = new Map(), planOf = stage => { if (!made.has(stage)) made.set(stage, makeStage(words, 5, stage)); return made.get(stage); }, STAGES = Array.from({length: 34}, (_, i) => i + 1);
const HOLE = " ", fixed = l => "123#=56789<([".includes(l), LIVES = {1: 1, 2: 2, 3: 3, 5: 1, 6: 2, 7: 1, 8: 2, 9: 3, "<": 1, "(": 2, "[": 3}, letter = l => /^[A-ZÄÖÜ]$/.test(l);

test("Alle Baupläne taugen etwas, auch gespiegelt und auf dem Kopf", () => {
  assert.ok(NAMES.length > 34); assert.equal(Object.keys(LANDMARKS).length, 10); for (const name of [...NAMES, ...Object.keys(LANDMARKS)]) for (const [mirror, flip] of [[false, false], [true, false], [false, true]]) {
    const map = laid(name, mirror, flip); assert.ok(map.size === 7 || map.size === 8, name); assert.ok(map.signs.every(l => "._#o*xW=&~rGk".includes(l)), `${name}: unbekanntes Zeichen`); assert.ok(fertile(map.size, new Set(map.at("_"))), `${name} passt nicht: siehe „Ein neuer Plan“ in bauplaene.js`); assert.ok(!map.at("=").length || map.at("W").length, `${name}: Ranke ohne Wurzel`);
    const free = c => "._o*r".includes(map.signs[c]) && map.signs[c] !== "_"; for (const c of map.signs.flatMap((l, c) => "WGk".includes(l) ? [c] : [])) assert.ok([c - map.size, c + map.size, c % map.size ? c - 1 : -1, (c + 1) % map.size ? c + 1 : -1].some(free), `${name}: An Feld ${c} kommt kein Wort vorbei`);
  }
  assert.equal(fertile(7, new Set([21, 22, 23, 24, 25, 26, 27])), false, "Zwei Inseln");
  /* Auch wenn alles vorkommt, was eingezeichnet ist: Neue Buchstaben erreichen von oben nach und nach jedes Feld */
  const as = {"_": HOLE, "#": "3", x: "3", W: "6", "=": "=", G: "9", "~": "#", k: "[", o: "o"}; for (const name of [...NAMES, ...Object.keys(LANDMARKS)]) for (const flip of NAMES.includes(name) ? [false, true] : [false]) { const map = laid(name, false, flip); assert.ok(airy(map.size, map.signs.map(l => as[l] || null)), `${name}: Dort kommt nichts mehr hin`); }
  const shut = (row, l) => { const cells = Array(64).fill(null); for (let i = 0; i < 8; i++) cells[row * 8 + i] = l; return cells; }; assert.ok(airy(8, shut(4, "1"))); assert.ok(!airy(8, shut(2, "1")), "Zu wenig Platz am Anfang"); assert.ok(!airy(8, shut(4, "=").with(60, "5")), "Die Wurzel liegt unerreichbar unter den Ranken");
});

test("Generator: gleiche Zahlen ergeben dasselbe Level, alle Aufgaben kommen vor, jedes fünfte ist schwer", () => {
  const types = new Set(), parts = new Set(), plans = new Set(), forms = new Set();
  for (const stage of STAGES) {
    const plan = planOf(stage), R = rulesFor(plan.size, plan.level), lex = lexOf(plan.level); if (stage % 8 === 1) assert.deepEqual(plan, makeStage(words, 5, stage)); assert.equal(plan.hard, stage % 10 === 0 ? 2 : stage % 5 === 0 ? 1 : 0); plans.add(plan.name); forms.add(plan.cells.map(l => l === HOLE ? "_" : ".").join("")); partsIn(plan).forEach(k => parts.add(k));
    plan.goals.forEach(g => { types.add(g.type); assert.ok(g.need > 0); }); const s = R.create(lex, stage, {solo: true, plan}); assert.ok(R.valid(copy(s)) && !R.over(s), `Stufe ${stage}`); if (!plan.still) assert.ok(plan.fuel >= 6 && plan.fuel <= 36);
  }
  assert.equal(types.size, INTRO.length, "Alle Aufgaben kommen vor"); assert.equal(parts.size, 11, [...parts].join()); for (const s of [10, 20, 30]) assert.equal(planOf(s).name, Object.keys(LANDMARKS)[s / 10 - 1], "Jedes zehnte Level hat die Form des Wahrzeichens"); assert.ok(plans.size > 8, "Viele Baupläne"); assert.ok(forms.size > 16, "Viele Formen"); for (const [i, kind] of FIRST.entries()) assert.equal(planOf(i + 1).still ? "puzzle" : planOf(i + 1).goals[0].type, kind);
});

test("Jede Gegend hat ihre Lieblingsaufgaben, und trotzdem kommt nichts zweimal hintereinander", () => {
  for (const base of [777, 5, -4]) for (let stage = 21; stage <= 220; stage += 10) {
    const kinds = Array.from({length: 11}, (_, i) => introOf(base, stage + i)), next = kinds.pop(), own = SCENERY[sceneryOf(stage)]; assert.ok(kinds.every(k => INTRO.includes(k))); assert.equal(kinds[0], own[0]); assert.ok(own.includes(kinds[9])); assert.ok(kinds.filter(k => own.includes(k)).length === 5 && new Set(kinds).size === 9, kinds.join()); assert.ok([...kinds, next].every((k, i) => !i || k !== kinds[i - 1]), `${stage}: ${[...kinds, next]}`);
  }
});

test("Zu jeder Stufe findet sich schnell ein Entwurf mit der vorgesehenen Aufgabe", () => {
  for (const base of [777, 5, -4]) for (let stage = 1; stage <= 300; stage++) { if (isPuzzle(base, stage)) continue; let n = 0, plan = null; while (!plan && n < 40) plan = sketch(base, stage, n++); assert.ok(plan, `Startzahl ${base}, Stufe ${stage}`); assert.equal(plan.goals[0].type, introOf(base, stage)); }
});

/* Nach jedem Zug: Löcher und Hindernisse bleiben, nichts hängt über einem leeren Feld, jeder Stein hat genau einen Weg */
function check(R, before, frost, s, r) {
  assert.ok(s.cells.length === R.CELLS && s.cells.every(l => typeof l === "string" && l.length === 1)); before.forEach((l, c) => assert.equal(l === HOLE, s.cells[c] === HOLE)); const cold = new Set(frost.filter(c => !r.hits.includes(c))), late = new Set([r.wild, ...r.leaps.flatMap(l => [l.from, l.to])]);
  assert.equal(new Set(r.moves.map(m => m.to)).size, r.moves.length); assert.equal(r.moves.length, s.cells.filter(l => l !== HOLE && l !== ".").length); const old = r.moves.filter(m => m.from >= 0).map(m => m.from); assert.equal(new Set(old).size, old.length); if (s.still) assert.equal(old.length, r.moves.length, "Im Rätsel kommt nichts nach");
  for (const m of r.moves) if (m.from >= 0) { assert.ok(m.to >= m.from); if (!m.way) assert.equal((m.to - m.from) % R.SIZE, 0, "Schräg geht es nur mit Weg"); if ((fixed(before[m.from]) || cold.has(m.from)) && !(before[m.from] === "<" && r.hits.includes(m.from))) assert.equal(m.to, m.from, "Was feststeht, bleibt, bis aus einer Knospe ein Extra wird"); for (const c of m.way?.slice(m.way.findLastIndex(c => c === m.from) + 1) || Array.from({length: (m.to - m.from) / R.SIZE}, (_, i) => m.from + (i + 1) * R.SIZE)) assert.ok(!(fixed(s.cells[c]) || cold.has(c)) || late.has(c) || c === m.to && c === m.from, "Nichts fällt durch Hindernisse"); }
  assert.ok(R.settled(s), "Nichts schwebt"); for (const {from, to} of r.leaps) assert.ok("789".includes(s.cells[to]) && letter(s.cells[from])); if (s.cells.includes("=")) assert.ok(s.cells.some(l => "56".includes(l)), "Ranken nur mit Wurzel");
}
test("Zufällig gespielte Level bleiben gültig", () => {
  let n = 7, moves = 0; const rnd = k => (n = (n * 48271) % 2147483647) % k, seen = {thawed: 0, eaten: 0, leaps: 0, swept: 0};
  for (const stage of STAGES) for (const seed of [1, 2]) {
    const plan = planOf(stage), R = rulesFor(plan.size, plan.level), lex = lexOf(plan.level), s = R.create(lex, stage + 50 * seed, {solo: true, plan: plan.still ? plan : {...plan, fuel: 16}}); let still = 0; assert.ok(R.valid(copy(s)));
    while (!R.over(s)) {
      R.mend(lex, s); const extra = s.cells.findIndex(R.isExtra), all = s.fuel > 0 ? R.readable(lex.tips, s.cells).filter(p => p.length >= R.MIN_LENGTH) : []; if (!all.length && extra < 0) { if (s.still) { const p = R.findWord(lex.all, s.cells); assert.ok(R.play(lex, s, p).ok); continue; } const kept = s.cells.map((l, c) => letter(l) && !R.isCold(s, c) || R.isExtra(l) ? "?" : l); R.shuffle(lex, s); assert.deepEqual(s.cells.map((l, c) => letter(l) && !R.isCold(s, c) || R.isExtra(l) ? "?" : l), kept); if (++still > 40) break; continue; }
      const before = [...s.cells], frost = s.frost || [], r = extra >= 0 && (!all.length || rnd(3) === 0) ? R.trigger(lex, s, extra) : R.play(lex, s, all[rnd(all.length)]); assert.ok(r.ok); check(R, before, frost, s, r); assert.ok(R.valid(copy(s)), `Stufe ${stage}`); moves++; for (const k of Object.keys(seen)) seen[k] += r[k]?.length || 0;
      for (const g of s.goals) { assert.ok(g.have <= g.need); if (g.type === "bee") assert.equal(s.bee >= 0, g.have < g.need); if (g.type === "name") assert.equal(g.done.filter(Boolean).length, g.have); const left = {weed: "#", block: "123", seed: "&", root: "56", bud: "<(["}[g.type]; if (left) assert.equal(g.need - g.have, s.cells.filter(l => left.includes(l)).length, `Stufe ${stage}: ${g.type}`); if (g.type === "dry") assert.equal(g.need - g.have, s.dry.length); if (g.type === "gnome") assert.equal(g.need - g.have, s.cells.reduce((n, l) => n + ("789".includes(l) ? LIVES[l] : 0), 0)); if (g.type === "frost") assert.ok(g.need - g.have <= s.frost.length); }
    }
  }
  assert.ok(moves > 450, `nur ${moves}`); for (const [k, n] of Object.entries(seen)) assert.ok(n > 4, `${k} kommt nur ${n}-mal vor`);
});

test("Starthilfe und Mischen lassen Hindernisse stehen", () => {
  const plan = STAGES.slice(15).map(planOf).find(p => !p.still), R = rulesFor(plan.size, plan.level), lex = lexOf(plan.level); for (const gifts of [0, 1, 5]) { const s = R.create(lex, 12, {solo: true, plan: {...plan, gifts}}); assert.equal(s.cells.filter(R.isExtra).length, gifts); assert.equal(s.fuel, plan.fuel); assert.ok(R.valid(copy(s))); }
  /* Ist gar kein Platz für ein Wort, hilft eine Bombe, statt endlos zu mischen */
  const cells = Array(64).fill("2"); for (const c of [0, 2, 4, 18]) cells[c] = null; const E = rulesFor(8, "leicht"), s = {level: "leicht", goal: 500, extras: true, solo: true, seed: 3, cells: cells.map(l => l ?? "Q"), score: 0, count: 0, last: [], longest: null, best: null, hay: [], star: null, stage: 3, fuel: 5, tank: 5, goals: [{type: "block", need: 60, have: 0}]}; E.shuffle(lexOf("leicht"), s); assert.equal(s.cells.filter(E.isExtra).length, 1); assert.ok(!E.over(s));
});

test("Jeder verlorene Versuch macht das Level leichter, schwere nur in kleinen Schritten", () => {
  const thick = p => p.cells.reduce((n, l) => n + (LIVES[l] || (/^[#&o]$/.test(l) ? 1 : 0)), 0);
  for (const stage of STAGES) {
    const plan = planOf(stage), kept = JSON.stringify(plan), R = rulesFor(plan.size, plan.level), lex = lexOf(plan.level); assert.equal(softer(plan, 0), plan); let last = plan; if (plan.still) continue;
    for (let tries = 1; tries <= 12; tries++) {
      const p = softer(plan, tries), name = `Stufe ${stage}, Versuch ${tries + 1}`; assert.deepEqual(p, softer(plan, tries)); assert.equal(p.fuel, plan.fuel, "Die Tropfen bleiben"); assert.ok(!p.cells.includes("=") || p.cells.some(l => "56".includes(l)), name);
      const steps = [thick(last) - thick(p), (p.gifts || 0) - (last.gifts || 0), ...p.goals.map((g, i) => last.goals[i].need - g.need)]; assert.ok(steps.every(n => n >= 0) && (steps.some(n => n > 0) || tries > 8), `${name}: ${steps}`);
      p.goals.forEach((g, i) => { assert.ok(g.need > 0); if (["start", "ladder", "name"].includes(g.type)) assert.equal(g.what.length, g.need); if (g.type === "score") assert.equal(g.need % 5, 0); if (g.type === "dry") assert.equal(g.need, p.dry.length); });
      if (tries % 4 === 1) { const s = R.create(lex, tries, {solo: true, plan: p}); assert.ok(R.valid(copy(s)) && !R.won(s), name); }
      last = p;
    }
    assert.equal(JSON.stringify(plan), kept, "Das Level selbst bleibt unverändert");
  }
  const lost = (hard, tries) => 1 - softer({stage: 3, size: 8, level: "leicht", cells: Array(64).fill(null), goals: [{type: "score", need: 400}], fuel: 9, hard}, tries).goals[0].need / 400;
  for (const tries of [1, 3, 6, 12]) assert.ok(lost(0, tries) > lost(1, tries) + .02 && lost(1, tries) > lost(2, tries) + .01 && lost(2, tries) > .03, `Nach ${tries}: ${[0, 1, 2].map(h => lost(h, tries))}`); assert.ok(lost(2, 6) < .25, "Sehr schwer wird nicht leicht");
});

test("Rätsel: Es gibt eine Lösung, aber nur wenige Anfänge führen dorthin", () => {
  for (const [lang, base] of [["de", 8], ["ru", 3]]) {
    const own = lang === "de" ? {makeStage, rulesFor, softer, isPuzzle, words} : (() => { const g = rulesOf("wortgarten", names, lang), w = wordsOf(lang); return {...g, words: g.createRules(8, "mittel").lexicon(w.list, w.common, w.hard, w.easy)}; })(), lex = {...own.words, tips: own.words.deal.leicht.tips}, stages = Array.from({length: 90}, (_, i) => i + 1).filter(n => own.isPuzzle(base, n)); assert.equal(stages[0], 6); assert.ok(stages.length > 9 && stages.every(n => n % 5)); let lit = 0;
    for (const stage of stages.slice(0, 11)) {
      const plan = own.makeStage(own.words, base, stage), name = `${lang}, Stufe ${stage}`; assert.ok(plan.still, name); assert.ok(plan.fuel > 0 && plan.fuel < 4 && plan.way.length === plan.fuel); const R = own.rulesFor(plan.size, plan.level), fresh = seed => R.create(lex, seed, {solo: true, plan}), s = fresh(1); assert.deepEqual({...s, seed: 0}, {...fresh(99), seed: 0}, "Bei jedem Versuch liegt dasselbe Feld"); assert.ok(R.valid(copy(s))); assert.equal(R.put(s, s.cells.findIndex(l => R.VALUES[l]), "*"), false); assert.deepEqual(R.offer(lex, s), []); assert.equal(R.mend(lex, s), -1);
      for (const m of plan.way) { assert.ok(!R.over(s), "Kürzer geht es nicht"); const before = [...s.cells], r = m.length > 1 ? R.play(lex, s, m) : R.trigger(lex, s, m[0]); assert.ok(r.ok); if (lang === "de") check(R, before, [], s, r); assert.ok(R.valid(copy(s))); } assert.ok(R.won(s), `${name} ist lösbar`); for (let seed = 2; seed < 12; seed++) { const x = fresh(seed); for (const m of plan.way) if (m.length > 1) R.play(lex, x, m); else R.trigger(lex, x, m[0]); assert.ok(R.won(x), `${name}: Die Lösung führt immer zum Ziel`); } assert.deepEqual(R.pour(s), []); assert.equal(R.due(s), false); lit += plan.way.some(m => m.length < 2);
      /* Alle gut lesbaren Folgen durchspielen */
      const first = new Set(), go = (s, path) => { for (const m of [...s.cells.flatMap((l, c) => R.isExtra(l) ? [[c]] : []), ...s.fuel ? R.readable(lex.tips, s.cells).filter(p => p.length >= R.MIN_LENGTH) : []]) { const n = {...structuredClone({...s, last: []})}; if (!(m.length > 1 ? R.play(lex, n, m) : R.trigger(lex, n, m[0])).ok) continue; if (R.won(n)) first.add(String(path[0] || m)); else if (!R.over(n)) go(n, [...path, m]); } }; go(fresh(1), []); assert.ok(first.size > 0 && first.size < 3, `${name}: ${first.size} Anfänge`);
      let last = plan; for (let tries = 1; tries < 10; tries++) { const p = own.softer(plan, tries); assert.ok(p.goals[0].need === p.dry.length && p.dry.length > 0 && p.dry.length <= last.dry.length && p.fuel >= last.fuel); assert.deepEqual(p.cells, plan.cells); last = p; }
      /* Ohne Wörter und ohne Extras ist es verloren */
      const t = fresh(1); while (!R.over(t)) { const x = t.cells.findIndex(R.isExtra); if (x >= 0) R.trigger(lex, t, x); else R.play(lex, t, R.findWord(lex.all, t.cells)); } assert.ok(R.won(t) || t.stuck && R.blocked(t));
    }
    assert.ok(lit > 5, "Oft muss man erst ein Extra bauen und es dann zünden");
  }
});
