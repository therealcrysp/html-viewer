/* Spielregeln von Wortgarten ohne Browser prüfen: node --test tests/*.test.js */
const test = require("node:test"), assert = require("node:assert/strict"), {rulesOf, wordsOf} = require("./laden.js");
const {createRules, makeStage, rehearse, trend, rise, softer, rulesFor, MOTTOS, INTRO} = rulesOf("wortgarten", "createRules, makeStage, rehearse, trend, rise, softer, rulesFor, MOTTOS, INTRO", "de");
const packed = wordsOf("de"), {list} = packed;
const words = createRules(8, "mittel").lexicon(list, packed.common, packed.hard, packed.easy), lexOf = level => ({...words, tips: words.deal[level].tips});
const R = createRules(8, "leicht"), lex = lexOf("leicht"), copy = s => JSON.parse(JSON.stringify(s));
const HOLE = " ", SEED = "&", BLOOM = "+", WEED = "#", fixed = l => "123#".includes(l);
/* Ein Feld aus Zeilen, die übrigen Buchstaben ergeben kein Wort */
const staged = (rows, goals, more = {}) => {
  const cells = Array.from({length: 64}, (_, c) => rows[c >> 3]?.[c % 8] ?? "."), s = R.create(lex, 5, {solo: true, plan: {stage: 3, fuel: 9, cells: cells.map(l => l === "." ? null : l), goals}});
  s.hay = []; s.hayNew = 0; return Object.assign(s, more);
};
const at = (r, c) => r * 8 + c, row = (r, from, n) => Array.from({length: n}, (_, i) => at(r, from + i));
const plain = {7: "SONNEBQX"}, score = [{type: "score", need: 9999}];

test("Wortliste und Mottowörter passen", () => {
  assert.ok(list.length > 1e5); for (const [n, all] of Object.entries(MOTTOS)) for (const w of all) { assert.equal(w.length, +n, w); for (const l of w) assert.ok(words.deal.leicht.first[l.toLowerCase()].length > 40, `Zu wenige Wörter mit ${l}`); }
});

test("Freies Spiel: gleiche Startzahl, gleiches Feld, immer gültig", () => {
  for (const size of [6, 7, 8]) for (const level of ["leicht", "mittel", "schwer"]) {
    const R = createRules(size, level), lex = lexOf(level), a = R.create(lex, 99, {solo: true, goal: 1e5}), b = R.create(lex, 99, {solo: true, goal: 1e5}); assert.deepEqual(a, b); assert.equal(a.goals, undefined);
    for (let i = 0; i < 12; i++) { const all = R.readable(lex.tips, a.cells).filter(p => p.length >= R.MIN_LENGTH); if (!all.length) { R.shuffle(lex, a); R.shuffle(lex, b); continue; } const p = all[i * 7 % all.length]; assert.ok(R.play(lex, a, p).ok); R.play(lex, b, p); assert.deepEqual(a, b); assert.ok(R.valid(copy(a))); assert.ok(!a.cells.some(l => fixed(l) || l === HOLE)); }
  }
});

test("Jedes Wort kostet einen Tropfen, Tau bringt drei zurück, ein voller Regenbogen kostet nichts", () => {
  let s = staged(plain, score); assert.equal(R.play(lex, s, row(7, 0, 5)).ok, true); assert.equal(s.fuel, 8);
  s = staged(plain, score, {hay: [at(7, 1)]}); const r = R.play(lex, s, row(7, 0, 5)); assert.equal(s.fuel, 11); assert.equal(r.points.dew, 3); assert.equal(r.points.hay, 0);
  s = staged({7: "BLUMENXQ", 6: "XXXXXXXQ"}, score); assert.ok(R.play(lex, s, row(7, 0, 6)).ok); assert.equal(s.fuel, 8);
  s = staged({7: "GARTENSQ"}, score); if (R.isWord(list, [..."GARTENS"])) { assert.ok(R.play(lex, s, row(7, 0, 7)).ok); assert.equal(s.fuel, 9); }
  s = staged({7: "KARTOFFE", 6: "XQXQXQLX"}, score); assert.ok(R.play(lex, s, [...row(7, 0, 8).slice(0, 7), at(6, 6), at(7, 7)]).ok === R.isWord(list, [..."KARTOFFLE"]));
  s = staged(plain, score, {fuel: 0}); assert.ok(R.over(s) && !R.won(s)); assert.equal(R.play(lex, s, row(7, 0, 5)).ok, false);
  s.cells[0] = R.BOMB; assert.ok(R.over(s), "Auch mit Extra ist Schluss"); assert.equal(R.trigger(lex, s, 0).ok, false);
});

