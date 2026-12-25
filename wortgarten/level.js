"use strict";
/* ---------- Level für den Weg ----------
   makeStage(lex, base, stage) baut Level Nummer stage. base ist die eigene Startzahl des Spielers, gleiche Zahlen ergeben immer dasselbe Level. Deshalb muss nur die Stufe gespeichert werden.
   Jedes Level wird hier mehrmals zur Probe gespielt. Daraus folgt, wie viele Tropfen man bekommt, und was sich nicht schaffen lässt, wird verworfen. */
const GOALS = {score: 1, letter: 1, block: 1, start: 1, seed: 1, boom: 1, long: 1, ladder: 1, weed: 1}, INTRO = Object.keys(GOALS); // In dieser Reihenfolge lernt man die Aufgaben kennen
/* Feldformen: x und y sind die Abstände von der Mitte, m ist die halbe Breite. Alle haben breite Stellen, damit genug Wörter hineinpassen. */
const OUTLINES = {
  beet: () => true, tropfen: (x, y, m) => y > -.6 ? Math.hypot(x, y - .4) <= m + .3 : Math.abs(x) <= y + m + 1, wolke: (x, y, m) => Math.hypot(x, y * 1.25) <= m + .7 && !(y > m - .6 && Math.abs(x) > m - 1), blatt: (x, y, m) => Math.abs(x - y) <= m + .5 && Math.abs(x + y) < 2 * m - .5,
  schirm: (x, y, m) => y < .6 ? Math.hypot(x, y - .5) <= m + .8 : Math.abs(x) <= 1.6, haus: (x, y, m) => Math.abs(x) <= y + m + 1.6, teich: (x, y) => Math.abs(x) > .6 || Math.abs(y) > .6, falter: (x, y) => Math.abs(y) <= Math.abs(x) + 1.7,
  bruecke: (x, y, m) => y < 1 || Math.abs(x) > 1, herz: (x, y, m) => (y > -m + .5 || Math.abs(x) > .5 && Math.abs(x) < m) && Math.abs(x) + y <= m + 1.7, tor: (x, y, m) => y > -m + .5 || Math.abs(x) > 1.1, wege: (x, y, m) => !(Math.abs(x) > m - 1.1 && Math.abs(y) < .6), treppe: (x, y, m) => x - y <= m + .5,
  ecken: (x, y, m) => Math.abs(x) + Math.abs(y) < 2 * m - .5, breit: (x, y, m) => Math.abs(y) <= m - 1, turm: (x, y, m) => Math.abs(x) <= m - 1, zelt: (x, y, m) => Math.abs(x) <= (y + m) / 1.6 + 1.6
};
/* Muster für Eis im unteren oder mittleren Teil des Felds */
const PATTERNS = {
  zeile: (x, y) => Math.abs(y - 1) <= .5, zaun: (x, y, m) => Math.abs(y) <= .5 && Math.round(x + m) % 3 !== 1, boden: (x, y, m) => y > m - .6, mitte: (x, y) => Math.abs(x) <= 1.1 && Math.abs(y) <= 1.1, winkel: (x, y) => y > -1 && Math.abs(Math.abs(x) - y) < .6,
  schach: (x, y, m) => y > 0 && Math.round(x + y + 2 * m) % 2 === 0, seiten: (x, y, m) => Math.abs(x) > m - .6 && y > -1, punkte: (x, y, m) => y > -1.6 && Math.round(x + m) % 2 === 1 && Math.round(y + m) % 2 === 1, bach: (x, y, m) => Math.abs(x - y) < .6 && y > -m + 1
};
const MOTTOS = T.letters.mottos;
const mingle = (dice, list) => { const all = [...list]; for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(roll(dice) * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; } return all; }, oneOf = (dice, list) => list[Math.floor(roll(dice) * list.length)];
const diceOf = (...n) => { const d = {seed: 0}; for (const x of n) { d.seed = Math.imul(d.seed ^ x, 0x9E3779B1) | 0; roll(d); d.seed = Math.floor(roll(d) * 4294967296) | 0; } return d; };
/* Die Grundschwierigkeit ist eine Sinuswelle, die immer weiter steigt. trend ist ihre Mitte: am Anfang 0, Stufe 10 rund .22, Stufe 50 rund .59, Stufe 100 rund .74, danach langsamer, aber ohne Ende.
   Eine Welle dauert fünf Stufen. Ihr Kamm ist ein schweres Level, danach fällt sie ab, und jede liegt höher als die vorige. Die ersten zehn Stufen schwingen nur wenig.
   Mit rise wachsen Aufgaben, Hindernisse und Wortlängen, und der Vorrat wird knapper. */
