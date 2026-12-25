"use strict";
/* ---------- Level für den Weg ----------
   makeStage(base, stage) baut Level Nummer stage. base ist die eigene Startzahl des Spielers, gleiche Zahlen ergeben immer dasselbe Level. Deshalb muss nur die Stufe gespeichert werden.
   Jedes Level wird hier mehrmals zur Probe gespielt. Daraus folgt der Treibstoff, und was sich nicht schaffen lässt, wird verworfen. */
const GOALS = {color: 1, score: 1, block: 1, code: 1, energy: 1, form: 1, pod: 1, slime: 1}, INTRO = ["color", "score", "block", "code", "form", "pod", "energy", "slime"]; // In dieser Reihenfolge lernt man die Aufgaben kennen
/* Feldformen: x und y sind die Abstände von der Mitte, m ist die halbe Breite */
const OUTLINES = {
  quadrat: () => true, raute: (x, y, m) => Math.abs(x) + Math.abs(y) <= m + 1.5, kreis: (x, y, m) => Math.hypot(x, y) <= m + .55, kreuz: (x, y) => Math.abs(x) <= 1.5 || Math.abs(y) <= 1.5,
  sanduhr: (x, y) => Math.abs(x) <= Math.abs(y) + 1.5, falter: (x, y) => Math.abs(y) <= Math.abs(x) + 1.5, ring: (x, y) => Math.abs(x) > 1 || Math.abs(y) > 1, pyramide: (x, y, m) => Math.abs(x) <= (y + m) / 2 + 1.5,
  balken: (x, y, m) => Math.abs(y) <= 1.5 || Math.abs(x) >= m - 1.5, kelch: (x, y) => Math.abs(x) > 1 || y > -.5, ecken: (x, y, m) => Math.abs(x) + Math.abs(y) < 2 * m - 1, treppe: (x, y, m) => Math.abs(x - y) <= m + .5,
  herz: (x, y, m) => (y > -m + .5 || Math.abs(x) > .5 && Math.abs(x) < m) && Math.abs(x) + y <= m + 1.5, fenster: (x, y) => !(Math.abs(Math.abs(x) - 2) < .6 && Math.abs(Math.abs(y) - 2) < .6), burg: (x, y, m) => y > -m + .5 || Math.round(x + m) % 3 !== 1, breit: (x, y, m) => Math.abs(y) <= m - 1, turm: (x, y, m) => Math.abs(x) <= m - 1
};
/* Muster für Blöcke und Schleim im unteren oder mittleren Teil des Felds */
const PATTERNS = {
  wand: (x, y) => Math.abs(y - 1) <= .5, doppelwand: (x, y) => y > .4 && y < 2.4, zaun: (x, y, m) => Math.abs(y) <= .5 && Math.round(x + m) % 3 !== 1, boden: (x, y, m) => y > m - 1.6, mitte: (x, y) => Math.abs(x) <= 1.1 && Math.abs(y) <= 1.1,
  schach: (x, y, m) => y > -1 && Math.round(x + y + 2 * m) % 2 === 0, winkel: (x, y) => Math.abs(Math.abs(x) - y) < .6, rahmen: (x, y) => Math.max(Math.abs(x), Math.abs(y)) > 1.6 && Math.max(Math.abs(x), Math.abs(y)) < 2.6, seiten: (x, y, m) => Math.abs(x) > m - 1.1 && y > -1, punkte: (x, y, m) => y > -2 && Math.round(x + m) % 2 === 1 && Math.round(y + m) % 2 === 1
};
const mingle = (dice, list) => { const all = [...list]; for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(random(dice) * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; } return all; };
const diceOf = (...n) => { const d = {seed: 0}; for (const x of n) { d.seed = Math.imul(d.seed ^ x, 0x9E3779B1) | 0; random(d); d.seed = Math.floor(random(d) * 4294967296) | 0; } return d; };
const between = (dice, a, b) => a + random(dice) * (b - a);
/* Die Grundschwierigkeit ist eine Sinuswelle, die immer weiter steigt. trend ist ihre Mitte: am Anfang 0, Stufe 10 rund .22, Stufe 50 rund .59, Stufe 100 rund .74, danach langsamer, aber ohne Ende.
   Eine Welle dauert fünf Stufen. Ihr Kamm ist ein schweres Level, danach fällt sie ab, und jede liegt höher als die vorige. Die ersten zehn Stufen schwingen nur wenig.
   Mit rise wachsen Aufgaben, Hindernisse und Farben, und der Vorrat wird knapper. */