test("Eis: Nachbarn knacken eine Schicht, darunter wachsen Buchstaben nach, darüber bleibt alles liegen", () => {
  const s = staged({5: "12.....3", 6: "SONNEBQX", 7: "XXXXXXXX"}, [{type: "block", need: 3}]), above = at(4, 1), r = R.play(lex, s, row(6, 0, 5));
  assert.equal(s.goals[0].have, 1); assert.equal(s.cells[at(5, 1)], "1"); assert.equal(s.cells[at(5, 7)], "3"); assert.ok(r.moves.some(m => m.grow && m.to === at(6, 1)), "Unter dem Eis wächst es"); assert.ok(r.moves.some(m => m.from === above && m.to === above), "Über dem Eis bleibt es liegen");
  assert.ok(!r.moves.some(m => m.grow && m.to % 8 === 0), "Wo das Eis weg ist, fällt es wieder von oben");
});

test("Samen fallen, blühen am Boden auf und sind beim nächsten Wort weg", () => {
  const s = staged({6: "&.......", 7: "SONNEBQX"}, [{type: "seed", need: 1}, {type: "score", need: 9999}]); R.play(lex, s, row(7, 0, 5)); assert.equal(s.cells[at(7, 0)], BLOOM); assert.equal(s.goals[0].have, 1);
  s.cells.splice(at(6, 0), 5, ..."SONNE"); assert.ok(R.play(lex, s, row(6, 0, 5)).ok); assert.ok(!s.cells.includes(BLOOM)); assert.equal(s.goals[0].have, 1);
});

test("Unkraut: Nachbarn jäten es, sonst breitet es sich aus", () => {
  let s = staged({6: "#.....##", 7: "SONNEBQX"}, [{type: "weed", need: 3}]); let r = R.play(lex, s, row(7, 0, 5)); assert.equal(s.goals[0].have, 1); assert.equal(r.wild, -1); assert.equal(s.cells.filter(l => l === WEED).length, 2);
  s = staged({0: ".......#", 7: "SONNEBQX"}, [{type: "weed", need: 1}]); r = R.play(lex, s, row(7, 0, 5)); assert.ok(r.wild >= 0); assert.equal(s.cells[r.wild], WEED); assert.equal(s.goals[0].need, 2); assert.equal(s.cells.filter(l => l === WEED).length, 2);
});

test("Aufgaben: Buchstaben, lange Wörter, Anfangsbuchstaben, Treppe", () => {
  const goals = [{type: "letter", what: "N", need: 5}, {type: "long", what: 5, need: 2}, {type: "start", what: "ROSE", need: 4}, {type: "ladder", what: [3, 4, 5], need: 3}], s = staged(plain, goals);
  R.play(lex, s, row(7, 0, 5)); assert.deepEqual(s.goals.map(g => g.have), [2, 1, 1, 1]); assert.deepEqual(s.goals[2].done, [false, false, true, false]); assert.deepEqual(s.goals[3].done, [false, false, true]);
  s.cells.splice(at(7, 0), 5, ..."SONNE"); R.play(lex, s, row(7, 0, 5)); assert.deepEqual(s.goals.map(g => g.have), [4, 2, 1, 1], "Ein erledigter Buchstabe und eine erledigte Länge zählen nicht doppelt");
  s.cells.splice(at(7, 0), 6, ..."GARTEN"); R.play(lex, s, row(7, 0, 6)); assert.equal(s.goals[0].have, 5); const t = staged({7: "GARTENQX"}, [goals[3]]); R.play(lex, t, row(7, 0, 6)); assert.deepEqual(t.goals[0].done, [false, false, true], "Länger als die letzte Stufe zählt auch");
});

