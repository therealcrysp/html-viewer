/* Spielregeln von Wortgarten ohne Browser prüfen: node --test tests/*.test.js */
const test = require("node:test"), assert = require("node:assert/strict"), {read, rulesOf, wordsOf} = require("./laden.js");
const {createRules, makeStage, rulesFor, MOTTOS} = rulesOf("wortgarten", "createRules, makeStage, rulesFor, MOTTOS", "de");
const packed = wordsOf("de"), {list} = packed;
const words = createRules(8, "mittel").lexicon(list, packed.common, packed.hard, packed.easy), lexOf = level => ({...words, tips: words.deal[level].tips});
const R = createRules(8, "leicht"), lex = lexOf("leicht"), copy = s => JSON.parse(JSON.stringify(s));
const HOLE = " ", SEED = "&", BLOOM = "+", WEED = "#", fixed = l => "123#=56789<([".includes(l);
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

test("Jedes Wort kostet einen Tropfen, auch ein voller Regenbogen, Tau bringt drei dazu", () => {
  let s = staged(plain, score); assert.equal(R.play(lex, s, row(7, 0, 5)).ok, true); assert.equal(s.fuel, 8);
  s = staged(plain, score, {hay: [at(7, 1)]}); const r = R.play(lex, s, row(7, 0, 5)); assert.equal(s.fuel, 11); assert.equal(r.points.dew, 3); assert.equal(r.points.hay, 0);
  s = staged({7: "BLUMENXQ", 6: "XXXXXXXQ"}, score); assert.ok(R.play(lex, s, row(7, 0, 6)).ok); assert.equal(s.fuel, 8);
  s = staged({7: "GARTENSQ"}, score); if (R.isWord(list, [..."GARTENS"])) { assert.ok(R.play(lex, s, row(7, 0, 7)).ok); assert.equal(s.fuel, 8); }
  s = staged({7: "KARTOFFE", 6: "XQXQXQLX"}, score); assert.ok(R.play(lex, s, [...row(7, 0, 8).slice(0, 7), at(6, 6), at(7, 7)]).ok === R.isWord(list, [..."KARTOFFLE"]));
  s = staged(plain, score, {fuel: 0}); assert.ok(R.over(s) && !R.won(s)); assert.equal(R.play(lex, s, row(7, 0, 5)).ok, false);
  s.cells[0] = R.BOMB; assert.ok(R.over(s), "Auch mit Extra ist Schluss"); assert.equal(R.trigger(lex, s, 0).ok, false);
});

test("Eis: Nachbarn knacken eine Schicht, darunter kommt nur schräg etwas nach, darüber bleibt alles liegen", () => {
  const s = staged({5: "12.....3", 6: "SONNEBQX", 7: "XXXXXXXX"}, [{type: "block", need: 3}]), above = at(4, 1), r = R.play(lex, s, row(6, 0, 5));
  assert.equal(s.goals[0].have, 1); assert.equal(s.cells[at(5, 1)], "1"); assert.equal(s.cells[at(5, 7)], "3"); const under = r.moves.find(m => m.to === at(6, 1)); assert.ok(under.way.some(c => c % 8 !== 1), "Unter das Eis geht es nur schräg"); assert.ok(r.moves.some(m => m.from === above && m.to === above), "Über dem Eis bleibt es liegen");
  assert.ok(R.settled(s)); assert.ok(!s.cells.includes("."), "Von den Seiten füllt sich alles");
});