const trend = stage => stage / (stage + 35), rise = stage => Math.max(0, trend(stage) + .2 * Math.min(1, stage / 10) * Math.cos(stage * Math.PI * .4));
const hardOf = stage => stage % 10 === 0 ? 2 : stage % 5 === 0 ? 1 : 0; // Jedes fünfte Level ist schwer, jedes zehnte sehr schwer
const introOf = (base, stage) => stage <= INTRO.length ? INTRO[stage - 1] : mingle(diceOf(base, 7, Math.floor((stage - 1) / INTRO.length)), INTRO)[(stage - 1) % INTRO.length]; // Danach je acht Level alle Aufgaben einmal, neu gemischt
function sketch(base, stage, round, load = 1) { // load: Umfang der Aufgaben
  const dice = diceOf(base, stage, round), chance = p => random(dice) < p, between = (a, b) => a + Math.floor(random(dice) * (b - a + 1));
  const size = stage < 3 ? 7 : pick(dice, [7, 8, 8, 9]), m = (size - 1) / 2, level = stage > 12 && chance(.9 * rise(stage)) ? "mittel" : "leicht", R = createRules(size, level), all = Array.from({length: size * size}, (_, c) => c);
  const name = stage === 1 ? "quadrat" : pick(dice, Object.keys(OUTLINES)), turn = chance(.3), flip = chance(.3), at = (f, c) => { let x = c % size - m, y = (c / size | 0) - m; if (turn) [x, y] = [y, x]; if (flip) y = -y; return f(x, y, m); };
  const cells = all.map(c => at(OUTLINES[name], c) ? null : HOLE);
  if (stage > 4 && chance(.4)) for (let i = between(1, 2); i > 0; i--) { const c = pick(dice, all); cells[c] = cells[c - c % size + size - 1 - c % size] = HOLE; } // Zwei gespiegelte Löcher extra
  /* Jedes Feld muss zu einer Dreierlinie oder einem Quadrat gehören können und mit allen anderen zusammenhängen */
  const on = (r, c) => r >= 0 && c >= 0 && r < size && c < size && cells[r * size + c] !== HOLE, row = c => c / size | 0;
  const useful = c => { const r = row(c), k = c % size; return [0, 1, 2].some(i => [0, 1, 2].every(j => on(r, k - i + j)) || [0, 1, 2].every(j => on(r - i + j, k))) || [0, 1].some(i => [0, 1].some(j => on(r - i, k - j) && on(r - i, k - j + 1) && on(r - i + 1, k - j) && on(r - i + 1, k - j + 1))); };
  const field = all.filter(c => cells[c] !== HOLE); if (field.length < 28 || !field.every(useful)) return null;
  const seen = new Set([field[0]]); for (const c of seen) for (const x of [c - size, c + size, c - 1, c + 1]) if (x >= 0 && x < all.length && R.near(c, x) && on(row(x), x % size)) seen.add(x); if (seen.size !== field.length) return null;
  const top = c => { for (let x = c - size; x >= 0; x -= size) if (cells[x] !== HOLE) return false; return true; }, goals = [], kinds = [introOf(base, stage)];
  if (stage > INTRO.length && (chance(.25 + .6 * rise(stage)) || hardOf(stage) > 1)) kinds.push(pick(dice, INTRO.filter(k => k !== kinds[0] && k !== "form"))); // Zwei Aufgaben auf einmal
  const layers = () => stage < 6 ? 1 : pick(dice, stage < 16 ? [1, 1, 2] : stage < 30 ? [1, 2, 2, 3] : stage < 60 ? [2, 2, 3] : [2, 3, 3]), spots = (min, max) => { for (let i = 0; i < 12; i++) { const f = PATTERNS[pick(dice, Object.keys(PATTERNS))], list = field.filter(c => !top(c) && cells[c] === null && f(c % size - m, row(c) - m, m)); if (list.length >= min && list.length <= max) return list; } return null; };
  /* Erst die Hindernisse, dann die Kapseln */
  const wall = kinds.includes("block") || kinds.includes("pod") && stage > 6 && chance(.6) || stage > INTRO.length && chance(.35);
  if (wall) { const list = kinds[0] === "block" && chance(.5) ? field.filter(c => !top(c) && Math.abs(row(c) - m - (size % 2 ? 1 : .5)) < .1) : spots(4, 16); if (!list?.length) return null; const n = Math.max(layers(), kinds[0] === "block" && list.length < 12 ? 2 : 1); for (const c of list) cells[c] = String(n); } // Oft eine durchgehende Steinwand
  if (kinds.includes("slime")) { const list = mingle(dice, field.filter(c => !top(c) && cells[c] === null && row(c) > m)).slice(0, between(4 + Math.round(2 * trend(stage)), stage < 20 ? 6 : stage < 60 ? 8 : 10)); if (list.length < 4) return null; for (const c of list) cells[c] = SLIME; }
  if (kinds.includes("pod")) { const list = mingle(dice, field.filter(c => top(c) && cells[c] === null && !R.lowest(cells, c) && row(c) < m)).slice(0, stage < 14 ? 2 : stage < 60 ? 3 : 4); if (list.length < 2) return null; for (const c of list) cells[c] = POD; }
  const count = test => cells.filter(test).length, more = 1.8 * rise(stage), half = (kinds.length > 1 ? .7 : 1) * (hardOf(stage) ? 1.15 : 1) * load;
  for (const type of kinds) {
    if (type === "color") { const n = between(1, stage < 5 ? 2 : 3), need = Math.round((24 + 18 * more) * half * [1, .75, .6][n - 1]); for (const what of mingle(dice, R.COLORS).slice(0, n)) goals.push({type, what, need}); }
    if (type === "score") goals.push({type, need: Math.round((240 + 360 * more) * half / 10) * 10});
    if (type === "energy") goals.push({type, need: Math.round((9 + 5 * more) * half)});
    if (type === "form") { const what = stage < 12 ? between(0, 1) : pick(dice, [0, 1, 1, 2, 3]); goals.push({type, what, need: what > 1 ? 1 + (stage > 30) : 4 + Math.round(3 * more)}); }
    if (type === "block") goals.push({type, need: count(l => BLOCKS.includes(l))});
    if (type === "slime") goals.push({type, need: count(l => l === SLIME)});
    if (type === "pod") goals.push({type, need: count(l => l === POD)});
    if (type === "code") { let code = ""; for (const n = Math.round((8 + 6 * more) * half); code.length < n;) code += pick(dice, R.COLORS.filter(l => l !== code.at(-1))); goals.push({type, what: code, need: code.length}); }
  }
  return {stage, size, level, cells, goals: goals.slice(0, 4), hard: hardOf(stage)};
}
/* Spielt ein Level zur Probe: Aus einigen zufälligen Zügen nimmt es den, der den Aufgaben am meisten hilft. Liefert den Treibstoff, der dafür am Start nötig war, oder 0. */
function rehearse(plan, seed, most, look = 5) {
  const R = createRules(plan.size, plan.level), state = R.create(seed, {plan: {...plan, fuel: 999}}), dice = {seed}; let used = 0; if (!state) return 0;
  const worth = s => s.goals.reduce((n, g) => n + g.have / g.need, 0) * 100 + s.cells.filter(R.isExtra).length * 3 - s.cells.reduce((n, l) => n + (BLOCKS.includes(l) ? +l : 0), 0) * .8 + s.fuel * 3;
  while (state.count < most) {
    if (R.stuck(state)) R.shuffle(state);
    const some = [...mingle(dice, R.options(state.cells)).slice(0, look).map(o => [o.a, o.b]), ...mingle(dice, state.cells.flatMap((l, c) => R.isExtra(l) ? [c] : [])).slice(0, 1).map(c => [c])]; let best = null, value = -1e9;
    for (const [a, b] of some) { const s = {...state, cells: [...state.cells], hay: [...state.hay], forms: [...state.forms], goals: state.goals.map(g => ({...g}))}, r = b === undefined ? R.tap(s, a) : R.play(s, a, b), v = r.ok ? worth(s) : -1e9; if (v > value) { best = s; value = v; } }
    if (!best) return 0; used = Math.max(used, 1000 - state.fuel); Object.assign(state, best); if (R.won(state)) return used;
  }
  return 0;
}
const REHEARSALS = 7, LONGEST = 40;
function makeStage(base, stage) {
  const high = rise(stage), mid = trend(stage), goal = hardOf(stage) ? 11 + 4 * mid : 5 + 8 * high; let load = 1;
  for (let round = 0; round < 60; round++) {
    const plan = sketch(base, stage, round, load), least = Math.round(goal - round / 5); if (!plan) continue; // Findet sich lange nichts, genügt ein kürzeres Level
    const runs = []; let failed = 0; for (let i = 0; i < REHEARSALS && failed < (runs.length ? 3 : 2) && !(i === 3 && Math.max(0, ...runs) < least); i++) { const n = rehearse(plan, diceOf(base, stage, round, i + 1).seed, LONGEST); if (n) runs.push(n); else failed++; }
    if (failed > (runs.length ? 2 : 1)) { load *= .85; continue; } /* Nicht zu schaffen: der nächste Entwurf wird kleiner */ if (runs.length + failed < REHEARSALS) continue; runs.sort((a, b) => a - b); const middle = runs[runs.length >> 1]; if (middle < least) { load = Math.min(2, load * 1.15); continue; } // Zu leicht: der nächste wird größer
    const ease = [2 - 1.2 * high, 1.15 - .6 * mid, .9 - .4 * mid][plan.hard]; // So viel mehr oder weniger, als der Proberoboter im Mittel brauchte. Nie weniger als bei seinem besten Versuch, zu schaffen ist es also immer
    return {...plan, fuel: Math.min(LONGEST + 5, Math.max(plan.hard ? 8 : 11, runs[0], Math.ceil(middle * ease)))};
  }
  return {stage, size: 7, level: "leicht", cells: Array(49).fill(null), goals: [{type: "color", what: "a", need: 20}, {type: "color", what: "b", need: 20}], hard: 0, fuel: 25}; // Kommt praktisch nie vor
}
/* Dasselbe Level nach tries verlorenen Versuchen: kleinere Aufgaben, dünnere Hindernisse und Extras zum Start. Feld und Treibstoff bleiben.
   Jeder Fehlversuch zieht sicher etwas ab. Die ersten helfen am meisten, zusammen fast most, danach geht es in kleinen Schritten weiter. Bei schweren Leveln ist most kleiner, damit aus sehr schwer nicht leicht wird. */