test("Extras: treffen Eis und Unkraut, zünden sich an, kosten keinen Tropfen", () => {
  const s = staged({4: "...2#...", 5: "...*^...", 6: "........"}, [{type: "block", need: 1}, {type: "weed", need: 1}, {type: "boom", need: 4}]), r = R.trigger(lex, s, at(5, 3)); assert.ok(r.ok); assert.equal(r.chain, 2); assert.equal(s.fuel, 9);
  assert.deepEqual(s.goals.map(g => g.have), [0, 1, 2]); assert.ok(s.cells.includes("1"));
});

test("Starthilfe und Mischen lassen Hindernisse stehen", () => {
  const plan = makeStage(words, 9, 17), R = rulesFor(plan.size, plan.level), lex = lexOf(plan.level); for (const gifts of [0, 1, 5]) { const s = R.create(lex, 12, {solo: true, plan: {...plan, gifts}}); assert.equal(s.cells.filter(R.isExtra).length, gifts); assert.equal(s.fuel, plan.fuel); assert.ok(R.valid(copy(s))); }
  const s = R.create(lex, 3, {solo: true, plan}), keep = s.cells.map(l => /[A-ZÄÖÜ]/.test(l) ? "?" : l); R.shuffle(lex, s); assert.deepEqual(s.cells.map(l => /[A-ZÄÖÜ]/.test(l) ? "?" : l), keep);
});

/* Nach jedem Zug: Löcher und Hindernisse bleiben, kein Feld ist leer, jeder Stein hat genau einen Weg */
function sound(R, before, s, r) {
  assert.equal(s.cells.length, R.CELLS); assert.ok(s.cells.every(l => typeof l === "string" && l.length === 1)); before.forEach((l, c) => assert.equal(l === HOLE, s.cells[c] === HOLE));
  assert.equal(new Set(r.moves.map(m => m.to)).size, r.moves.length); assert.equal(r.moves.length, s.cells.filter(l => l !== HOLE).length); const old = r.moves.filter(m => m.from >= 0).map(m => m.from); assert.equal(new Set(old).size, old.length);
  for (const m of r.moves) if (m.from >= 0) { assert.ok(m.to >= m.from && (m.to - m.from) % R.SIZE === 0, "Es fällt nur gerade nach unten"); if (fixed(before[m.from])) assert.equal(m.to, m.from, "Eis und Unkraut stehen fest"); for (let c = m.from + R.SIZE; c <= m.to; c += R.SIZE) assert.ok(!fixed(s.cells[c]) || c === r.wild, "Nichts fällt durch Eis"); }
}

test("Zufällig gespielte Level bleiben gültig", () => {
  let n = 7, moves = 0; const rnd = k => (n = (n * 48271) % 2147483647) % k;
  for (let stage = 1; stage <= 30; stage++) {
    const plan = makeStage(words, 5, stage), R = rulesFor(plan.size, plan.level), lex = lexOf(plan.level), s = R.create(lex, stage, {solo: true, plan: {...plan, fuel: 12}}); assert.ok(R.valid(copy(s)));
    while (!R.over(s)) {
      R.mend(lex, s); const extra = s.cells.findIndex(R.isExtra), all = R.readable(lex.tips, s.cells).filter(p => p.length >= R.MIN_LENGTH), before = [...s.cells]; if (!all.length && extra < 0) { R.shuffle(lex, s); if (++moves > 2000) break; continue; }
      const r = extra >= 0 && (s.fuel <= 0 || !all.length || rnd(3) === 0) ? R.trigger(lex, s, extra) : R.play(lex, s, all[rnd(all.length)]); assert.ok(r.ok); sound(R, before, s, r); assert.ok(R.valid(copy(s)), `Stufe ${stage}`); moves++;
      for (const g of s.goals) { assert.ok(g.have <= g.need); if (g.type === "weed") assert.equal(g.need - g.have, s.cells.filter(l => l === WEED).length); if (g.type === "block") assert.equal(g.need - g.have, s.cells.filter(l => "123".includes(l)).length); if (g.type === "seed") assert.equal(g.need - g.have, s.cells.filter(l => l === SEED).length); }
    }
  }
  assert.ok(moves > 250, `nur ${moves}`);
});