/* Wo nichts hinkommt, bleibt es leer. Sonst fällt es wie Sand vom oberen Rand: erst gerade, dann schräg */
test("Neue Steine kommen nur vom Rand und fallen wie Sand", () => {
  const block = [{type: "block", need: 99}], flow = r => { for (const m of r.moves) { if (m.from < 0) assert.equal(((m.from % 8) + 8) % 8, ((m.way?.[0] ?? m.to) % 8 + 8) % 8, "Neues beginnt über seiner Spalte"); if (m.way) { assert.equal(m.way.at(-1), m.to); m.way.forEach((c, i) => { const p = m.way[i - 1]; if (i && c !== p) assert.ok(Math.floor(c / 8) - Math.floor(p / 8) === 1 && Math.abs((c + 8) % 8 - (p + 8) % 8) < 2, "Je Schritt ein Feld nach unten, gerade oder schräg"); }); } } };
  /* Eine Eisreihe über die ganze Breite: darunter bleibt es leer, bis sie bricht */
  let s = staged({5: "33333333", 6: "QQQQQQQQ", 7: "SONNEBQX"}, block), r = R.play(lex, s, row(7, 0, 5)); flow(r); assert.ok(R.settled(s) && R.valid(copy(s))); assert.equal(s.cells.filter(l => l === ".").length, 4, "Die Rakete bleibt liegen"); assert.ok(!r.moves.some(m => m.from < 0));
  const gap = s.cells.indexOf("."); assert.equal(R.put(s, gap, R.BOMB), false); { const mixed = copy(s); R.shuffle(lex, mixed); assert.equal(mixed.cells[gap], "."); } s.cells[at(5, 0)] = "1"; s.cells[at(4, 0)] = R.BOMB; r = R.trigger(lex, s, at(4, 0)); assert.ok(r.ok); flow(r); assert.ok(R.settled(s)); assert.deepEqual(s.cells.flatMap((l, c) => l === "." ? [c] : []), [at(6, 2), at(6, 3)], "Durch das Loch im Eis rieselt es so weit, wie die Schräge reicht"); assert.ok(r.moves.some(m => m.from < 0 && m.way));
  /* Ohne Hindernis fällt alles gerade */
  s = staged(plain, block); r = R.play(lex, s, row(7, 0, 5)); assert.ok(r.moves.every(m => !m.way && (m.to - m.from) % 8 === 0)); assert.ok(!s.cells.includes("."));
  /* Unkraut schließt den oberen Rand nie, ein Wichtel lässt nichts über einem leeren Feld hängen */
  s = staged({0: "QXQXQXQX", 1: "########", 7: "SONNEBQX"}, [{type: "weed", need: 8}]); for (let i = 0; i < 3; i++) { s.cells.splice(at(7, 0), 5, ..."SONNE"); R.play(lex, s, row(7, 0, 5)); } assert.ok(!s.cells.slice(0, 8).includes(WEED));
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

test("Extras: treffen Eis und Unkraut, zünden sich an, kosten einen Tropfen", () => {
  const s = staged({4: "...2#...", 5: "...*^...", 6: "........"}, [{type: "block", need: 1}, {type: "weed", need: 1}, {type: "boom", need: 4}]), r = R.trigger(lex, s, at(5, 3)); assert.ok(r.ok); assert.equal(r.chain, 2); assert.equal(s.fuel, 8);
  assert.deepEqual(s.goals.map(g => g.have), [0, 1, 2]); assert.ok(s.cells.includes("1"));
  for (const [more, left] of [[{fuel: 1}, 0], [{fuel: 1, hay: [at(5, 2)]}, 3]]) { const t = staged(plain, score, more); t.cells[at(5, 3)] = R.BOMB; assert.ok(R.trigger(lex, t, at(5, 3)).ok); assert.equal(t.fuel, left); assert.equal(R.over(t), !left, "Mit dem letzten Tropfen ist Schluss, außer es gibt Tau"); }
  const u = staged({7: "SONNEQXQ"}, score, {fuel: 1, still: true}); u.cells[0] = u.cells[7] = R.BOMB; assert.ok(R.trigger(lex, u, 0).ok); assert.ok(R.over(u) && u.stuck, "Im Rätsel auch"); assert.equal(R.trigger(lex, u, 7).ok, false);
});

/* Ein Feld aus lauter Q, unten liegt ein Wort: Zu den Aufgaben passt nichts */
const barren = (goals, more = {}) => { const s = staged({}, goals); s.cells = Array(64).fill("Q"); s.cells.splice(at(7, 0), 5, ..."SONNE"); return Object.assign(s, {star: null, hay: [], met: 0}, more); };

test("Liegende Buchstaben drehen sich erst nach drei Wörtern ohne etwas Passendes um, früher nur, wenn die Tropfen knapp werden", () => {
  const goal = [{type: "start", what: "TAG", need: 3}], fits = s => R.readable(lex.tips, s.cells).some(p => p.length >= R.MIN_LENGTH && "TAG".includes(s.cells[p[0]])), helped = more => { const s = barren(goal, more), n = R.offer(lex, s).length; assert.equal(n > 0, fits(s)); assert.ok(R.valid(copy(s))); if (n) assert.equal(s.met, s.count); return n > 0; };
  for (const [count, help] of [[0, false], [1, false], [2, false], [3, true]]) assert.equal(helped({count}), help, `${count} Wörter lang nichts Passendes`);
  assert.equal(helped({count: 1, fuel: 4}), false, "Ein Tropfen mehr als nötig"); assert.equal(helped({count: 1, fuel: 3}), true, "Jetzt zählt jedes Wort"); assert.equal(helped({count: 1, fuel: 3, hay: [at(7, 1)]}), false, "Der Tau bringt noch Tropfen"); assert.equal(helped({cells: Array(64).fill("Q")}), true, "Gar kein Wort im Feld"); assert.equal(helped({met: undefined}), true, "Spielstand von früher");
});

test("Kommt man an die Biene nicht mehr heran, fliegt sie von selbst weiter, und kein Buchstabe dreht sich um", () => {
  const s = barren([{type: "bee", need: 2}], {bee: at(2, 3)}), old = [...s.cells]; assert.deepEqual(R.offer(lex, s), []); assert.deepEqual(s.cells, old); assert.ok(row(7, 0, 5).includes(s.bee)); const seat = s.bee; R.offer(lex, s); assert.equal(s.bee, seat, "Dort bleibt sie sitzen"); assert.ok(R.valid(copy(s)));
});

test("Toter Fleck: Erst wenn es ihn sechs Wörter lang gibt, wird daraus eine kleine Bombe", () => {
  const s = barren(score); for (let n = 0; n < 6; n++) { s.count = n; assert.equal(R.mend(lex, s), -1); assert.ok(R.valid(copy(s))); } s.count = 6; assert.ok(R.mend(lex, s) >= 0); assert.equal(s.cells.filter(l => l === "%").length, 1); s.count = 20; assert.equal(R.mend(lex, s), -1, "Höchstens eine auf einmal");
  const t = barren(score), dead = [...t.cells], fresh = R.create(lex, 4, {solo: true}).cells; R.mend(lex, t); t.count = 5; t.cells = fresh; if (R.mend(lex, t) < 0) { t.cells = dead; t.count = 6; assert.equal(R.mend(lex, t), -1, "Zwischendurch war er weg"); }
});

test("Anfangsbuchstaben: Meistens liegt zu einem offenen ein Wort im Feld, nie lange keins, und selten drehen sich dafür Buchstaben um", () => {
  let checked = 0, turned = 0, none = 0;
  for (let b = 1; checked < 220; b++) {
    const stage = 9 + b * 7 % 140, plan = makeStage(words, b * 31, 1 + b % 3), R = rulesFor(plan.size, plan.level), lex = lexOf(plan.level), what = ["REGEN", "STERN", "WALD", "KRAKE", "BERG"][b % 5];
    const s = R.create(lex, b, {solo: true, plan: {...plan, stage, fuel: 99, goals: [{type: "start", what, need: what.length}]}}); let dice = b; const rnd = n => (dice = dice * 1103515245 + 12345 & 0x7fffffff) % n;
    const ready = () => R.readable(lex.tips, s.cells).filter(p => p.length >= R.MIN_LENGTH && R.missing(s).includes(s.cells[p[0]])); assert.ok(ready().length, `Feld ${b} am Anfang`); let last = 0;
    for (let k = 0; k < 12 && !R.over(s); k++) {
      const all = R.readable(lex.tips, s.cells).filter(p => p.length >= R.MIN_LENGTH), x = s.cells.findIndex(R.isExtra), before = [...s.cells], open = R.missing(s), path = k % 3 ? all[rnd(all.length)] : ready()[0] || all[0], r = x >= 0 && k % 4 === 3 ? R.trigger(lex, s, x) : R.play(lex, s, path); assert.ok(r.ok); if (r.letters && open.includes(before[path[0]])) assert.ok(s.goals[0].have > 0);
      if (R.over(s)) break; const old = [...s.cells], swapped = R.offer(lex, s); if (swapped.length) turned++; assert.ok(swapped.length < 6); assert.ok(s.cells.every((l, c) => l === old[c] || swapped.includes(c) && R.VALUES[old[c]] && R.VALUES[l]), "Nur Buchstaben ändern sich"); if (ready().length) last = s.count; else none++; assert.ok(s.count - last < 3, `Feld ${b}, Zug ${k}`); assert.deepEqual(R.offer(lex, s), []); assert.ok(R.valid(copy(s))); checked++;
    }
  }
  assert.ok(turned < checked * .03, `${turned} von ${checked} mit sichtbarem Tausch`); assert.ok(none < checked * .2, `${none} von ${checked} ohne passendes Wort`);
  const plain = R.create(lex, 5, {solo: true}), old = copy(plain); assert.deepEqual(R.offer(lex, plain), []); assert.deepEqual(copy(plain), old, "Ohne solche Aufgabe ändert sich nichts");
});

test("Buchstaben sammeln: Ist nur noch einer offen, liegt meistens ein Wort damit im Feld und nie lange keins", () => {
  let single = 0, turned = 0, together = 0, met = 0, none = 0;
  for (let b = 1; single < 260; b++) {
    const plan = makeStage(words, b * 31, 1 + b % 3), R = rulesFor(plan.size, plan.level), lex = lexOf(plan.level), last = "GMOHDL"[b % 6], s = R.create(lex, b, {solo: true, plan: {...plan, fuel: 99, goals: [{type: "letter", what: "E", need: 3}, {type: "letter", what: "S", need: 2}, {type: "letter", what: last, need: 6}]}}); let dice = b; const rnd = n => (dice = dice * 1103515245 + 12345 & 0x7fffffff) % n; let last1 = 0;
    for (let k = 0; k < 24 && !R.over(s); k++) {
      const old = [...s.cells], swapped = R.offer(lex, s), open = R.lacking(s), all = R.readable(lex.tips, s.cells).filter(p => p.length >= R.MIN_LENGTH), own = l => all.filter(p => p.some(c => s.cells[c] === l)); assert.ok(swapped.length < 6); assert.ok(s.cells.every((l, c) => l === old[c] || swapped.includes(c) && R.VALUES[old[c]] && R.VALUES[l]), "Nur Buchstaben ändern sich"); assert.deepEqual(R.offer(lex, s), []); assert.ok(R.valid(copy(s)));
      assert.equal(R.sought(s), open.length === 1 ? open[0] : null); if (swapped.length) turned++; if (open.some(l => own(l).length)) last1 = s.count; else none++; assert.ok(s.count - last1 < 3, `Feld ${b}, Zug ${k}: ${open}`); if (open.length === 1) single++; else { together++; met += open.every(l => own(l).length); }
      const x = s.cells.findIndex(R.isExtra), path = k % 2 ? all[rnd(all.length)] : own(open[0])[0] || all[0]; assert.ok((x >= 0 && k % 4 === 3 ? R.trigger(lex, s, x) : R.play(lex, s, path)).ok);
    }
  }
  assert.ok(turned < (single + together) * .03, `${turned} von ${single + together} mit sichtbarem Tausch`); assert.ok(none < single * .2, `${none} von ${single} ohne passendes Wort`); assert.ok(met > together * .6, `Auch bei mehreren meist für jeden: ${met} von ${together}`);
});

test("Gesucht wird ein einziger Buchstabe: beim Sammeln, am Wortanfang und beides zusammen", () => {
  const R = createRules(8, "leicht"), start = (what, ...done) => ({type: "start", what, need: what.length, have: done.filter(Boolean).length, done}), letter = (what, need, have) => ({type: "letter", what, need, have}), sought = (...goals) => R.sought({goals});
  assert.equal(sought(letter("A", 5, 5), letter("S", 5, 5), letter("G", 5, 2)), "G"); assert.equal(sought(letter("A", 5, 4), letter("G", 5, 2)), null); assert.equal(sought(letter("G", 5, 5)), null);
  assert.equal(sought(start("SEE", true, false, false)), "E", "Zweimal derselbe ist nur einer"); assert.equal(sought(start("RAD", true, false, false)), null); assert.equal(sought(start("RAD", true, false, true)), "A");
  assert.equal(sought(start("RAD", true, false, true), letter("A", 3, 1)), "A"); assert.equal(sought(start("RAD", true, false, true), letter("G", 3, 1)), null); assert.equal(sought({type: "block", need: 5, have: 1}, letter("G", 3, 1)), "G"); assert.equal(R.sought({}), null);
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

test("Ein gekauftes Extra ersetzt einen Buchstaben, bringt keine Punkte und kostet einen Tropfen", () => {
  for (const kind of [R.BOMB, R.ROCKET, R.STORM]) {
    const s = staged(plain, score, {hay: [at(7, 1)], star: at(7, 1)}), old = copy(s); assert.equal(R.put(s, at(7, 1), kind), true);
    assert.equal(s.cells[at(7, 1)], kind); assert.deepEqual([s.score, s.count, s.fuel, s.goals], [old.score, old.count + 1, old.fuel - 1, old.goals]); assert.ok(!s.hay.includes(at(7, 1))); assert.equal(s.star, null); assert.equal(s.bought, 1); assert.deepEqual(s.cells.filter((_, c) => c !== at(7, 1)), old.cells.filter((_, c) => c !== at(7, 1))); assert.ok(R.valid(copy(s)));
    assert.equal(R.put(s, at(7, 1), kind), false, "Nicht auf ein Extra"); assert.ok(R.trigger(lex, s, at(7, 1)).ok);
  }
  for (const l of [HOLE, SEED, BLOOM, WEED, "1", "3"]) { const s = staged(plain, score); s.cells[at(7, 7)] = l; const old = copy(s); assert.equal(R.put(s, at(7, 7), R.BOMB), false, l); assert.deepEqual(s, old); }
  assert.equal(R.put(staged(plain, score, {fuel: 0}), at(7, 1), R.BOMB), false, "Nach dem Ende nicht mehr"); assert.equal(R.put(staged(plain, score), at(7, 1), "E"), false); assert.equal(R.put(staged(plain, score), 99, R.BOMB), false);
  const s = staged(plain, score); for (const wrong of [-1, 1.5, "2"]) assert.ok(!R.valid({...copy(s), bought: wrong}) && !R.valid({...copy(s), gold: wrong})); assert.ok(R.valid({...copy(s), bought: 2, gold: 7}));
});

test("Der letzte Tropfen für ein Extra: Es zündet noch, danach ist gewonnen oder verloren", () => {
  for (const [need, won] of [[1, true], [50, false]]) {
    const s = staged(plain, [{type: "boom", need}], {fuel: 1}); assert.ok(R.put(s, at(5, 5), R.ROCKET)); assert.equal(s.fuel, 0); assert.ok(R.over(s) && R.due(s)); assert.ok(R.finale(lex, s).ok); assert.equal(R.won(s), won); assert.ok(R.over(s) && !R.due(s));
  }
  const free = R.create(lex, 3, {solo: true, goal: 1e5}), cell = free.cells.findIndex((l, c) => R.VALUES[l] && !free.hay.includes(c)); assert.ok(R.put(free, cell, R.BOMB)); assert.equal(free.count, 1, "Im freien Spiel zählt es als Wort");
});

test("Käufe aus Mein Garten kommen genau einmal als Münzen zurück, der alte Stand bleibt liegen", () => {
  const open = saved => new Function("localStorage", "parse", "whole", "solo", "trail", `${read("wortgarten/muenzen.js")}; return bag`)({getItem: k => saved[k] ?? null, setItem: (k, v) => { saved[k] = v; }}, t => { try { return JSON.parse(t) || {}; } catch (e) { return {}; } }, n => Number.isInteger(n) && n >= 0 && n < 1e6 ? n : 0, false, false);
  const garden = JSON.stringify({beds: ["bench", "", "pond", "quatsch"], shed: {bench: 1, flowers: 2, bush: -3, __proto__: 5}}), saved = {"wortregen-beutel": JSON.stringify({coins: 7}), "wortregen-garten": garden};
  assert.equal(open(saved).coins, 7 + 40 + 80 + 40 + 20); assert.equal(open(saved).coins, 187, "nur einmal"); assert.equal(saved["wortregen-garten"], garden); assert.equal(open({}).coins, 0); for (const odd of ["", "[]", "{\"beds\":3,\"shed\":null}"]) assert.equal(open({"wortregen-garten": odd}).coins, 0);
});

test("Die Lupe findet das längste Wort und das mit den meisten Punkten", () => {
  const word = (s, w) => w.path.map(c => s.cells[c]).join("");
  let s = staged({7: "SONNEBQX"}, score), f = R.search(["on", "onne", "sonne", "zebra"], s); assert.equal(word(s, f.longest), "SONNE"); assert.equal(f.best, f.longest);
  s = staged({7: "SONNEQQQ", 0: "QQQQQPYQ"}, score); f = R.search(["py", "pyq", "sonne"], s); assert.equal(word(s, f.longest), "SONNE"); assert.equal(word(s, f.best).length, 3); assert.ok(f.best.points > f.longest.points);
  assert.equal(R.search(["zzz"], staged(plain, score)), null);
  s = staged({7: "SONNEBQX", 5: "QQQTREAW"}, score); f = R.search(["sonne", "waert", "waer", "waeret"], s); assert.equal(word(s, f.longest), "SONNE"); /* Rückwärts nur, wenn es sonst nichts gibt */ s = staged({5: "QQNEDROQ"}, score); assert.equal(word(s, R.search(["orden"], s).longest), "ORDEN");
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

test("Das Feld legt keine Wörter rückwärts an und schlägt keine vor, spielen darf man sie", () => {
  let ahead = 0, back = 0; for (let seed = 1; seed < 30; seed++) {
    const s = R.create(lex, seed * 11, {solo: true, goal: 1e5}); for (const p of R.readable(lex.tips, s.cells)) assert.ok(R.isForward(p)); const lines = f => { let n = 0; for (let r = 0; r < 8; r++) for (let k = 0; k < 8; k++) for (let len = 4; k + len <= 8; len++) { const way = row(r, k, len); n += lex.tips.includes(f(way).map(c => s.cells[c].toLowerCase()).join("")); } return n; };
    ahead += lines(w => w); back += lines(w => [...w].reverse());
  }
  assert.ok(ahead > 60 && back < ahead * .12, `vorwärts ${ahead}, rückwärts zufällig ${back}`);
  const flower = () => staged({7: "EMULBSQX"}, score), way = row(7, 0, 5).reverse(); assert.ok(R.play(lex, flower(), way).ok, "BLUME rückwärts"); assert.equal(R.findWord(["blume"], flower().cells, 3, true), null); { const s = flower(), p = R.findWord(["blume"], s.cells); assert.equal(p.map(c => s.cells[c]).join(""), "BLUME"); assert.ok(!R.isForward(p)); }
});

/* ---------- Besondere Felder ---------- */
test("Eingefrorene Buchstaben: im Wort tauen sie auf und bleiben, vorher halten sie alles auf", () => {
  const goal = [{type: "frost", need: 2}], s = staged({7: "SONNEBQX", 6: "QQQQQQQQ"}, goal, {frost: [at(7, 2), at(3, 6)]}), old = [...s.cells]; assert.ok(R.valid(copy(s)));
  const r = R.play(lex, s, row(7, 0, 5)); assert.ok(r.ok); assert.deepEqual(r.thawed, [at(7, 2)]); assert.equal(s.cells[at(7, 2)], "N"); assert.deepEqual(s.frost, [at(3, 6)]); assert.equal(s.goals[0].have, 1); assert.equal(s.cells[at(7, 4)], R.ROCKET, "Das Extra liegt trotzdem da");
  assert.ok(r.moves.some(m => m.from === at(7, 2) && m.to === at(7, 2))); assert.ok(r.moves.some(m => m.from === at(6, 0) && m.to === at(7, 0)));
  /* Darunter kommt es von der Seite, darüber bleibt alles liegen */
  const t = staged({7: "QQQQQQTA", 6: "QQQQQQQG"}, goal, {frost: [at(5, 7)]}), above = [0, 1, 2, 3, 4, 5].map(r => t.cells[at(r, 7)]); assert.ok(R.play(lex, t, [at(7, 6), at(7, 7), at(6, 7)]).ok); assert.deepEqual([0, 1, 2, 3, 4, 5].map(r => t.cells[at(r, 7)]), above); assert.deepEqual(t.frost, [at(5, 7)]);
  /* Eine Bombe taut sie auf, Mischen und Einsetzen lassen sie in Ruhe */
  const u = staged(plain, goal, {frost: [at(4, 4)]}); u.cells[at(4, 3)] = R.BOMB; const l = u.cells[at(4, 4)]; assert.equal(R.put(u, at(4, 4), R.BOMB), false); R.shuffle(lex, u); assert.equal(u.cells[at(4, 4)], l); const x = u.cells.indexOf(R.BOMB), b = R.trigger(lex, u, x); assert.ok(b.ok); if (R.near(x, at(4, 4))) assert.deepEqual(u.frost, []); assert.ok(old.length);
  const v = staged(plain, goal, {frost: [at(4, 4)]}); v.cells[at(4, 3)] = R.BOMB; assert.deepEqual(R.trigger(lex, v, at(4, 3)).hits, [at(4, 4)]); assert.deepEqual([v.frost, v.cells[at(4, 4)] !== R.BOMB, v.goals[0].have], [[], true, 1]);
});

test("Trockene Erde: gegossen wird genau da, wo ein Buchstabe gebraucht wurde", () => {
  const dry = [at(7, 0), at(7, 3), at(6, 0), at(2, 2)], s = staged(plain, [{type: "dry", need: 4}], {dry}); assert.ok(R.valid(copy(s))); assert.ok(R.play(lex, s, row(7, 0, 5)).ok); assert.deepEqual(s.dry, [at(6, 0), at(2, 2)]); assert.equal(s.goals[0].have, 2);
  s.cells[at(2, 1)] = R.BOMB; assert.ok(R.trigger(lex, s, at(2, 1)).ok); assert.deepEqual(s.dry, [at(6, 0)]); assert.equal(s.goals[0].have, 3); for (const wrong of [[1, 1], [99], [-1], "x"]) assert.ok(!R.valid({...copy(s), dry: wrong}));
});

test("Wurzeln und Ranken: Mit der letzten Wurzel verschwinden alle Ranken", () => {
  const s = staged({7: "SONNEBQX", 6: "5=Q=6QQQ", 5: "Q=QQ=QQQ"}, [{type: "root", need: 2}]); let r = R.play(lex, s, row(7, 0, 5)); assert.ok(r.ok); assert.deepEqual([...r.hits].sort((a, b) => a - b), [at(6, 0), at(6, 4)]); assert.deepEqual(r.swept, []); assert.equal(s.goals[0].have, 1); assert.equal(s.cells[at(6, 4)], "5"); assert.equal(s.cells.filter(l => l === "=").length, 4, "Ranken selbst lassen sich nicht treffen");
  s.cells[at(6, 5)] = R.BOMB; r = R.trigger(lex, s, at(6, 5)); assert.equal(r.swept.length, 4); assert.ok(!s.cells.some(l => "=56".includes(l))); assert.ok(R.won(s)); assert.ok(R.valid(copy(s)));
});

test("Die Raupe frisst sich nach unten und wird am Boden zum Schmetterling", () => {
  const s = staged({7: "SONNEBQX"}, score); s.cells[at(5, 7)] = "~"; s.cells[at(6, 7)] = "Q"; const r = R.play(lex, s, row(7, 0, 5)); assert.ok(r.ok); assert.deepEqual(r.eaten, [at(6, 7)]); assert.equal(s.cells[at(6, 7)], "~"); assert.equal(s.cells[at(7, 7)], "X"); assert.ok(R.valid(copy(s)));
  for (const [i, l] of [..."SONNE"].entries()) s.cells[at(7, i)] = l; const q = R.play(lex, s, row(7, 0, 5)); assert.deepEqual(q.eaten, [at(7, 7)]); assert.ok([R.ROCKET, R.BOMB].includes(s.cells[at(7, 7)])); assert.ok(!s.cells.includes("~"));
  for (const prize of [undefined, R.ROCKET, R.BOMB, R.STORM]) for (let seed = 1; seed < 30; seed++) { // Im Rätsel steht vorher fest, was Raupe und Knospe hinterlassen
    const cells = [..."........".repeat(6), ..."..<...~.", ..."SONNEBXX"], x = R.create(lex, seed, {solo: true, plan: {stage: 20, fuel: 2, cells, goals: [{type: "dry", need: 1}], dry: [at(7, 0)], still: true, prize}}); assert.ok(R.valid(copy(x))); x.cells[at(7, 6)] = ".";
    R.play(lex, x, row(7, 0, 5)); const left = x.cells.filter(R.isExtra); assert.ok(left.filter(l => l === (prize || R.BOMB)).length >= 2, `${prize}: ${x.cells.join("")}`);
  }
  assert.ok(!R.valid({...copy(s), prize: "E"}));
  for (const l of ["2", "=", "&", R.BOMB, "#"]) { const t = staged(plain, [{type: "weed", need: 1}]); t.cells[at(5, 7)] = "~"; t.cells[at(6, 7)] = l; const r = R.play(lex, t, row(7, 0, 5)); assert.equal(r.eaten.length, +(l === "#"), l); if (l === "#") assert.ok(R.won(t), "Unkraut frisst sie auch"); }
});

test("Der Frostwichtel braucht drei Treffer, springt nach jedem Wort weiter und lässt einen eingefrorenen Buchstaben zurück", () => {
  let near = 0; for (let seed = 1; seed < 40; seed++) {
    const t = staged(plain, [{type: "gnome", need: 3}], {seed}); t.cells[at(2, 6)] = "9"; for (let n = 1; n < 4; n++) { t.cells.splice(at(7, 0), 5, ..."SONNE"); t.hay = []; t.frost = t.frost?.filter(c => c < at(7, 0)); const g = t.cells.indexOf("9"), was = t.goals[0].have; if (g < 0 || g >= at(6, 0)) break; const {leaps} = R.play(lex, t, row(7, 0, 5)); if (t.goals[0].have > was) break; assert.equal(leaps.length, 1, `Auch ohne Treffer, Wort ${n}`); assert.notEqual(leaps[0].to, g); const ways = R.readable(lex.tips, t.cells).filter(p => p.length >= R.MIN_LENGTH); near += R.beside(leaps[0].to).some(c => ways.some(p => p.includes(c))) ? 1 : -9; }
    const s = staged(plain, [{type: "gnome", need: 3}], {seed}); s.cells[at(6, 2)] = "9"; const r = R.play(lex, s, row(7, 0, 5)); assert.ok(r.ok); assert.equal(s.goals[0].have, 1); assert.equal(r.leaps.length, 1); const {from, to} = r.leaps[0]; assert.equal(from, at(6, 2)); assert.equal(s.cells[to], "8"); assert.ok(R.VALUES[s.cells[from]]); assert.deepEqual(s.frost, [from]); assert.ok(!R.highest(s.cells, to)); assert.ok(R.valid(copy(s)));
    for (let k = 0; k < 2; k++) { const g = s.cells.findIndex(l => "789".includes(l)), n = [g - 1, g + 1].find(c => (c >> 3) === (g >> 3)); s.frost = []; s.cells[n] = R.BOMB; assert.ok(R.trigger(lex, s, n).ok); } assert.ok(R.won(s)); assert.ok(!s.cells.some(l => "789".includes(l)));
  } assert.ok(near > 40, `Neben ihm liegt fast immer ein Wort: ${near}`);
});

test("Knospen: Jedes Wort daneben und jedes Extra öffnet sie ein Stück, dann wird daraus ein Extra", () => {
  const s = staged({6: "..[.....", 7: "SONNEBQX"}, [{type: "bud", need: 1}]), bud = at(6, 2); assert.ok(R.valid(copy(s)));
  for (const left of ["(", "<"]) { const r = R.play(lex, s, row(7, 0, 5)); assert.ok(r.hits.includes(bud)); assert.equal(s.cells[bud], left); assert.equal(s.goals[0].have, 0); s.cells.splice(at(7, 0), 5, ..."SONNE"); s.hay = []; }
  R.play(lex, s, row(7, 0, 5)); assert.equal(s.goals[0].have, 1); assert.ok(R.isExtra(s.cells[at(7, 2)]), "Das Extra liegt an ihrer Stelle und fällt"); assert.ok(R.won(s)); assert.ok(R.valid(copy(s)));
  const t = staged({6: "..(*....", 7: "SONNEBQX"}, [{type: "bud", need: 1}]), r = R.trigger(lex, t, at(6, 3)); assert.ok(r.ok); assert.equal(t.cells[bud], "<"); assert.equal(r.chain, 1);
});

test("Die Biene sitzt auf einem Buchstaben, fällt mit ihm und fliegt nach einem Wort damit weiter", () => {
  for (let seed = 1; seed < 40; seed++) {
    const s = staged(plain, [{type: "bee", need: 2}], {seed, bee: at(7, 1)}), on = () => R.VALUES[s.cells[s.bee]] > 0 && !s.hay.includes(s.bee) && s.star !== s.bee; assert.ok(R.valid(copy(s)));
    R.play(lex, s, row(7, 0, 5)); assert.equal(s.goals[0].have, 1); assert.ok(on(), "Sie sitzt gleich auf dem nächsten");
    s.cells.splice(at(7, 0), 5, ..."SONNE"); s.hay = []; s.bee = at(5, 2); R.play(lex, s, row(7, 0, 5)); assert.equal(s.goals[0].have, 1, "Ohne ihren Buchstaben zählt es nicht"); assert.equal(s.bee, at(6, 2));
    s.cells[at(6, 3)] = R.BOMB; R.trigger(lex, s, at(6, 3)); assert.equal(s.goals[0].have, 1, "Eine Explosion verscheucht sie nur"); assert.ok(on()); s.cells[s.bee === at(0, 0) ? at(0, 1) : at(0, 0)] = "E"; const c = s.bee; assert.ok(R.put(s, c, R.BOMB)); assert.equal(s.bee, -1); R.perch(lex, s); assert.ok(on());
    s.cells.splice(at(7, 0), 5, ..."SONNE"); s.hay = []; s.bee = at(7, 0); R.play(lex, s, row(7, 0, 5)); assert.ok(R.won(s)); assert.equal(s.bee, -1, "Danach bleibt sie weg"); assert.ok(R.valid(copy(s)));
  }
});

test("Wortkette: Jedes Wort beginnt mit dem letzten Buchstaben des vorigen, seltene Enden zählen nicht", () => {
  const s = staged(plain, [{type: "chain", need: 4}]), g = s.goals[0], word = w => { s.cells.splice(at(7, 0), w.length, ...w); s.hay = []; s.star = null; assert.ok(R.play(lex, s, row(7, 0, w.length)).ok, w); return [g.have, g.last]; };
  assert.deepEqual(R.missing(s), []); assert.deepEqual(word("SONNE"), [1, "E"]); assert.deepEqual(R.missing(s), ["E"]); assert.equal(R.sought(s), "E"); assert.deepEqual(word("GARTEN"), [1, "E"], "Passt nicht, schadet aber auch nicht"); assert.deepEqual(word("ENDE"), [2, "E"]); assert.deepEqual(word("ERDE"), [3, "E"]);
  assert.equal(R.linkOf([..."TABU"]), "B"); assert.equal(R.linkOf([..."HAUS"]), "S"); s.fuel = 9; assert.deepEqual(word("ENTE"), [4, "E"]); assert.ok(R.won(s)); assert.deepEqual(R.missing(s), []); assert.ok(R.valid(copy(s)));
});

test("Pflanzenschild: Jeder Buchstabe füllt höchstens eine Stelle, auch Explosionen sammeln", () => {
  const s = staged(plain, [{type: "name", what: "NELKE", need: 5}]), g = s.goals[0]; R.play(lex, s, row(7, 0, 5)); assert.deepEqual(g.done, [true, true, false, false, false]); assert.equal(g.have, 2); assert.deepEqual(R.gaps(s), ["L", "K", "E"]); assert.equal(R.sought(s), null);
  s.cells.splice(at(7, 0), 6, ..."EKELQX"); s.cells[at(7, 5)] = R.BOMB; s.cells[at(7, 4)] = "L"; for (const c of [at(6, 4), at(6, 5), at(6, 6), at(7, 6)]) s.cells[c] = "Q"; s.hay = []; R.trigger(lex, s, at(7, 5)); assert.deepEqual(g.done, [true, true, true, false, false]); assert.ok(R.valid(copy(s)));
  g.done = [true, true, true, false, true]; g.have = 4; assert.equal(R.sought(s), "K", "Der letzte wird hervorgehoben");
});

test("Zur Wortkette und zum Pflanzenschild liegt meistens ein Wort im Feld und nie lange keins, zur Biene fast immer", () => {
  const seen = {chain: 0, bee: 0, name: 0}; let turned = 0, all = 0, lost = 0, none = 0, pairs = 0, met = 0;
  for (let b = 1; Object.values(seen).some(n => n < 90); b++) {
    const type = ["chain", "bee", "name"][b % 3], plan = makeStage(words, b * 31, 1 + b % 3), R = rulesFor(plan.size, plan.level), lex = lexOf(plan.level), what = ["KLEE", "TULPE", "GINKGO", "DISTEL"][b % 4], s = R.create(lex, b, {solo: true, plan: {...plan, fuel: 99, goals: [{type, need: type === "name" ? what.length : 6, ...type === "name" && {what}}]}}); let dice = b; const rnd = n => (dice = dice * 1103515245 + 12345 & 0x7fffffff) % n; let last = 0;
    for (let k = 0; k < 14 && !R.over(s); k++) {
      const swapped = R.offer(lex, s), g = s.goals[0], can = R.readable(lex.tips, s.cells).filter(p => p.length >= R.MIN_LENGTH), open = R.gaps(s); all++; turned += !!swapped.length; assert.ok(R.valid(copy(s)));
      const fits = p => type === "chain" ? !g.last || s.cells[p[0]] === g.last : type === "bee" ? p.includes(s.bee) : p.some(c => open.includes(s.cells[c])), ready = can.filter(fits); seen[type]++; if (ready.length) last = s.count; if (type !== "bee") { none += !ready.length; assert.ok(s.count - last < 3, `${type}, Feld ${b}, Zug ${k}`); } else lost += !ready.length; if (type === "name" && open.length === 2) { pairs++; met += open.every(l => can.some(p => p.some(c => s.cells[c] === l))); }
      const x = s.cells.findIndex(R.isExtra), way = (k % 2 && ready[0]) || can[rnd(can.length)], was = g.have; if (x >= 0 && k % 4 === 3) { assert.ok(R.trigger(lex, s, x).ok); continue; } const right = fits(way); assert.ok(R.play(lex, s, way).ok); if (type !== "name") assert.equal(g.have - was, +right);
    }
  }
  assert.ok(turned < all * .03, `${turned} von ${all} mit sichtbarem Tausch`); assert.ok(none < all * .2, `${none} von ${all} ohne passendes Wort`); assert.ok(lost < seen.bee * .03, `${lost} von ${seen.bee} ohne Wort für die Biene`); assert.ok(pairs > 9 && met > pairs * .6, `Zu den letzten beiden meist je eins: ${met} von ${pairs}`);
});

test("Zu Eis, Wurzeln, Erde, Knospen und Eingefrorenem liegt immer ein Wort bereit", () => {
  for (let b = 1; b < 40; b++) {
    const type = ["block", "root", "dry", "frost", "gnome", "bud"][b % 6], spots = [at(6, 6), at(2, 1)], cells = Array(64).fill(null); if (type === "frost") spots.forEach(c => { cells[c] = "o"; }); else if (type !== "dry") spots.forEach(c => { cells[c] = {block: "2", root: "6", gnome: "8", bud: "("}[type]; });
    const s = R.create(lex, b, {solo: true, plan: {stage: 3, fuel: 9, cells, goals: [{type, need: 2}], ...type === "dry" && {dry: spots}}}), near = type === "dry" || type === "frost" ? spots : spots.flatMap(R.beside); assert.ok(R.readable(lex.tips, s.cells).some(p => p.length >= R.MIN_LENGTH && p.some(c => near.includes(c))), `${type}, Feld ${b}`);
  }
});

test("Endlos (goal 0): nie gewonnen, keine Punktesumme, Wörter zählen weiter", () => {
  const s = R.create(lex, 99, {solo: true, goal: 0, wild: true}), p = R.readable(lex.tips, s.cells).find(p => p.length >= R.MIN_LENGTH), r = R.play(lex, s, p); assert.ok(r.ok && r.points.total > 0); assert.ok(s.score < 1); assert.deepEqual([s.count, R.won(s), R.over(s), !!R.valid(copy(s))], [1, false, false, true]);
});
