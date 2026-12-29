"use strict";
/* ---------- Level für den Weg ----------
   makeStage(base, stage) baut Level Nummer stage. base ist die eigene Startzahl des Spielers, gleiche Zahlen ergeben immer dasselbe Level. Deshalb muss nur die Stufe gespeichert werden.
   Ein Entwurf entsteht aus einem Bauplan (bauplaene.js) oder aus einer frei erfundenen Form. Jeder wird mehrmals zur Probe gespielt: Daraus folgt der Treibstoff, und was sich nicht schaffen lässt, wird verworfen.
   Von den brauchbaren gewinnt der abwechslungsreichste. Ab und zu kommt statt eines Levels ein Rätsel, siehe unten. */
const GOALS = {color: 1, score: 1, block: 1, code: 1, energy: 1, form: 1, pod: 1, slime: 1, dust: 1, frost: 1, core: 1, imp: 1}, INTRO = ["color", "score", "block", "code", "form", "pod", "energy", "slime", "dust", "frost", "core", "imp"], FIRST = ["color", "score", "block", "code", "form", "puzzle", "pod", "energy", "slime", "dust", "frost", "core", "imp"]; // FIRST: In dieser Reihenfolge lernt man alles kennen
/* Ab dieser Stufe kommt etwas auch dort vor, wo es nicht die Aufgabe ist */
const FROM = {block: 9, frost: 12, core: 14, prism: 8, magma: 9, warp: 14, pull: 16};
/* Schwerkraft: In jedem Block von sechs Stufen fällt in einem Level alles in eine andere Richtung. Kapseln, Magma und Wurmlöcher gibt es dort nicht, sie brauchen ein Unten. */
const pullOf = (base, stage) => { const block = Math.floor(stage / 6); return stage >= FROM.pull && stage % 6 === Math.floor(random(diceOf(base, 31, block)) * 6) ? 1 + ((base >>> 0) + block) % 3 : 0; };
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
const introOf = (base, stage) => stage <= FIRST.length ? FIRST[stage - 1] : mingle(diceOf(base, 7, Math.floor((stage - 1) / INTRO.length)), INTRO)[(stage - 1) % INTRO.length]; // Danach je zwölf Level alle Aufgaben einmal, neu gemischt
/* Was in den Bauplänen steht: Zeichen, Eintrag im Feld und ab wann es vorkommt */
const SIGNS = {"#": "block", x: "block", o: "frost", G: "core", "=": "core", F: "imp", "~": "slime", "&": "pod", m: "magma"}, LAID = {}, needs = {block: /[#x]/, slime: /~/, pod: /&/, dust: /[*x]/, frost: /o/, core: /G/, imp: /F/};
const NAMES = Object.keys(BLUEPRINTS), laid = (name, mirror, flip) => LAID[name + mirror + flip] ??= readMap(BLUEPRINTS[name], mirror, flip);
/* Prüft eine Feldform: Jedes Feld muss zu einer Dreierlinie oder einem Quadrat gehören können, jedes Teil muss groß genug sein, und jede Spalte braucht Nachschub von oben.
   Durch ein Wurmloch darf nichts im Kreis fallen. blocked: Felder, die etwas aufhalten */
function solid(size, holes, warps = [], blocked = []) {
  const on = (r, c) => r >= 0 && c >= 0 && r < size && c < size && !holes.has(r * size + c), field = Array.from({length: size * size}, (_, c) => c).filter(c => !holes.has(c)), row = c => c / size | 0, stop = new Set(blocked);
  const useful = c => { const r = row(c), k = c % size; return [0, 1, 2].some(i => [0, 1, 2].every(j => on(r, k - i + j)) || [0, 1, 2].every(j => on(r - i + j, k))) || [0, 1].some(i => [0, 1].some(j => on(r - i, k - j) && on(r - i, k - j + 1) && on(r - i + 1, k - j) && on(r - i + 1, k - j + 1))); };
  if (field.length < 26 || !field.every(useful)) return false;
  const parts = partsOf(size, on); if (parts.length > 1 && !warps.length || parts.some(p => p.length < 9)) return false; // Einzelne Inseln nur, wenn Wurmlöcher sie verbinden
  const next = (c, step) => { do c += step; while (c >= 0 && c < size * size && holes.has(c)); return c >= 0 && c < size * size ? c : -1; }, into = new Map(warps), out = new Map(warps.map(([a, b]) => [b, a]));
  for (const [a, b] of warps) { const under = next(a, size), over = next(b, -size); if (holes.has(a) || holes.has(b) || stop.has(a) || stop.has(b) || under >= 0 && !out.has(under) || over >= 0 && !into.has(over)) return false; }
  return field.every(c => { let n = 0; while (c >= 0 && n++ < size * size) { const up = out.has(c) ? out.get(c) : next(c, -size); if (up < 0) return !stop.has(c); c = up; } return false; });
}
/* Eine freie Form: zwei Umrisse vereint, geschnitten oder einer aus dem anderen gestanzt. Jede ist spiegelgleich. */
function invent(dice, stage) {
  const chance = p => random(dice) < p, size = pick(dice, stage < 10 ? [7, 8, 8] : [8, 9, 9]), m = (size - 1) / 2, names = Object.keys(OUTLINES), one = OUTLINES[pick(dice, names)], two = OUTLINES[pick(dice, names)], way = stage < 5 ? 0 : Math.floor(random(dice) * 5), small = m * between(dice, .3, .55), turn = chance(.3), flip = chance(.3);
  const inside = (x, y) => way === 1 ? one(x, y, m) && two(x, y, m) : way === 2 ? one(x, y, m) && !two(x * m / small, y * m / small, m) || Math.max(Math.abs(x), Math.abs(y)) > small && one(x, y, m) : way === 3 ? one(x, y, m) && two(-x, -y, m) : way === 4 ? one(x, y, m) || two(x * 1.3, y * 1.3, m) : one(x, y, m);
  const holes = new Set(); for (let c = 0; c < size * size; c++) { let x = c % size - m, y = (c / size | 0) - m; if (turn) [x, y] = [y, x]; if (flip) y = -y; if (!inside(x, y) || !inside(-x, y) && way) holes.add(c); }
  if (stage > 4 && chance(.4)) for (let i = chance(.5) ? 2 : 1; i > 0; i--) { const c = Math.floor(random(dice) * size * size); holes.add(c); holes.add(c - c % size + size - 1 - c % size); } // Gespiegelte Löcher extra
  return solid(size, holes) ? {size, holes, signs: Array.from({length: size * size}, (_, c) => holes.has(c) ? "_" : "."), warps: []} : null;
}
/* Ein Bauplan, der zur Aufgabe passt. Derselbe kommt frühestens nach vier Stufen wieder, außer es gibt zu wenige passende. */
function suited(dice, base, stage, kind, warped = stage >= FROM.warp) {
  const fits = NAMES.filter(name => (!needs[kind] || needs[kind].test(BLUEPRINTS[name])) && (warped || !/1/.test(BLUEPRINTS[name]))), some = fits.filter(name => (NAMES.indexOf(name) + (base >>> 0) + stage) % 4 === 0); if (!fits.length) return null;
  const name = pick(dice, some.length ? some : fits), mirror = random(dice) < .5; let map = laid(name, mirror, random(dice) < .35); const whole = map => { const holes = new Set(map.at("_")), warps = "1234".split("").flatMap((n, i) => map.at(n).map(a => [a, map.at("ABCD"[i])[0]])); return {name, size: map.size, holes, signs: map.signs, warps, fine: solid(map.size, holes, warps, map.signs.flatMap((l, c) => "#x=G~oF".includes(l) ? [c] : []))}; };
  let plan = whole(map); if (!plan.fine || /[&m]/.test(BLUEPRINTS[name])) plan = whole(laid(name, mirror, false)); return plan; // Manches steht nur richtig herum sinnvoll
}
function sketch(base, stage, round, load = 1) { // load: Umfang der Aufgaben
  const dice = diceOf(base, stage, round), chance = p => random(dice) < p, within = (a, b) => a + Math.floor(random(dice) * (b - a + 1)), hard = hardOf(stage), kinds = [introOf(base, stage)], pull = kinds[0] === "pod" ? 0 : pullOf(base, stage);
  const drawn = stage > 2 && (["core", "imp"].includes(kinds[0]) || chance(stage < 6 ? .35 : .7)), form = stage === 1 ? {size: 7, holes: new Set(), signs: Array(49).fill("."), warps: []} : drawn && suited(dice, base, stage, kinds[0], stage >= FROM.warp && !pull) || invent(dice, stage); if (!form) return null;
  const {size, holes, signs, warps} = form, m = (size - 1) / 2, level = stage > 12 && chance(.9 * rise(stage)) ? "mittel" : "leicht", R = createRules(size, level), all = Array.from({length: size * size}, (_, c) => c), row = c => c / size | 0, cells = all.map(c => holes.has(c) ? HOLE : null), field = all.filter(c => cells[c] !== HOLE);
  const top = c => R.above(cells, c, warps) < 0, free = c => cells[c] === null && !top(c), others = INTRO.filter(k => k !== kinds[0] && !["form", "core", "imp", pull && "pod"].includes(k) && (!form.name || !needs[k] || needs[k].test(signs.join(""))));
  if (stage > INTRO.length && others.length && (chance(.25 + .6 * rise(stage)) || hard > 1)) kinds.push(pick(dice, others)); if (stage > 30 && hard > 1 && chance(.5)) kinds.push(pick(dice, others.filter(k => !kinds.includes(k)).concat("score"))); // Zwei Aufgaben auf einmal, bei sehr schweren auch drei
  const wants = k => kinds.includes(k), layers = () => stage < 6 ? 1 : pick(dice, stage < 16 ? [1, 1, 2] : stage < 30 ? [1, 2, 2, 3] : stage < 60 ? [2, 2, 3] : [2, 3, 3]), dust = [];
  const spots = (min, max, fits = free) => { for (let i = 0; i < 12; i++) { const f = PATTERNS[pick(dice, Object.keys(PATTERNS))], list = field.filter(c => fits(c) && f(c % size - m, row(c) - m, m)); if (list.length >= min && list.length <= max) return list; } return null; };
  let magmas = 0; const few = within(2, stage < 20 ? 2 : 3); // Schleim vermehrt sich mit jedem Zug, da reichen wenige
  if (form.name) { // Der Bauplan sagt, was wo steht. Was noch niemand kennt, bleibt weg
    const n = layers(), cast = {frost: wants("frost") || stage >= FROM.frost && chance(.7), block: wants("block") || stage >= FROM.block && chance(.8) || wants("dust") && stage > 3 && chance(.5), core: wants("core") || stage >= FROM.core && chance(.75), imp: wants("imp"), slime: wants("slime"), pod: wants("pod"), magma: stage >= FROM.magma && chance(.75) && !pull}, tough = stage > 24 && chance(.6);
    signs.forEach((l, c) => { if ((l === "*" || l === "x") && wants("dust")) dust.push(c); const what = SIGNS[l]; if (!what || !cast[what]) return; cells[c] = {block: String(n), frost: FROST, core: l === "=" ? SHIELD : CORES[tough ? 1 : 0], imp: IMPS[2], slime: SLIME, pod: POD, magma: MAGMA}[what]; if (what === "magma") magmas++; }); mingle(dice, all.filter(c => cells[c] === SLIME)).slice(few).forEach(c => { cells[c] = null; });
  } else {
    if (wants("block") || wants("pod") && stage > 6 && chance(.6) || stage >= FROM.block && chance(.3)) { const list = kinds[0] === "block" && chance(.4) ? field.filter(c => free(c) && Math.abs(row(c) - m - (size % 2 ? 1 : .5)) < .1) : spots(4, 16); if (!list?.length) return null; const n = Math.max(layers(), kinds[0] === "block" && list.length < 12 ? 2 : 1); for (const c of list) cells[c] = String(n); } // Oft eine durchgehende Steinwand
    if (wants("dust")) dust.push(...spots(6, 18, c => cells[c] !== HOLE) || []); // Staub darf auch unter Blöcken liegen
    if (wants("frost") || stage >= FROM.frost && chance(.3)) for (const c of spots(wants("frost") ? 6 : 3, 14) || []) cells[c] = FROST;
    if (wants("slime")) { const list = mingle(dice, field.filter(c => free(c) && row(c) > m)).slice(0, few); for (const c of list) cells[c] = SLIME; }
    if (stage >= FROM.magma && chance(.2) && !pull) { magmas = within(1, 2); for (const c of mingle(dice, field.filter(c => top(c) && cells[c] === null)).slice(0, magmas)) cells[c] = MAGMA; }
  }
  if (wants("pod") && !cells.includes(POD)) for (const c of mingle(dice, field.filter(c => top(c) && cells[c] === null && !R.lowest(cells, c, warps) && row(c) < m)).slice(0, stage < 14 ? 2 : stage < 60 ? 3 : 4)) cells[c] = POD;
  const prisms = stage >= FROM.prism && chance(.28) ? within(1, 2) : 0, count = test => cells.filter(test).length, more = 1.8 * rise(stage), half = [1, .7, .55][kinds.length - 1] * (hard ? 1.15 : 1) * load, goals = [];
  if (field.length - count(l => l !== HOLE && l !== null && l !== FROST) < 20) return null; // Zu voll
  if (cells.includes(SHIELD) && !cells.some(l => CORES.includes(l))) return null;
  for (const type of kinds) {
    if (type === "color") { const n = within(1, stage < 5 ? 2 : 3), need = Math.round((24 + 18 * more) * half * [1, .75, .6][n - 1]); for (const what of mingle(dice, R.COLORS).slice(0, n)) goals.push({type, what, need}); }
    if (type === "score") goals.push({type, need: Math.round((240 + 360 * more) * half / 10) * 10});
    if (type === "energy") goals.push({type, need: Math.round((9 + 5 * more) * half)});
    if (type === "form") { const what = stage < 12 ? within(0, 1) : pick(dice, [0, 1, 1, 2, 3]); goals.push({type, what, need: what > 1 ? 1 + (stage > 30) : 4 + Math.round(3 * more)}); }
    if (type === "dust") goals.push({type, need: dust.length});
    if (HURDLES[type]) goals.push({type, need: needOf(type, cells)});
    if (type === "code") { let code = ""; for (const n = Math.round((8 + 6 * more) * half); code.length < n;) code += pick(dice, R.COLORS.filter(l => l !== code.at(-1))); goals.push({type, what: code, need: code.length}); }
  }
  const least = {slime: 2, pod: 2, dust: 5, frost: 5}; if (goals.some(g => g.need < (least[g.type] || 1))) return null;
  const turn = R.tilt(pull); // Der fertige Entwurf wird umgeklappt, so stimmt er für jede Schwerkraft
  return {stage, size, level, cells: all.map(c => cells[turn(c)]), goals: goals.slice(0, 4), hard, ...(form.name && {name: form.name}), ...(pull && {pull}), ...(dust.length && {dust: dust.map(turn)}), ...(warps.length && {warps}), ...(prisms && {prisms}), ...(magmas && {magmas})};
}
/* Was in einem Level steckt, für die Hinweise beim ersten Mal und für die Bewertung */
const partsIn = plan => { const has = test => plan.cells.some(test); return [["block", has(l => BLOCKS.includes(l))], ["slime", has(l => l === SLIME)], ["pod", has(l => l === POD)], ["dust", !!plan.dust?.length], ["frost", has(l => l === FROST || isIce(l))], ["core", has(l => CORES.includes(l))], ["warp", !!plan.warps?.length], ["prism", !!plan.prisms || has(l => l === PRISM)], ["magma", has(l => l === MAGMA)], ["imp", has(l => IMPS.includes(l))], ["pull", !!plan.pull]].filter(([, on]) => on).map(([k]) => k); };
/* Spielt ein Level zur Probe: Aus einigen zufälligen Zügen nimmt es den, der den Aufgaben am meisten hilft. Liefert {fuel, ends} oder null: den Treibstoff, der dafür am Start nötig war, und nach welchem Anteil der Züge jede Aufgabe fertig war. */
function rehearse(plan, seed, most, look = 5) {
  const R = createRules(plan.size, plan.level), state = R.create(seed, {plan: {...plan, fuel: 999}}), dice = {seed}; let used = 0; if (!state) return null; const ends = state.goals.map(() => 0);
  const tough = l => BLOCKS.indexOf(l) + 1 + 2 * (CORES.indexOf(l) + 1) + .6 * isIce(l), worth = s => s.goals.reduce((n, g) => n + g.have / g.need, 0) * 100 + s.cells.filter(R.isExtra).length * 3 - s.cells.reduce((n, l) => n + (l === null ? 0 : tough(l)), 0) * .8 + s.fuel * 3;
  while (state.count < most) {
    if (R.stuck(state)) R.shuffle(state);
    const some = [...mingle(dice, R.options(state.cells)).slice(0, look).map(o => [o.a, o.b]), ...mingle(dice, state.cells.flatMap((l, c) => R.isExtra(l) ? [c] : [])).slice(0, 1).map(c => [c])]; let best = null, value = -1e9;
    for (const [a, b] of some) { const s = {...state, cells: [...state.cells], hay: [...state.hay], forms: [...state.forms], goals: state.goals.map(g => ({...g}))}, r = b === undefined ? R.tap(s, a) : R.play(s, a, b), v = r.ok ? worth(s) : -1e9; if (v > value) { best = s; value = v; } }
    if (!best) return null; used = Math.max(used, 1000 - state.fuel); Object.assign(state, best); state.goals.forEach((g, i) => { if (g.have >= g.need) ends[i] ||= state.count; }); if (R.won(state)) return {fuel: used, ends: ends.map(n => n / state.count)};
    if (state.cells.filter(l => l === SLIME).length > plan.size * 2) return null; // Der Schleim hat das Feld überwuchert, das wird nichts mehr
  }
  return null;
}
const REHEARSALS = 7, LONGEST = 40, DRAFTS = 2; // DRAFTS: so viele brauchbare Entwürfe treten gegeneinander an
/* Baut das Level in kleinen Schritten, damit die Anzeige dazwischen weiterläuft. makeStage macht alle Schritte auf einmal. */
function* stageSteps(base, stage) {
  if (isPuzzle(base, stage)) { const plan = yield* puzzleSteps(base, stage); if (plan) return plan; }
  const high = rise(stage), mid = trend(stage), goal = hardOf(stage) ? 11 + 4 * mid : 5 + 8 * high, good = []; let load = 1;
  for (let round = 0; round < 90 && good.length < (stage < 4 ? 1 : DRAFTS); round++) {
    const plan = sketch(base, stage, round, load), least = Math.round((goal - round / 5) * (plan?.goals.some(g => g.type === "slime") ? .4 : plan?.goals.some(g => g.type === "energy") ? .65 : 1)); if (!plan) continue; // Findet sich lange nichts, genügt ein kürzeres Level. Energie tankt nach, dort reicht immer weniger
    const runs = [], ends = []; let failed = 0;
    for (let i = 0; i < REHEARSALS && failed < (runs.length ? 3 : 2) && !(i === 3 && Math.max(0, ...runs) < least); i++) { const run = rehearse(plan, diceOf(base, stage, round, i + 1).seed, LONGEST); if (run) { runs.push(run.fuel); ends.push(run.ends); } else failed++; yield; }
    if (failed > (runs.length ? 2 : 1)) { load *= .85; continue; } /* Nicht zu schaffen: der nächste Entwurf wird kleiner */ if (runs.length + failed < REHEARSALS) continue; runs.sort((a, b) => a - b); const middle = runs[runs.length >> 1]; if (middle < least || middle > 24 + 6 * mid) { load = Math.min(2, load * (middle < least ? 1.15 : .85)); continue; } // Zu leicht oder zu lang: der nächste wird größer oder kleiner
    const ease = [2.5 - 1.75 * high, 1.27 - .6 * mid, .95 - .4 * mid][plan.hard]; // So viel mehr oder weniger, als der Proberoboter im Mittel brauchte. Nie weniger als bei seinem besten Versuch, bei schweren (nicht sehr schweren) beim zweitbesten, zu schaffen ist es also immer
    /* Schön ist ein Level, in dem viel Verschiedenes steckt, in dem mehrere Aufgaben etwa gleichzeitig fertig werden und in dem Glück nicht alles entscheidet */
    const even = ends.reduce((n, e) => n + Math.min(...e), 0) / ends.length, luck = (runs.at(-1) - runs[0]) / middle, charm = 1.1 * Math.min(4, partsIn(plan).length) + !!plan.name + 1.5 * even - luck;
    good.push({charm, plan: {...plan, fuel: Math.min(LONGEST + 5, Math.max(plan.hard ? 8 : 11, runs[plan.hard === 1 ? 1 : 0], Math.ceil(middle * ease)))}});
  }
  if (good.length) return good.reduce((a, b) => b.charm > a.charm ? b : a).plan;
  return {stage, size: 7, level: "leicht", cells: Array(49).fill(null), goals: [{type: "color", what: "a", need: 20}, {type: "color", what: "b", need: 20}], hard: 0, fuel: 25}; // Kommt praktisch nie vor
}
function makeStage(base, stage) { const steps = stageSteps(base, stage); for (;;) { const {done, value} = steps.next(); if (done) return value; } }
/* ---------- Rätsel ----------
   Ein festes Feld, ein bis drei Züge, und nichts fällt nach. Aller Sternenstaub muss weg, das geht nur mit der richtigen Zugfolge.
   Der Generator legt Steine aus, spielt alle Zugfolgen durch und merkt sich, welche Felder jede erreicht. Dann sucht er eine besondere aus, am liebsten eine, die erst ein Extra baut und es dann zündet, und legt Staub auf Felder, die sonst kaum eine schafft.
   So gibt es immer eine Lösung, und einfach drauflos geht es nicht. */
const isPuzzle = (base, stage) => { if (stage <= FIRST.length) return FIRST[stage - 1] === "puzzle"; const block = Math.floor(stage / 5); return stage % 5 === 1 + Math.floor(random(diceOf(base, 23, block)) * 4) && (block % 3 > 0 || stage < 30); }; // Zwischen zwei schweren Leveln liegt meistens eins
function* puzzleSteps(base, stage) {
  const moves = stage < 9 ? 2 : pick(diceOf(base, stage, 5), stage < 25 ? [2, 2, 3] : [2, 3, 3]), good = [];
  for (let round = 0; round < 140 && good.length < 3; round++) {
    const plan = riddle(diceOf(base, stage, 900 + round), stage, moves); if (plan) good.push(plan); yield;
  }
  return good.length ? good.reduce((a, b) => b.charm > a.charm ? b : a) : null;
}
function riddle(dice, stage, moves) {
  const chance = p => random(dice) < p, size = pick(dice, [7, 7, 8]), R = createRules(size, "leicht"), m = (size - 1) / 2, wide = size - 2 * pick(dice, [0, 1, 1]), from = (size - wide) / 2, cells = Array(size * size).fill(HOLE), high = Array.from({length: size}, (_, k) => k < from || k >= from + wide ? 0 : 3 + Math.floor(random(dice) * 3)), tall = Math.max(...high) + 1, colors = R.COLORS.slice(0, pick(dice, [4, 4, 5]));
  /* Säulen verschiedener Höhe, darüber freie Felder */
  for (let k = from; k < from + wide; k++) for (let r = size - tall - 1; r < size - 1; r++) if (r >= 0) { const c = r * size + k; if (size - 1 - r > high[k]) { cells[c] = EMPTY; continue; } const bad = [[1, 2, k - from > 1], [size, 2 * size, r > 1]].filter(([p, q, on]) => on && cells[c - p] === cells[c - q]).map(([p]) => cells[c - p]); if (k > from && cells[c - 1] === cells[c - size] && cells[c - 1] === cells[c - size - 1]) bad.push(cells[c - 1]); cells[c] = pick(dice, colors.filter(l => !bad.includes(l))); }
  const stones = () => cells.flatMap((l, c) => R.isStone(l) ? [c] : []), put = (l, test = () => true) => { const some = stones().filter(test); if (some.length) cells[pick(dice, some)] = l; }, low = c => c >= size * (size - 3);
  if (stage > 8 && chance(.3)) put(MAGMA, c => cells[c - size] === EMPTY); if (stage > 8 && chance(.3)) put(PRISM); if (chance(.35)) for (let i = 0; i < 2; i++) put("1", low); if (stage > 11 && chance(.25)) put(CORES[0], low);
  if (cells.includes(CORES[0])) for (let i = 0; i < 2; i++) put(SHIELD, low); if (R.matches(cells.map(l => l === EMPTY ? null : l)).length) return null;
  const field = cells.flatMap((l, c) => l === HOLE ? [] : [c]), seed = Math.floor(random(dice) * 1e9), plan = {stage, size, level: "leicht", cells, goals: [{type: "dust", need: field.length}], dust: field, hard: 0, still: true, seed, fuel: moves}, start = R.create(0, {plan}), leaves = []; let spent = 0;
  /* Alle Zugfolgen. rich: baut selbst ein Extra und zündet es, wild: ein Komet war dabei, dessen Ziel niemand kennt */
  const go = (state, path, rich, wild) => {
    const all = [...R.options(state.cells).map(o => [o.a, o.b]), ...state.cells.flatMap((l, c) => R.isExtra(l) ? [[c]] : [])];
    for (const step of all) {
      if (spent > 1500) return; const s = {...state, cells: [...state.cells], hay: [], forms: [...state.forms], dust: [...state.dust], goals: state.goals.map(g => ({...g}))}, r = step.length > 1 ? R.play(s, ...step) : R.tap(s, step[0]); if (!r.ok) continue; spent++;
      const fired = r.steps.flatMap(x => x.blasts).length, comet = wild || r.steps.some(x => x.made.some(m => m.kind === R.COMET)), way = [...path, step], left = new Set(s.dust);
      leaves.push({way, left, rich: rich + fired * 3 + r.steps.length - 1 + r.steps.some(x => x.sunk) + r.steps.flatMap(x => x.made).length, wild: comet, over: way.length === moves || R.over(s)}); if (way.length < moves && !R.over(s)) go(s, way, leaves.at(-1).rich, comet);
    }
  };
  go(start, [], 0, false); if (spent > 1500 || leaves.length < 12) return null;
  const lit = x => field.filter(c => !x.left.has(c)), last = leaves.filter(x => x.way.length === moves && !x.wild).sort((a, b) => b.rich - a.rich).slice(0, 12); let best = null;
  for (const x of last) {
    const reach = lit(x); if (reach.length < 5) continue; let rivals = leaves.filter(y => y !== x), dust = [];
    while (dust.length < Math.min(9, reach.length)) { const c = reach.filter(c => !dust.includes(c)).map(c => [rivals.filter(y => !y.left.has(c)).length, c]).sort((a, b) => a[0] - b[0] || a[1] - b[1])[0]; dust.push(c[1]); rivals = rivals.filter(y => !y.left.has(c[1])); if (!rivals.length && dust.length > 4) break; }
    const first = new Set(rivals.map(y => String(y.way[0]))); first.add(String(x.way[0])); if (rivals.some(y => y.way.length < moves) || rivals.length > 3 + leaves.length / 60 || first.size > 2) continue; // Kürzer geht es nicht, und höchstens zwei Anfänge führen ans Ziel
    const charm = x.rich - rivals.length * .3 + partsIn(plan).length; if (!best || charm > best.charm) best = {charm, dust, way: x.way};
  }
  if (!best || best.charm < 3) return null;
  return {...plan, dust: best.dust, goals: [{type: "dust", need: best.dust.length}], way: best.way, charm: best.charm};
}
/* Dasselbe Level nach tries verlorenen Versuchen: kleinere Aufgaben, dünnere Hindernisse und Extras zum Start. Feld und Treibstoff bleiben.
   Jeder Fehlversuch zieht sicher etwas ab. Die ersten helfen am meisten, zusammen fast most, danach geht es in kleinen Schritten weiter. Bei schweren Leveln ist most kleiner, damit aus sehr schwer nicht leicht wird. */
const HELP = [{most: .45, gifts: 4}, {most: .24, gifts: 2}, {most: .14, gifts: 1}], HURDLES = {block: l => BLOCKS.includes(l), slime: l => l === SLIME, pod: l => l === POD, frost: l => l === FROST, core: l => CORES.includes(l), imp: l => IMPS.includes(l)};
const LAYERS = [BLOCKS, CORES, IMPS], listOf = l => LAYERS.find(list => list.includes(l)), needOf = (type, cells) => cells.filter(HURDLES[type]).reduce((n, l) => n + (type === "imp" ? 1 + IMPS.indexOf(l) : 1), 0); // Beim Frostling zählt jedes Leben
function softer(plan, tries) {
  if (!tries) return plan;
  if (plan.still) { // Rätsel: ein Feld mit Staub weniger, zuerst die kniffligsten, jedes dritte Mal stattdessen ein Zug mehr
    const n = plan.dust.length, off = Math.min(n - 1, tries - Math.floor(tries / 3)), dust = plan.dust.slice(off); return {...plan, dust, goals: [{...plan.goals[0], need: dust.length}], fuel: plan.fuel + Math.floor(tries / 3)};
  }
  const {most, gifts} = HELP[plan.hard], cells = [...plan.cells], thick = c => (listOf(cells[c])?.indexOf(cells[c]) || 0) + 1, order = mingle(diceOf(plan.stage, 31), cells.map((_, c) => c));
  /* n: so viel gibt es davon, off: so viel fällt weg */
  const hurdles = Object.values(HURDLES).map(test => order.filter(c => test(cells[c]))).filter(list => list.length).map(list => ({list, n: list.reduce((sum, c) => sum + thick(c), 0), off: 0}));
  const tasks = plan.goals.map(g => ({g, unit: g.type === "score" ? 10 : 1, off: 0})).filter(t => !HURDLES[t.g.type]).map(t => ({...t, n: t.g.need / t.unit})), parts = [...hurdles, ...tasks]; let more = 0;
  for (let t = 1; t <= Math.min(tries, 99); t++) {
    const share = Math.min(.6, most * (1 - .72 ** t) + .01 * t); let less = t > 1 && t - 1 <= gifts;
    for (const p of parts) { const off = Math.min(p.n - 1, Math.round(p.n * share)); if (off > p.off) { p.off = off; less = true; } }
    if (!less) { const p = parts.filter(p => p.n - p.off > 1).sort((a, b) => (a.off + 1) / a.n - (b.off + 1) / b.n)[0]; if (p && (more > 3 || (p.off + 1) / p.n <= share + .12)) p.off++; else more++; } // Mindestens eins, dort wo es am wenigsten ausmacht. Wäre auch das ein großer Schritt, gibt es dafür ein Extra
  }
  for (const {list, off} of hurdles) for (let i = 0; i < off; i++) { // Die dicksten Blöcke zuerst
    const c = list.reduce((a, b) => thick(b) > thick(a) ? b : a); if (thick(c) > 1) cells[c] = listOf(cells[c])[thick(c) - 2]; else { cells[c] = null; list.splice(list.indexOf(c), 1); }
  }
  const goals = plan.goals.map(g => { const t = tasks.find(t => t.g === g), need = t ? (t.n - t.off) * t.unit : needOf(g.type, cells); return {...g, need, ...g.type === "code" && {what: g.what.slice(0, need)}}; });
  const dust = goals.find(g => g.type === "dust"); return {...plan, cells, goals, ...(dust && {dust: order.filter(c => plan.dust.includes(c)).slice(0, dust.need)}), gifts: Math.min(8, Math.min(gifts, tries - 1) + more)};
}
