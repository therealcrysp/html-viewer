/* Prüft die kleinen Vorführungen vor den Leveln ohne Browser: node --test tests/vorfuehrung.test.js */
const test = require("node:test"), assert = require("node:assert/strict"), {read, packOf, rulesOf, wordsOf, LANGS} = require("./laden.js");
const load = (game, lang) => { const {T} = packOf(["gemeinsam/sprache/*.js", `${game}/sprache/*.js`], lang); return {T, ...new Function("T", `"use strict"; ${read("gemeinsam/baukasten.js")}; ${read(`${game}/regeln.js`)}; ${read(`${game}/bauplaene.js`)}; ${read(`${game}/level.js`)}; const SMALL = 4; ${read(`${game}/vorfuehrung.js`)}; return {SCENES, TINY, layOut}`)(T)}; };
const digit = text => +text.match(/(\d)\D*$/)[1]; // Die letzte Zahl im Text

test("Zu jedem Element und zu den Grundlagen gibt es eine Vorführung", () => {
  for (const game of ["sternreise", "wortgarten"]) for (const lang of LANGS) { const {T, SCENES} = load(game, lang); assert.deepEqual(Object.keys(SCENES), [...Object.keys(T.basics), ...Object.keys(T.hurdles)], `${game} ${lang}`); assert.equal(Object.keys(T.basics).length, 3); }
});

test("Sternreise: Jede Szene zeigt genau, was sie soll", () => {
  const {T, SCENES, TINY: R, layOut} = load("sternreise", "de"), seen = [];
  const run = key => { const s = layOut(key); assert.ok(!R.matches(s.cells).length, `${key}: Am Anfang passt schon etwas zusammen`); return SCENES[key].moves.map(m => { const r = m.length > 1 ? R.play(s, ...m) : R.tap(s, m[0]); assert.ok(r.ok, `${key}: ${m}`); return {...r, cells: [...s.cells], dust: s.dust}; }); };
  const once = (key, extras = false) => { const all = run(key); seen.push(key); for (const r of all) { assert.equal(r.steps.length, 1, `${key}: Es passt noch etwas von selbst zusammen`); if (!extras) assert.equal(r.steps[0].made.length, 0); } return all; };
  once("swap"); assert.equal(once("energy")[0].steps[0].eaten.length, 1); assert.equal(digit(T.basics.energy[1]), R.REFILL);
  { const [a, b] = once("gift", true); assert.deepEqual(a.steps[0].made, [{cell: 10, kind: R.COL}]); assert.equal(b.steps[0].blasts.length, 1); }
  { const [a, b] = once("block"); assert.deepEqual(a.steps[0].chips.map(x => x.left), ["1", "1"]); assert.deepEqual(b.steps[0].chips.map(x => x.left), ["", ""]); }
  { const [a, b] = once("slime"); assert.equal(a.spread.length, 1); assert.equal(b.steps[0].chips.length, 2); assert.ok(!b.cells.includes("s")); }
  { const [a, b] = run("pod"); seen.push("pod"); assert.equal(a.cells.indexOf("&"), 9); assert.equal(b.steps.length, 2); assert.equal(b.steps[1].home.length, 1); assert.ok(![...a.steps, ...b.steps.slice(1)].some(s => s.groups.length > 1)); }
  assert.deepEqual(once("dust").map(r => r.dust.length), [2, 0]);
  { const [a, b] = once("frost"); assert.deepEqual(a.steps[0].thaws, [9]); assert.equal(a.cells[9], "d"); assert.ok(b.steps[0].groups[0].cells.includes(9)); }
  { const [a] = once("core"); assert.equal(a.steps[0].chips.length, 4); assert.ok(!a.cells.some(l => "=uv".includes(l))); }
  { const [a] = once("warp"); assert.ok(a.steps[0].moves.some(m => m.path.some(p => p.warp))); }
  { const [a] = once("prism"); assert.equal(new Set(a.steps[0].groups.map(g => g.color)).size, 2); }
  { const [a, b] = run("magma"); seen.push("magma"); assert.deepEqual([a.cells.indexOf("m"), b.cells.indexOf("m")], [10, 14]); assert.deepEqual(b.steps.at(-1).chips, [{cell: 14, left: ""}]); assert.deepEqual([a.steps.length, b.steps.length], [1, 2]); }
  { const [a, b] = once("imp"); assert.equal(a.leaps.length, 1); assert.ok(a.leaps[0].cold); assert.equal(b.steps[0].chips[0].left, ""); assert.ok(!b.cells.some(l => "pqr".includes(l))); }
  { const [a, b] = once("pull"); for (const {moves} of [...a.steps, ...b.steps]) assert.ok(moves.every(m => m.path.every(p => p.cell >> 2 === m.to >> 2)), "Alles bleibt in seiner Reihe"); assert.deepEqual([a, b].map(r => r.steps[0].moves.filter(m => m.from < 0).map(m => m.to).sort((x, y) => x - y)), [[7, 11, 15], [9, 10, 11]], "Nachschub kommt von rechts"); }
  { const [a, b] = once("riddle", true); assert.equal(a.steps[0].made.length, 1); assert.deepEqual(b.dust, []); assert.ok(b.cells.includes(null)); }
  assert.deepEqual(seen, Object.keys(SCENES));
});