test("Generator: gleiche Zahlen ergeben dasselbe Level, alle Aufgaben kommen vor, jedes fünfte ist schwer", () => {
  const types = new Set(), sizes = new Set();
  for (let stage = 1; stage <= 40; stage += stage < 12 ? 1 : 3) {
    const plan = makeStage(words, -3, stage); if (stage % 6 === 1) assert.deepEqual(plan, makeStage(words, -3, stage)); assert.equal(plan.hard, stage % 10 === 0 ? 2 : stage % 5 === 0 ? 1 : 0); if (stage <= INTRO.length) assert.equal(plan.goals[0].type, INTRO[stage - 1]);
    plan.goals.forEach(g => { types.add(g.type); assert.ok(g.need > 0); }); sizes.add(plan.cells.filter(l => l !== HOLE).length); assert.ok(plan.fuel >= 6 && plan.fuel <= 36);
  }
  assert.equal(types.size, INTRO.length); assert.ok(sizes.size > 6);
});

test("Die Grundschwierigkeit ist eine Welle, die immer weiter steigt", () => {
  for (let s = 1; s < 1000; s++) { assert.ok(trend(s + 1) > trend(s)); assert.ok(rise(s + 5) > rise(s), `Stufe ${s + 5} liegt höher als Stufe ${s}`); assert.ok(rise(s) >= 0); }
  for (let s = 15; s < 500; s += 5) { assert.ok(rise(s) > rise(s - 1) && rise(s - 1) > rise(s - 2), "Zum schweren Level steigt sie an"); assert.ok(rise(s) > rise(s + 1) && rise(s + 1) > rise(s + 2), "Danach fällt sie ab"); }
  /* Normale Level: Anteil der Probespiele eines Anfängers, die mit den Tropfen des Levels gelingen */
  const rate = stages => { let won = 0, all = 0; for (const base of [31, 32]) for (const stage of stages) { const p = makeStage(words, base, stage); for (let i = 0; i < 8; i++, all++) { const n = rehearse(words, p, 700 + i, 60, 2); won += n > 0 && n <= p.fuel; } } return won / all; };
  const start = rate([1, 2, 3, 4]), late = rate([101, 104, 106, 109]); assert.ok(start > .8 && start > late + .25 && late > .1, `${start} ${late}`);
});