const HELP = [{most: .45, gifts: 4}, {most: .24, gifts: 2}, {most: .14, gifts: 1}], HURDLES = {block: l => BLOCKS.includes(l), slime: l => l === SLIME, pod: l => l === POD};
function softer(plan, tries) {
  if (!tries) return plan;
  const {most, gifts} = HELP[plan.hard], cells = [...plan.cells], thick = c => +cells[c] || 1, order = mingle(diceOf(plan.stage, 31), cells.map((_, c) => c));
  /* n: so viel gibt es davon, off: so viel fällt weg */
  const hurdles = Object.values(HURDLES).map(test => order.filter(c => test(cells[c]))).filter(list => list.length).map(list => ({list, n: list.reduce((sum, c) => sum + thick(c), 0), off: 0}));
  const tasks = plan.goals.map(g => ({g, unit: g.type === "score" ? 10 : 1, off: 0})).filter(t => !HURDLES[t.g.type]).map(t => ({...t, n: t.g.need / t.unit})), parts = [...hurdles, ...tasks]; let more = 0;
  for (let t = 1; t <= Math.min(tries, 99); t++) {
    const share = Math.min(.6, most * (1 - .72 ** t) + .01 * t); let less = t > 1 && t - 1 <= gifts;
    for (const p of parts) { const off = Math.min(p.n - 1, Math.round(p.n * share)); if (off > p.off) { p.off = off; less = true; } }
    if (!less) { const p = parts.filter(p => p.n - p.off > 1).sort((a, b) => (a.off + 1) / a.n - (b.off + 1) / b.n)[0]; if (p && (more > 3 || (p.off + 1) / p.n <= share + .12)) p.off++; else more++; } // Mindestens eins, dort wo es am wenigsten ausmacht. Wäre auch das ein großer Schritt, gibt es dafür ein Extra
  }
  for (const {list, off} of hurdles) for (let i = 0; i < off; i++) { // Die dicksten Blöcke zuerst
    const c = list.reduce((a, b) => thick(b) > thick(a) ? b : a); if (thick(c) > 1) cells[c] = String(thick(c) - 1); else { cells[c] = null; list.splice(list.indexOf(c), 1); }
  }
  const goals = plan.goals.map(g => { const t = tasks.find(t => t.g === g), need = t ? (t.n - t.off) * t.unit : cells.filter(HURDLES[g.type]).length; return {...g, need, ...g.type === "code" && {what: g.what.slice(0, need)}}; });
  return {...plan, cells, goals, gifts: Math.min(8, Math.min(gifts, tries - 1) + more)};
}