for (const lang of LANGS) test(`Wortgarten: Jede Szene zeigt genau, was sie soll (${lang})`, () => {
  const {T, SCENES, TINY: R, layOut} = load("wortgarten", lang), {readWords} = rulesOf("wortgarten", "readWords", lang), codes = T.demoWords.map(w => readWords(w)[0]), {easy} = wordsOf(lang), all = R.lexicon(codes, codes, [], codes), seen = [];
  assert.deepEqual(T.demoWords.map(w => w.length), [3, 3, 4]); for (const [i, w] of codes.entries()) assert.ok(easy.includes(w), T.demoWords[i]); assert.equal(T.demoRest.length, 13); for (const l of T.demoRest) assert.ok(R.VALUES[l], l);
  const lex = {...all, all: [...codes].sort()}, has = (r, test) => r.cells.some(test);
  const run = key => { const s = layOut(key); seen.push(key); return SCENES[key].moves.map(m => { if (Array.isArray(m)) assert.ok(R.isForward(m), key); const r = Array.isArray(m) ? R.play(lex, s, m) : R.trigger(lex, s, m); assert.ok(r.ok, `${key}: ${m}`); return {...r, cells: [...s.cells], dry: s.dry, frost: s.frost || [], bee: s.bee, goal: {...s.goals[0]}}; }); };
  assert.equal(new Set(run("word").map(r => r.letters.join(""))).size, 2); assert.equal(run("dew")[0].points.dew, R.DEW); assert.equal(digit(T.basics.dew[1]), R.DEW);
  { const [a, b] = run("gift"); assert.equal(a.extra, R.ROCKET); assert.equal(b.chain, 1); }
  { const [a, b] = run("block"); assert.deepEqual([a.hits.length, b.hits.length], [2, 2]); assert.ok(has(a, l => l === "1") && !has(b, l => "123".includes(l))); }
  { const [a, b] = run("seed"); assert.equal(a.cells[9], "&"); assert.equal(b.cells[13], "+"); }
  { const [a, b] = run("bee"); assert.ok([12, 13, 14].includes(a.bee), `Die Biene sitzt danach auf ${a.bee}`); assert.ok(b.bee >= 0); assert.equal(b.goal.have, 2); }
  { const [a, b] = run("weed"); assert.equal(a.wild, 9); assert.equal(b.hits.length, 2); }
  assert.deepEqual(run("dry").map(r => r.dry.length), [2, 0]);
  { const [a, b] = run("bud"); assert.equal(a.cells[9], "<"); assert.ok(R.isExtra(b.cells[13])); } // Das Extra fällt noch ein Feld
  assert.deepEqual(run("frost")[0].thawed, [5]); { const [a] = run("root"); assert.equal(a.swept.length, 6); assert.ok(!has(a, l => "=56".includes(l))); }
  { const [a, b] = run("worm"); assert.equal(a.cells[11], "~"); assert.ok(R.isExtra(b.cells[15])); }
  { const [a, b] = run("chain"); assert.equal(a.goal.last, T.demoWords[1][0]); assert.equal(b.goal.have, 2); }
  { const [a, b] = run("gnome"); assert.deepEqual(a.leaps, [{from: 9, to: 15}]); assert.deepEqual(a.frost, [9]); assert.ok(!has(b, l => "789".includes(l))); }
  assert.deepEqual(run("riddle").map(r => r.dry.length), [2, 0]); assert.deepEqual(seen, Object.keys(SCENES));
});