test("Anfangsbuchstaben: Zu mindestens einem offenen liegt immer ein Wort im Feld", () => {
  let checked = 0, turned = 0;
  for (let b = 1; checked < 220; b++) {
    const stage = 9 + b * 7 % 140, plan = makeStage(words, b * 31, 1 + b % 3), R = rulesFor(plan.size, plan.level), lex = lexOf(plan.level), what = ["REGEN", "STERN", "WALD", "KRAKE", "BERG"][b % 5];
    const s = R.create(lex, b, {solo: true, plan: {...plan, stage, fuel: 99, goals: [{type: "start", what, need: what.length}]}}); let dice = b; const rnd = n => (dice = dice * 1103515245 + 12345 & 0x7fffffff) % n;
    const ready = () => R.readable(lex.tips, s.cells).filter(p => p.length >= R.MIN_LENGTH && R.missing(s).includes(s.cells[p[0]])); assert.ok(ready().length, `Feld ${b} am Anfang`);
    for (let k = 0; k < 12 && !R.over(s); k++) {
      const all = R.readable(lex.tips, s.cells).filter(p => p.length >= R.MIN_LENGTH), x = s.cells.findIndex(R.isExtra), before = [...s.cells], open = R.missing(s), path = k % 3 ? all[rnd(all.length)] : ready()[0], r = x >= 0 && k % 4 === 3 ? R.trigger(lex, s, x) : R.play(lex, s, path); assert.ok(r.ok); if (r.letters && open.includes(before[path[0]])) assert.ok(s.goals[0].have > 0);
      if (R.over(s)) break; const old = [...s.cells], swapped = R.offer(lex, s); if (swapped.length) turned++; assert.ok(swapped.length < 6); assert.ok(s.cells.every((l, c) => l === old[c] || swapped.includes(c) && R.VALUES[old[c]] && R.VALUES[l]), "Nur Buchstaben ändern sich"); assert.ok(ready().length, `Feld ${b}, Zug ${k}`); assert.deepEqual(R.offer(lex, s), []); assert.ok(R.valid(copy(s))); checked++;
    }
  }
  assert.ok(turned < checked * .15, `${turned} von ${checked} mit sichtbarem Tausch`);
  const plain = R.create(lex, 5, {solo: true}), old = copy(plain); assert.deepEqual(R.offer(lex, plain), []); assert.deepEqual(copy(plain), old, "Ohne solche Aufgabe ändert sich nichts");
});

test("Buchstaben sammeln: Ist nur noch einer offen, liegt immer ein Wort damit im Feld", () => {
  let single = 0, turned = 0, together = 0, met = 0;
  for (let b = 1; single < 260; b++) {
    const plan = makeStage(words, b * 31, 1 + b % 3), R = rulesFor(plan.size, plan.level), lex = lexOf(plan.level), last = "GMOHDL"[b % 6], s = R.create(lex, b, {solo: true, plan: {...plan, fuel: 99, goals: [{type: "letter", what: "E", need: 3}, {type: "letter", what: "S", need: 2}, {type: "letter", what: last, need: 6}]}}); let dice = b; const rnd = n => (dice = dice * 1103515245 + 12345 & 0x7fffffff) % n;
    for (let k = 0; k < 24 && !R.over(s); k++) {
      const old = [...s.cells], swapped = R.offer(lex, s), open = R.lacking(s), all = R.readable(lex.tips, s.cells).filter(p => p.length >= R.MIN_LENGTH), own = l => all.filter(p => p.some(c => s.cells[c] === l)); assert.ok(swapped.length < 6); assert.ok(s.cells.every((l, c) => l === old[c] || swapped.includes(c) && R.VALUES[old[c]] && R.VALUES[l]), "Nur Buchstaben ändern sich"); assert.deepEqual(R.offer(lex, s), []); assert.ok(R.valid(copy(s)));
      assert.equal(R.sought(s), open.length === 1 ? open[0] : null); if (open.length === 1) { single++; if (swapped.length) turned++; assert.ok(own(open[0]).length, `Feld ${b}, Zug ${k}: ${open[0]}`); } else { together++; met += open.every(l => own(l).length); assert.ok(open.some(l => own(l).length)); }
      const x = s.cells.findIndex(R.isExtra), path = k % 2 ? all[rnd(all.length)] : own(open[0])[0] || all[0]; assert.ok((x >= 0 && k % 4 === 3 ? R.trigger(lex, s, x) : R.play(lex, s, path)).ok);
    }
  }
  assert.ok(turned < single * .2, `${turned} von ${single} mit sichtbarem Tausch`); assert.ok(met > together * .6, `Auch bei mehreren meist für jeden: ${met} von ${together}`);
});