const trend = stage => stage / (stage + 35), rise = stage => Math.max(0, trend(stage) + .2 * Math.min(1, stage / 10) * Math.cos(stage * Math.PI * .4));
const hardOf = stage => stage % 10 === 0 ? 2 : stage % 5 === 0 ? 1 : 0; // Jedes fünfte Level ist schwer, jedes zehnte sehr schwer
const introOf = (base, stage) => stage <= INTRO.length ? INTRO[stage - 1] : mingle(diceOf(base, 7, Math.floor((stage - 1) / INTRO.length)), INTRO)[(stage - 1) % INTRO.length]; // Danach je neun Level alle Aufgaben einmal, neu gemischt
function sketch(base, stage, round, load = 1) { // load: Umfang der Aufgaben
  const dice = diceOf(base, stage, round), chance = p => roll(dice) < p, between = (a, b) => a + Math.floor(roll(dice) * (b - a + 1)), hard = hardOf(stage);
  const size = stage === 1 ? 7 : oneOf(dice, [7, 8, 8]), m = (size - 1) / 2, level = stage > 8 && chance(.35 + .6 * rise(stage)) ? "mittel" : "leicht", all = Array.from({length: size * size}, (_, c) => c);
  const shape = OUTLINES[stage === 1 ? "beet" : oneOf(dice, Object.keys(OUTLINES))], flip = chance(.5) ? -1 : 1, cells = all.map(c => shape(flip * (c % size - m), (c / size | 0) - m, m) ? null : HOLE), row = c => c / size | 0, on = (r, c) => r >= 0 && c >= 0 && r < size && c < size && cells[r * size + c] !== HOLE;
  if (stage > 6 && chance(.35)) { const c = oneOf(dice, all); cells[c] = cells[row(c) * size + size - 1 - c % size] = HOLE; } // Zwei gespiegelte Löcher extra
  /* Jedes Feld muss zu einer Geraden aus vier Feldern gehören und mit allen anderen zusammenhängen, sonst findet man dort nie ein Wort */
  const field = all.filter(c => cells[c] !== HOLE), useful = c => [[0, 1], [1, 0], [1, 1], [1, -1]].some(([dr, dc]) => [0, 1, 2, 3].some(i => [0, 1, 2, 3].every(j => on(row(c) + (j - i) * dr, c % size + (j - i) * dc))));
  if (field.length < 34 || !field.every(useful)) return null;
  const seen = new Set([field[0]]); for (const c of seen) for (const dr of [-1, 0, 1]) for (const dc of [-1, 0, 1]) if (on(row(c) + dr, c % size + dc)) seen.add(c + dr * size + dc); if (seen.size !== field.length) return null;
  const top = c => { for (let x = c - size; x >= 0; x -= size) if (cells[x] !== HOLE) return false; return true; }, under = c => all.filter(x => x > c && x % size === c % size && cells[x] !== HOLE).length;
  const kinds = [introOf(base, stage)]; if (stage > INTRO.length && (hard > 1 || chance(.2 + .6 * rise(stage)))) kinds.push(oneOf(dice, INTRO.filter(k => k !== kinds[0]))); // Zwei Aufgaben auf einmal
  const more = 1.8 * rise(stage), half = (kinds.length > 1 ? .65 : 1) * [1, 1.15, 1.35][hard] * load, share = field.length / 56;
  /* Erst die Hindernisse, dann die Samen */
  if (kinds.includes("block") || stage > INTRO.length && chance(.3)) {
    let list = null; for (let i = 0; i < 12 && !list; i++) { const f = PATTERNS[oneOf(dice, Object.keys(PATTERNS))], some = field.filter(c => !top(c) && f(c % size - m, row(c) - m, m)); if (some.length >= 5 && some.length <= 15 * share) list = some; }
    if (!list) return null; const n = stage < 6 ? 1 : oneOf(dice, stage < 20 ? [1, 2, 2] : stage < 60 ? [2, 2, 2, 3] : [2, 2, 3, 3]); for (const c of list) cells[c] = String(n);
  }
  if (kinds.includes("weed")) { const list = mingle(dice, field.filter(c => !top(c) && cells[c] === null && row(c) > m)).slice(0, between(5 + Math.round(trend(stage)), stage < 20 ? 6 : stage < 60 ? 8 : 10)); if (list.length < 5) return null; for (const c of list) cells[c] = WEED; }
  if (kinds.includes("seed")) { const list = mingle(dice, field.filter(c => top(c) && cells[c] === null && under(c) > 3)).slice(0, stage < 9 ? 2 : between(3, stage < 25 ? 3 : stage < 60 ? 4 : 5)); if (list.length < 2) return null; for (const c of list) cells[c] = SEED; }
  const count = test => cells.filter(test).length, goals = [], letters = T.letters.goals;
  for (const type of kinds) {
    if (type === "score") goals.push({type, need: Math.round((130 + 150 * more) * half * 64 / size ** 2 / 5) * 5});
    if (type === "letter") { const n = stage < 6 ? 2 : between(2, 3); for (const what of mingle(dice, Object.keys(letters)).slice(0, n)) goals.push({type, what, need: Math.max(2, Math.round(letters[what] * (1.1 + .7 * more) * half * (n > 2 ? .8 : 1)))}); }
    if (type === "block") goals.push({type, need: count(l => ICE.includes(l))});
    if (type === "weed") goals.push({type, need: count(l => l === WEED)});
    if (type === "seed") goals.push({type, need: count(l => l === SEED)});
    if (type === "start") { const need = Math.max(3, Math.min(8, Math.round((4.8 + 3.4 * more) * half))); goals.push({type, what: oneOf(dice, MOTTOS[need]), need}); }
    if (type === "long") { const what = stage > 20 && chance(.25 + .4 * rise(stage)) ? 6 : 5; goals.push({type, what, need: Math.max(2, Math.round((5 + 4 * more) * half * (what > 5 ? .6 : 1)))}); }
    if (type === "ladder") { const what = oneOf(dice, half < .9 ? [[3, 4, 5], [3, 4, 5, 6], [4, 5, 5]] : stage < 16 ? [[3, 3, 4, 4, 5], [3, 4, 4, 5, 5]] : stage < 60 ? [[3, 4, 4, 5, 5, 6], [4, 4, 5, 5, 6], [3, 4, 5, 6, 7]] : [[4, 4, 5, 5, 6, 6], [4, 5, 5, 6, 6], [4, 5, 5, 6, 7], [3, 4, 5, 5, 6, 7]]); goals.push({type, what, need: what.length}); }
    if (type === "boom") goals.push({type, need: Math.max(2, Math.min(stage < 60 ? 9 : 12, Math.round((4 + 3 * more) * half)))});
  }
  return {stage, size, level, cells, goals: goals.slice(0, 4), hard};
}
const memo = {}, rulesFor = (size, level) => memo[size + level] ??= createRules(size, level);
/* Spielt ein Level zur Probe: Aus einigen Wörtern, die gerade zu sehen sind, nimmt es das, was den Aufgaben am meisten hilft. Lange Wörter übersieht es oft, wie ein Mensch. Liefert die Tropfen, die dafür am Start nötig waren, oder 0. */
function rehearse(lex, plan, seed, most, look = 4) {
  const R = rulesFor(plan.size, plan.level), own = {...lex, tips: lex.deal[plan.level].tips}, dice = {seed: seed | 0}; let used = 1;
  const state = R.create(own, seed, {solo: true, trial: true, plan: {...plan, fuel: 999}}); state.light = true;
  while (state.count < most) {
    const extra = state.cells.findIndex(R.isExtra); if (extra >= 0) { R.trigger(own, state, extra); if (R.won(state)) return used; }
    R.offer(own, state); const words = R.readable(own.tips, state.cells).filter(p => p.length >= R.MIN_LENGTH); if (!words.length) { R.shuffle(own, state); if (!roll(dice)) return 0; state.count++; continue; }
    const path = mingle(dice, words.filter((p, i) => !i || p.length < 5 || roll(dice) < SEEN[Math.min(7, p.length)])).slice(0, look).map(p => [p, R.promise(state, p)]).reduce((a, b) => b[1] > a[1] ? b : a)[0];
    if (!R.play(own, state, path).ok) return 0; used = Math.max(used, 999 - state.fuel); if (R.won(state)) return used;
  }
  return 0;
}
const REHEARSALS = 5, LONGEST = 28, SEEN = {5: .7, 6: .45, 7: .25}; // SEEN: so oft fällt einem Menschen ein Wort dieser Länge auf
/* Baut das Level in kleinen Schritten, damit die Anzeige dazwischen weiterläuft. makeStage macht alle Schritte auf einmal. */
function* stageSteps(lex, base, stage) {
  const hard = hardOf(stage), high = rise(stage), mid = trend(stage), goal = hard ? 6 + hard + 2 * mid : (stage < 9 ? 4 : 5) + 3 * high; let load = 1 + .4 * high;
  for (let round = 0; round < 80; round++) {
    const plan = sketch(base, stage, round, load); if (!plan) continue;
    const least = Math.round(goal - round / 5), runs = []; let failed = 0; // Findet sich lange nichts, genügt ein kürzeres Level
    for (let i = 0; i < REHEARSALS && failed < 2 && !(i === 2 && Math.max(0, ...runs) < least); i++) { const n = rehearse(lex, plan, diceOf(base, stage, round, i + 1).seed, LONGEST); if (n) runs.push(n); else failed++; yield; }
    if (failed > 1) { load *= .85; continue; } // Nicht zu schaffen: der nächste Entwurf wird kleiner
    runs.sort((a, b) => a - b); const middle = runs[runs.length >> 1]; if (runs.length + failed < REHEARSALS || middle < least) { load = Math.min(2.5, load * 1.2); continue; } // Zu leicht: der nächste wird größer
    const ease = [1.95 - 1.15 * high, 1.15 - .55 * mid, .9 - .35 * mid][hard]; // So viel mehr oder weniger, als der Proberoboter im Mittel brauchte. Nie weniger als bei seinem besten Versuch, zu schaffen ist es also immer
    return {...plan, fuel: Math.min(LONGEST + 8, Math.max(hard ? 8 - hard : stage < 5 ? 12 : Math.round(11 - 4 * mid), runs[0], Math.ceil(middle * ease)))};
  }
  return {stage, size: 7, level: "leicht", cells: Array(49).fill(null), goals: [{type: "score", need: 150}], hard, fuel: 16}; // Kommt praktisch nie vor
}
function makeStage(lex, base, stage) { const steps = stageSteps(lex, base, stage); for (;;) { const {done, value} = steps.next(); if (done) return value; } }
/* Dasselbe Level nach tries verlorenen Versuchen: kleinere Aufgaben, dünnere Hindernisse und Extras zum Start. Feld und Tropfen bleiben.
   Jeder Fehlversuch zieht sicher etwas ab. Die ersten helfen am meisten, zusammen fast most, danach geht es in kleinen Schritten weiter. Bei schweren Leveln ist most kleiner, damit aus sehr schwer nicht leicht wird. */