test("Gesucht wird ein einziger Buchstabe: beim Sammeln, am Wortanfang und beides zusammen", () => {
  const R = createRules(8, "leicht"), start = (what, ...done) => ({type: "start", what, need: what.length, have: done.filter(Boolean).length, done}), letter = (what, need, have) => ({type: "letter", what, need, have}), sought = (...goals) => R.sought({goals});
  assert.equal(sought(letter("A", 5, 5), letter("S", 5, 5), letter("G", 5, 2)), "G"); assert.equal(sought(letter("A", 5, 4), letter("G", 5, 2)), null); assert.equal(sought(letter("G", 5, 5)), null);
  assert.equal(sought(start("SEE", true, false, false)), "E", "Zweimal derselbe ist nur einer"); assert.equal(sought(start("RAD", true, false, false)), null); assert.equal(sought(start("RAD", true, false, true)), "A");
  assert.equal(sought(start("RAD", true, false, true), letter("A", 3, 1)), "A"); assert.equal(sought(start("RAD", true, false, true), letter("G", 3, 1)), null); assert.equal(sought({type: "block", need: 5, have: 1}, letter("G", 3, 1)), "G"); assert.equal(R.sought({}), null);
});

test("Jeder verlorene Versuch macht das Level leichter, schwere nur in kleinen Schritten", () => {
  const thick = p => p.cells.reduce((n, l) => n + (+l || (l === WEED || l === SEED ? 1 : 0)), 0);
  for (let stage = 1; stage <= 30; stage++) {
    const plan = makeStage(words, 4, stage), kept = JSON.stringify(plan), R = rulesFor(plan.size, plan.level), lex = lexOf(plan.level); assert.equal(softer(plan, 0), plan); let last = plan;
    for (let tries = 1; tries <= 12; tries++) {
      const p = softer(plan, tries), name = `Stufe ${stage}, Versuch ${tries + 1}`; assert.deepEqual(p, softer(plan, tries)); assert.equal(p.fuel, plan.fuel, "Die Tropfen bleiben");
      const steps = [thick(last) - thick(p), (p.gifts || 0) - (last.gifts || 0), ...p.goals.map((g, i) => last.goals[i].need - g.need)]; assert.ok(steps.every(n => n >= 0) && (steps.some(n => n > 0) || tries > 8), `${name}: ${steps}`);
      p.goals.forEach((g, i) => { assert.ok(g.need > 0); if (g.type === "start" || g.type === "ladder") assert.equal(g.what.length, g.need); if (g.type === "score") assert.equal(g.need % 5, 0); });
      if (tries % 4 === 1) { const s = R.create(lex, tries, {solo: true, plan: p}); assert.ok(R.valid(copy(s)) && !R.won(s), name); }
      last = p;
    }
    assert.equal(JSON.stringify(plan), kept, "Das Level selbst bleibt unverändert");
  }
  const lost = (hard, tries) => 1 - softer({stage: 3, size: 8, level: "leicht", cells: Array(64).fill(null), goals: [{type: "score", need: 400}], fuel: 9, hard}, tries).goals[0].need / 400;
  for (const tries of [1, 3, 6, 12]) assert.ok(lost(0, tries) > lost(1, tries) + .02 && lost(1, tries) > lost(2, tries) + .01 && lost(2, tries) > .03, `Nach ${tries}: ${[0, 1, 2].map(h => lost(h, tries))}`); assert.ok(lost(2, 6) < .25, "Sehr schwer wird nicht leicht");
});

test("Am Ende zünden alle übrigen Extras von selbst und umsonst", () => {
  let s = staged(plain, score); s.cells[at(0, 0)] = R.BOMB; assert.equal(R.finale(lex, s).ok, false, "Erst am Ende");
  s = staged(plain, score, {fuel: 0}); assert.equal(R.finale(lex, s).ok, false, "Ohne Extras gibt es nichts zu zünden");
  s.cells[at(0, 0)] = R.BOMB; s.cells[at(0, 7)] = R.ROCKET; s.cells[at(6, 3)] = R.STORM; const before = s.score, r = R.finale(lex, s);
  assert.ok(r.ok); assert.equal(r.blasts.length, 3); assert.ok(r.points > 0 && s.score > before); assert.equal(s.fuel, 0); assert.ok(!s.cells.some(R.isExtra)); assert.ok(R.over(s) && R.valid(copy(s))); assert.equal(R.finale(lex, s).ok, false);
  /* Das zählt noch: Die letzte Aufgabe kann so gelingen */
  s = staged(plain, [{type: "boom", need: 2}], {fuel: 0}); s.cells[0] = R.BOMB; s.cells[7] = R.BOMB; assert.ok(R.finale(lex, s).ok); assert.ok(R.won(s));
  /* Ein getroffener Tautropfen bringt das Spiel wieder in Gang */
  s = staged(plain, score, {fuel: 0, hay: [at(1, 1)]}); s.cells[0] = R.BOMB; assert.ok(R.finale(lex, s).ok); assert.equal(s.fuel, 3); assert.ok(!R.over(s));
  /* Auch nach einem Sieg zünden sie noch */
  s = staged(plain, [{type: "boom", need: 1, have: 0}]); s.goals[0].have = 1; s.cells[0] = R.BOMB; assert.ok(R.won(s)); assert.ok(R.finale(lex, s).ok); assert.ok(R.won(s));
});

test("Ein gekauftes Extra ersetzt einen Buchstaben, ohne Punkte und ohne Tropfen", () => {
  for (const kind of [R.BOMB, R.ROCKET, R.STORM]) {
    const s = staged(plain, score, {hay: [at(7, 1)], star: at(7, 1)}), old = copy(s); assert.equal(R.put(s, at(7, 1), kind), true);
    assert.equal(s.cells[at(7, 1)], kind); assert.deepEqual([s.score, s.count, s.fuel, s.goals], [old.score, old.count, old.fuel, old.goals]); assert.ok(!s.hay.includes(at(7, 1))); assert.equal(s.star, null); assert.equal(s.bought, 1); assert.deepEqual(s.cells.filter((_, c) => c !== at(7, 1)), old.cells.filter((_, c) => c !== at(7, 1))); assert.ok(R.valid(copy(s)));
    assert.equal(R.put(s, at(7, 1), kind), false, "Nicht auf ein Extra"); assert.ok(R.trigger(lex, s, at(7, 1)).ok);
  }
  for (const l of [HOLE, SEED, BLOOM, WEED, "1", "3"]) { const s = staged(plain, score); s.cells[at(7, 7)] = l; const old = copy(s); assert.equal(R.put(s, at(7, 7), R.BOMB), false, l); assert.deepEqual(s, old); }
  assert.equal(R.put(staged(plain, score, {fuel: 0}), at(7, 1), R.BOMB), false, "Nach dem Ende nicht mehr"); assert.equal(R.put(staged(plain, score), at(7, 1), "E"), false); assert.equal(R.put(staged(plain, score), 99, R.BOMB), false);
  const s = staged(plain, score); for (const wrong of [-1, 1.5, "2"]) assert.ok(!R.valid({...copy(s), bought: wrong}) && !R.valid({...copy(s), gold: wrong})); assert.ok(R.valid({...copy(s), bought: 2, gold: 7}));
});