const HELP = [{most: .45, gifts: 4}, {most: .24, gifts: 2}, {most: .14, gifts: 1}], HURDLES = {block: l => ICE.includes(l), weed: l => l === WEED, seed: l => l === SEED};
function softer(plan, tries) {
  if (!tries) return plan;
  const {most, gifts} = HELP[plan.hard], cells = [...plan.cells], thick = c => +cells[c] || 1, order = mingle(diceOf(plan.stage, 31), cells.map((_, c) => c));
  /* n: so viel gibt es davon, off: so viel fällt weg */
  const hurdles = Object.values(HURDLES).map(test => order.filter(c => test(cells[c]))).filter(list => list.length).map(list => ({list, n: list.reduce((sum, c) => sum + thick(c), 0), off: 0}));
  const tasks = plan.goals.map(g => ({g, unit: g.type === "score" ? 5 : 1, off: 0})).filter(t => !HURDLES[t.g.type]).map(t => ({...t, n: t.g.need / t.unit})), parts = [...hurdles, ...tasks]; let more = 0;
  for (let t = 1; t <= Math.min(tries, 99); t++) {
    const share = Math.min(.6, most * (1 - .72 ** t) + .01 * t); let less = t > 1 && t - 1 <= gifts;
    for (const p of parts) { const off = Math.min(p.n - 1, Math.round(p.n * share)); if (off > p.off) { p.off = off; less = true; } }
    if (!less) { const p = parts.filter(p => p.n - p.off > 1).sort((a, b) => (a.off + 1) / a.n - (b.off + 1) / b.n)[0]; if (p && (more > 3 || (p.off + 1) / p.n <= share + .12)) p.off++; else more++; } // Mindestens eins, dort wo es am wenigsten ausmacht. Wäre auch das ein großer Schritt, gibt es dafür ein Extra
  }
  for (const {list, off} of hurdles) for (let i = 0; i < off; i++) { // Das dickste Eis zuerst
    const c = list.reduce((a, b) => thick(b) > thick(a) ? b : a); if (thick(c) > 1) cells[c] = String(thick(c) - 1); else { cells[c] = null; list.splice(list.indexOf(c), 1); }
  }
  const goals = plan.goals.map(g => {
    const t = tasks.find(t => t.g === g), need = t ? (t.n - t.off) * t.unit : cells.filter(HURDLES[g.type]).length; if (need === g.need) return g;
    return {...g, need, ...g.type === "start" && {what: MOTTOS[need][plan.stage % MOTTOS[need].length]}, ...g.type === "ladder" && {what: g.what.slice(0, need)}}; // Ein kürzeres Wort oder eine kürzere Treppe
  });
  return {...plan, cells, goals, gifts: Math.min(8, Math.min(gifts, tries - 1) + more)};
}