test("Die Lupe findet das längste Wort und das mit den meisten Punkten", () => {
  const word = (s, w) => w.path.map(c => s.cells[c]).join("");
  let s = staged({7: "SONNEBQX"}, score), f = R.search(["on", "onne", "sonne", "zebra"], s); assert.equal(word(s, f.longest), "SONNE"); assert.equal(f.best, f.longest);
  s = staged({7: "SONNEQQQ", 0: "QQQQQYPQ"}, score); f = R.search(["py", "pyq", "sonne", "yqp"], s); assert.equal(word(s, f.longest), "SONNE"); assert.equal(word(s, f.best).length, 3); assert.ok(f.best.points > f.longest.points);
  assert.equal(R.search(["zzz"], staged(plain, score)), null);
  for (let n = 1; n < 12; n++) {
    const s = R.create(lex, n * 7, {solo: true, goal: 1e5}), all = R.readable(list, s.cells).filter(p => p.length >= R.MIN_LENGTH), f = R.search(list, s);
    for (const w of [f.longest, f.best]) { assert.ok(R.isWord(list, w.path.map(c => s.cells[c]))); assert.equal(new Set(w.path).size, w.path.length); assert.ok(w.path.every((c, i) => !i || R.near(w.path[i - 1], c))); }
    assert.ok(all.every(p => p.length <= f.longest.path.length)); const before = s.score, r = R.play(lex, s, f.best.path); assert.ok(r.ok); assert.equal(Math.floor(s.score - before), Math.floor(f.best.points), "Angezeigte Punkte stimmen"); assert.ok(f.best.points >= f.longest.points);
  }
});

test("Freies Spiel: Extras zünden sich weiter an, immer gültig, sonst bleibt alles wie im Rennen", () => {
  const run = wild => { let lit = 0, words = 0, link = 0; for (let seed = 1; seed < 7; seed++) { const s = R.create(lex, seed, {solo: true, goal: 1e6, ...wild && {wild}}); for (let i = 0; i < 12; i++) {
    const all = R.readable(lex.tips, s.cells).filter(p => p.length >= R.MIN_LENGTH); if (!all.length) break; assert.ok(R.play(lex, s, all[(i * 5 + seed) % all.length]).ok); words++; assert.ok(R.valid(copy(s)));
    for (let k = 0; ; k++) { assert.ok(k < 60, "Jede Kette endet"); const c = s.fuse?.[0] ?? s.cells.findIndex(R.isExtra); if (c < 0) break; assert.ok(!s.fuse || s.fuse.every(c => R.isExtra(s.cells[c]))); const r = R.trigger(lex, s, c); assert.ok(r.ok); lit += r.chain; link = Math.max(link, r.link); assert.ok(R.valid(copy(s))); } } } return [lit / words, link]; };
  const [lit, link] = run(true), [few, one] = run(false); assert.ok(lit > few * 2, `Extras ${lit} statt ${few}`); assert.ok(link > 2); assert.equal(one, 1); assert.equal(R.create(lex, 3, {goal: 500}).wild, undefined);
});

test("Level geschafft: Jeder übrige Tropfen wird zu einem zufälligen Extra, dann zünden alle", () => {
  const seen = {}, won = more => { const s = staged(plain, [{type: "boom", need: 1}], more); s.goals[0].have = 1; return s; };
  for (let seed = 1; seed < 120; seed++) {
    const s = won({fuel: 5, seed}), before = s.score; assert.ok(R.due(s)); const gifts = R.pour(s); assert.equal(gifts.length, 5); assert.equal(new Set(gifts.map(g => g.cell)).size, 5); assert.ok(gifts.every(g => s.cells[g.cell] === g.kind)); assert.deepEqual([s.fuel, s.spare], [0, 5]); assert.ok(R.valid(copy(s)));
    for (const g of gifts) seen[g.kind] = (seen[g.kind] || 0) + 1; assert.deepEqual(R.pour(s), []); const r = R.finale(lex, s); assert.ok(r.ok && s.score > before); assert.equal(s.fuel, 0); assert.ok(!R.due(s) && R.won(s) && R.valid(copy(s)));
  }
  assert.equal(Object.keys(seen).length, 3); assert.ok(seen[R.BOMB] > seen[R.ROCKET] && seen[R.ROCKET] > seen[R.STORM], "Je stärker, desto seltener");
  for (const s of [staged(plain, score), won({fuel: 0}), won({extras: false})]) { const old = copy(s); assert.equal(R.due(s), false); assert.deepEqual(R.pour(s), []); assert.deepEqual(copy(s), old); }
});
