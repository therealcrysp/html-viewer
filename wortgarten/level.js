"use strict";
/* ---------- Level für den Weg ----------
   makeStage(lex, base, stage) baut Level Nummer stage. base ist die eigene Startzahl des Spielers, gleiche Zahlen ergeben immer dasselbe Level. Deshalb muss nur die Stufe gespeichert werden.
   Ein Entwurf entsteht aus einem Bauplan (bauplaene.js) oder aus einer frei erfundenen Form. Jeder wird mehrmals zur Probe gespielt: Daraus folgt, wie viele Tropfen man bekommt, und was sich nicht schaffen lässt, wird verworfen.
   Von den brauchbaren gewinnt der abwechslungsreichste. Ab und zu kommt statt eines Levels ein Rätsel, siehe unten. */
const GOALS = {score: 1, letter: 1, block: 1, start: 1, seed: 1, boom: 1, long: 1, ladder: 1, weed: 1, dry: 1, frost: 1, root: 1, gnome: 1}, INTRO = Object.keys(GOALS), FIRST = ["score", "letter", "block", "start", "seed", "puzzle", "boom", "long", "ladder", "weed", "dry", "frost", "root", "gnome"]; // FIRST: In dieser Reihenfolge lernt man alles kennen
/* Ab dieser Stufe kommt etwas auch dort vor, wo es nicht die Aufgabe ist */
const FROM = {block: 10, worm: 8, frost: 13, root: 15};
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
const introOf = (base, stage) => stage <= FIRST.length ? FIRST[stage - 1] : mingle(diceOf(base, 7, Math.floor((stage - 1) / INTRO.length)), INTRO)[(stage - 1) % INTRO.length]; // Danach je dreizehn Level alle Aufgaben einmal, neu gemischt
/* Was in den Bauplänen steht: Zeichen, wozu es gehört und welche Zeichen eine Aufgabe braucht */
const SIGNS = {"#": "block", x: "block", o: "frost", W: "root", "=": "root", G: "gnome", "~": "weed", "&": "seed", r: "worm"}, LAID = {}, needs = {block: /[#x]/, weed: /~/, seed: /&/, dry: /[*x]/, frost: /o/, root: /=/, gnome: /G/};
const NAMES = Object.keys(BLUEPRINTS), laid = (name, mirror, flip) => LAID[name + mirror + flip] ??= readMap(BLUEPRINTS[name], mirror, flip);
/* Prüft eine Feldform: Jedes Feld muss zu einer Geraden aus vier Feldern gehören und mit allen anderen zusammenhängen, sonst findet man dort nie ein Wort */
function fertile(size, holes) {
  const on = (r, c) => r >= 0 && c >= 0 && r < size && c < size && !holes.has(r * size + c), row = c => c / size | 0, field = Array.from({length: size * size}, (_, c) => c).filter(c => !holes.has(c));
  const useful = c => [[0, 1], [1, 0], [1, 1], [1, -1]].some(([dr, dc]) => [0, 1, 2, 3].some(i => [0, 1, 2, 3].every(j => on(row(c) + (j - i) * dr, c % size + (j - i) * dc))));
  return field.length >= 34 && field.every(useful) && partsOf(size, on, true).length === 1;
}
/* Eine freie Form: ein Umriss oder zwei, vereint oder geschnitten. Extra Löcher sind gespiegelt. */
function invent(dice, stage) {
  const chance = p => roll(dice) < p, size = oneOf(dice, [7, 8, 8]), m = (size - 1) / 2, names = Object.keys(OUTLINES), one = OUTLINES[oneOf(dice, names)], two = OUTLINES[oneOf(dice, names)], way = stage < 5 ? 0 : Math.floor(roll(dice) * 4), flip = chance(.5) ? -1 : 1, holes = new Set();
  const inside = (x, y) => way === 1 ? one(x, y, m) && two(x, y, m) : way === 2 ? one(x, y, m) && two(-x, -y, m) : way === 3 ? one(x, y, m) || two(x * 1.4, y * 1.4, m) : one(x, y, m);
  for (let c = 0; c < size * size; c++) if (!inside(flip * (c % size - m), (c / size | 0) - m)) holes.add(c);
  if (stage > 6 && chance(.35)) { const c = Math.floor(roll(dice) * size * size); holes.add(c); holes.add(c - c % size + size - 1 - c % size); }
  return fertile(size, holes) ? {size, holes, signs: Array.from({length: size * size}, (_, c) => holes.has(c) ? "_" : ".")} : null;
}
/* Ein Bauplan, der zur Aufgabe passt. Derselbe kommt frühestens nach vier Stufen wieder, außer es gibt zu wenige passende. */
function suited(dice, base, stage, kind) {
  const fits = NAMES.filter(name => !needs[kind] || needs[kind].test(BLUEPRINTS[name])), some = fits.filter(name => (NAMES.indexOf(name) + (base >>> 0) + stage) % 4 === 0), name = oneOf(dice, some.length ? some : fits), mirror = roll(dice) < .5, flip = roll(dice) < .35;
  const map = laid(name, mirror, flip && !/[&r]/.test(BLUEPRINTS[name])); return {name, size: map.size, holes: new Set(map.at("_")), signs: map.signs}; // Samen und Raupen stehen nur richtig herum sinnvoll
}
function sketch(base, stage, round, load = 1) { // load: Umfang der Aufgaben
  const dice = diceOf(base, stage, round), chance = p => roll(dice) < p, between = (a, b) => a + Math.floor(roll(dice) * (b - a + 1)), hard = hardOf(stage), kinds = [introOf(base, stage)];
  const drawn = stage > 2 && (["root", "gnome"].includes(kinds[0]) || chance(stage < 6 ? .35 : .7)), form = stage === 1 ? {size: 7, holes: new Set(), signs: Array(49).fill(".")} : drawn && suited(dice, base, stage, kinds[0]) || invent(dice, stage); if (!form) return null;
  const {size, holes, signs} = form, m = (size - 1) / 2, level = stage > 8 && chance(.35 + .6 * rise(stage)) ? "mittel" : "leicht", all = Array.from({length: size * size}, (_, c) => c), cells = all.map(c => holes.has(c) ? HOLE : null), row = c => c / size | 0, field = all.filter(c => cells[c] !== HOLE);
  const top = c => { for (let x = c - size; x >= 0; x -= size) if (cells[x] !== HOLE) return false; return true; }, under = c => all.filter(x => x > c && x % size === c % size && cells[x] !== HOLE).length, free = c => cells[c] === null && !top(c);
  const others = INTRO.filter(k => k !== kinds[0] && !["root", "gnome"].includes(k) && (!form.name || !needs[k] || needs[k].test(signs.join("")))); // Auf einem Bauplan nur, was dort eingezeichnet ist
  if (stage > INTRO.length - 4 && others.length && (hard > 1 || chance(.2 + .6 * rise(stage)))) kinds.push(oneOf(dice, others)); // Zwei Aufgaben auf einmal
  const more = 1.8 * rise(stage), half = (kinds.length > 1 ? .65 : 1) * [1, 1.15, 1.35][hard] * load, share = field.length / 56, wants = k => kinds.includes(k), layers = () => stage < 6 ? 1 : oneOf(dice, stage < 20 ? [1, 2, 2] : stage < 60 ? [2, 2, 2, 3] : [2, 2, 3, 3]), dry = [];
  const spots = (min, max, fits = free) => { for (let i = 0; i < 12; i++) { const f = PATTERNS[oneOf(dice, Object.keys(PATTERNS))], some = field.filter(c => fits(c) && f(c % size - m, row(c) - m, m)); if (some.length >= min && some.length <= max * share) return some; } return null; };
  /* Erst die Hindernisse, dann die Samen */
  if (form.name) { // Der Bauplan sagt, was wo steht. Was noch niemand kennt, bleibt weg
    const n = layers(), tough = stage > 24 && chance(.6), cast = {block: wants("block") || stage >= FROM.block && chance(.7) || wants("dry") && chance(.5), frost: wants("frost") || stage >= FROM.frost && chance(.7), root: wants("root") || stage >= FROM.root && chance(.75), gnome: wants("gnome"), weed: wants("weed"), seed: wants("seed"), worm: stage >= FROM.worm && chance(.75)};
    signs.forEach((l, c) => { if ((l === "*" || l === "x") && wants("dry")) dry.push(c); const what = SIGNS[l]; if (what && cast[what]) cells[c] = {block: ICE[n - 1], frost: FROST, root: l === "=" ? VINE : ROOTS[tough ? 1 : 0], gnome: GNOMES[stage < 25 ? 1 : 2], weed: WEED, seed: SEED, worm: WORM}[what]; });
  } else {
    if (wants("block") || stage >= FROM.block && chance(.3)) { const list = spots(5, 15), n = layers(); if (!list) return null; for (const c of list) cells[c] = ICE[n - 1]; }
    if (wants("dry")) dry.push(...spots(6, 17, c => cells[c] !== HOLE) || []); // Trockene Erde darf auch unter Eis liegen
    if (wants("frost") || stage >= FROM.frost && chance(.3)) for (const c of spots(wants("frost") ? 5 : 3, 12) || []) cells[c] = FROST;
    if (wants("weed")) { const list = mingle(dice, field.filter(c => free(c) && row(c) > m)).slice(0, between(5 + Math.round(trend(stage)), stage < 20 ? 6 : stage < 60 ? 8 : 10)); for (const c of list) cells[c] = WEED; }
    if (stage >= FROM.worm && chance(.2)) for (const c of mingle(dice, field.filter(c => top(c) && cells[c] === null)).slice(0, between(1, 2))) cells[c] = WORM;
  }
  if (wants("seed") && !cells.includes(SEED)) for (const c of mingle(dice, field.filter(c => top(c) && cells[c] === null && under(c) > 3)).slice(0, stage < 9 ? 2 : between(3, stage < 25 ? 3 : stage < 60 ? 4 : 5))) cells[c] = SEED;
  const count = test => cells.filter(test).length, goals = [], letters = T.letters.goals; if (count(l => l === null || l === FROST) < 28 || cells.includes(VINE) && !cells.some(l => ROOTS.includes(l))) return null;
  for (const type of kinds) {
    if (type === "score") goals.push({type, need: Math.round((130 + 150 * more) * half * 64 / size ** 2 / 5) * 5});
    if (type === "letter") { const n = stage < 6 ? 2 : between(2, 3); for (const what of mingle(dice, Object.keys(letters)).slice(0, n)) goals.push({type, what, need: Math.max(2, Math.round(letters[what] * (1.1 + .7 * more) * half * (n > 2 ? .8 : 1)))}); }
    if (HURDLES[type]) goals.push({type, need: needOf(type, cells)});
    if (type === "dry") goals.push({type, need: dry.length});
    if (type === "start") { const need = Math.max(3, Math.min(8, Math.round((4.8 + 3.4 * more) * half))); goals.push({type, what: oneOf(dice, MOTTOS[need]), need}); }
    if (type === "long") { const what = stage > 20 && chance(.25 + .4 * rise(stage)) ? 6 : 5; goals.push({type, what, need: Math.max(2, Math.round((5 + 4 * more) * half * (what > 5 ? .6 : 1)))}); }
    if (type === "ladder") { const what = oneOf(dice, half < .9 ? [[3, 4, 5], [3, 4, 5, 6], [4, 5, 5]] : stage < 16 ? [[3, 3, 4, 4, 5], [3, 4, 4, 5, 5]] : stage < 60 ? [[3, 4, 4, 5, 5, 6], [4, 4, 5, 5, 6], [3, 4, 5, 6, 7]] : [[4, 4, 5, 5, 6, 6], [4, 5, 5, 6, 6], [4, 5, 5, 6, 7], [3, 4, 5, 5, 6, 7]]); goals.push({type, what, need: what.length}); }
    if (type === "boom") goals.push({type, need: Math.max(2, Math.min(stage < 60 ? 9 : 12, Math.round((4 + 3 * more) * half)))});
  }
  const least = {weed: 4, seed: 2, dry: 5, frost: 5, block: 4}; if (goals.some(g => g.need < (least[g.type] || 1))) return null;
  return {stage, size, level, cells, goals: goals.slice(0, 4), hard, ...(form.name && {name: form.name}), ...(dry.length && {dry})};
}
/* Was in einem Level steckt, für die Hinweise beim ersten Mal und für die Bewertung */
const partsIn = plan => { const has = test => plan.cells.some(test); return [["block", has(l => ICE.includes(l))], ["seed", has(l => l === SEED)], ["weed", has(l => l === WEED)], ["dry", !!plan.dry?.length], ["frost", has(l => l === FROST) || !!plan.frost?.length], ["root", has(l => ROOTS.includes(l))], ["worm", has(l => l === WORM)], ["gnome", has(l => GNOMES.includes(l))]].filter(([, on]) => on).map(([k]) => k); };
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
const REHEARSALS = 5, LONGEST = 28, DRAFTS = 2, SEEN = {5: .7, 6: .45, 7: .25}; // DRAFTS: so viele brauchbare Entwürfe treten gegeneinander an, SEEN: so oft fällt einem Menschen ein Wort dieser Länge auf
/* Baut das Level in kleinen Schritten, damit die Anzeige dazwischen weiterläuft. makeStage macht alle Schritte auf einmal. */
function* stageSteps(lex, base, stage) {
  if (isPuzzle(base, stage)) { const plan = yield* puzzleSteps(lex, base, stage); if (plan) return plan; }
  const hard = hardOf(stage), high = rise(stage), mid = trend(stage), goal = hard ? 6 + hard + 2 * mid : (stage < 9 ? 4 : 5) + 3 * high, good = []; let load = 1 + .4 * high;
  for (let round = 0; round < 90 && good.length < (stage < 4 ? 1 : DRAFTS); round++) {
    const plan = sketch(base, stage, round, load); if (!plan) continue;
    const least = Math.round(goal - round / 5), runs = []; let failed = 0; // Findet sich lange nichts, genügt ein kürzeres Level
    for (let i = 0; i < REHEARSALS && failed < 2 && !(i === 2 && Math.max(0, ...runs) < least); i++) { const n = rehearse(lex, plan, diceOf(base, stage, round, i + 1).seed, LONGEST); if (n) runs.push(n); else failed++; yield; }
    if (failed > 1) { load *= .85; continue; } // Nicht zu schaffen: der nächste Entwurf wird kleiner
    runs.sort((a, b) => a - b); const middle = runs[runs.length >> 1]; if (runs.length + failed < REHEARSALS || middle < least) { load = Math.min(2.5, load * 1.2); continue; } // Zu leicht: der nächste wird größer
    const ease = [1.95 - 1.15 * high, 1.15 - .55 * mid, .9 - .35 * mid][hard]; // So viel mehr oder weniger, als der Proberoboter im Mittel brauchte. Nie weniger als bei seinem besten Versuch, zu schaffen ist es also immer
    const charm = 1.1 * Math.min(4, partsIn(plan).length) + !!plan.name - (runs.at(-1) - runs[0]) / middle; // Schön ist ein Level, in dem viel Verschiedenes steckt und Glück nicht alles entscheidet
    good.push({charm, plan: {...plan, fuel: Math.min(LONGEST + 8, Math.max(hard ? 8 - hard : stage < 5 ? 12 : Math.round(11 - 4 * mid), runs[0], Math.ceil(middle * ease)))}});
  }
  if (good.length) return good.reduce((a, b) => b.charm > a.charm ? b : a).plan;
  return {stage, size: 7, level: "leicht", cells: Array(49).fill(null), goals: [{type: "score", need: 150}], hard, fuel: 16}; // Kommt praktisch nie vor
}
function makeStage(lex, base, stage) { const steps = stageSteps(lex, base, stage); for (;;) { const {done, value} = steps.next(); if (done) return value; } }
/* ---------- Rätsel ----------
   Ein festes Beet, ein bis drei Wörter, und nichts wächst nach. Alle trockenen Felder müssen gegossen werden, das geht nur mit den richtigen Wörtern.
   Der Generator legt Buchstaben aus, spielt alle gut lesbaren Wortfolgen durch und merkt sich, welche Felder jede erreicht. Dann sucht er eine besondere aus, am liebsten eine, die erst ein Extra baut und es dann zündet, und trocknet Felder aus, die sonst kaum eine schafft.
   So gibt es immer eine Lösung, und irgendein Wort genügt nicht. way enthält die Lösung: je Zug den Weg des Worts oder das Feld des Extras. */
const isPuzzle = (base, stage) => { if (stage <= FIRST.length) return FIRST[stage - 1] === "puzzle"; const block = Math.floor(stage / 5); return stage % 5 === 1 + Math.floor(roll(diceOf(base, 23, block)) * 4) && (block % 3 > 0 || stage < 30); }; // Zwischen zwei schweren Leveln liegt meistens eins
function* puzzleSteps(lex, base, stage) {
  const words = stage < 9 ? 1 : oneOf(diceOf(base, stage, 5), stage < 25 ? [1, 2, 2] : [2, 2, 3]), good = [];
  for (let round = 0; round < 60 && good.length < 4; round++) { const plan = yield* riddle(lex, diceOf(base, stage, 900 + round), stage, words); if (plan) good.push(plan); yield; }
  return good.length ? good.reduce((a, b) => b.charm > a.charm ? b : a) : null;
}
function* riddle(lex, dice, stage, words) {
  const chance = p => roll(dice) < p, size = oneOf(dice, words > 2 ? [6, 6] : [6, 7]), R = rulesFor(size, "leicht"), own = {...lex, tips: lex.deal.leicht.tips}, wide = size - oneOf(dice, [0, 0, 1]), cells = Array(size * size).fill(HOLE), high = Array.from({length: size}, (_, k) => k < wide ? 3 + Math.floor(roll(dice) * (size > 6 ? 3 : 2)) : 0), tall = Math.max(...high) + 1;
  /* Säulen verschiedener Höhe, darüber freie Felder. Die Buchstaben legt das Spiel selbst so aus, dass Wörter darin stecken. */
  for (let k = 0; k < wide; k++) for (let r = Math.max(0, size - tall); r < size; r++) cells[r * size + k] = size - r > high[k] ? HOLE : null;
  if (cells.filter(l => l === null).length < 18) return null; const deal = R.create(own, Math.floor(roll(dice) * 1e9), {solo: true, trial: true, plan: {stage, fuel: 9, cells, goals: [{type: "long", what: 5, need: 9}]}});
  for (let k = 0; k < wide; k++) for (let r = Math.max(0, size - tall); r < size; r++) if (size - r > high[k]) deal.cells[r * size + k] = EMPTY;
  const letters = c => R.VALUES[deal.cells[c]], some = mingle(dice, deal.cells.flatMap((l, c) => letters(c) ? [c] : [])), low = some.filter(c => c >= size * (size - 2));
  if (stage > 9 && chance(.4)) for (const c of low.slice(0, 2)) deal.cells[c] = ICE[0]; if (stage > 10 && chance(.25)) { const c = some.find(c => letters(c) && c >= size && deal.cells[c - size] === EMPTY); if (c) deal.cells[c] = WORM; }
  const field = deal.cells.flatMap((l, c) => l === HOLE || l === EMPTY || l === WORM ? [] : [c]), plan = {stage, size, level: "leicht", cells: deal.cells, goals: [{type: "dry", need: field.length}], dry: field, hard: 0, still: true, fuel: words}, leaves = []; let spent = 0;
  /* Alle Folgen aus Wörtern und gezündeten Extras. rich: So viel steckt drin, ein selbst gebautes und gezündetes Extra zählt am meisten */
  function* go(state, path, rich) {
    const extras = state.cells.flatMap((l, c) => R.isExtra(l) ? [[c]] : []), all = [...extras, ...state.fuel > 0 ? R.readable(own.tips, state.cells).filter(p => p.length >= R.MIN_LENGTH) : []]; if (all.length > 40) { spent = 1e9; return; }
    for (const step of all) {
      if (spent > 900) return; const s = {...state, cells: [...state.cells], dry: [...state.dry], last: [], goals: state.goals.map(g => ({...g}))}, r = step.length > 1 ? R.play(own, s, step) : R.trigger(own, s, step[0]); if (!r.ok) continue; if (++spent % 24 === 0) yield;
      const way = [...path, step], n = rich + (step.length > 1 ? .4 * (step.length - 3) + (r.eaten.length > 0) : 3 + r.chain); leaves.push({way, left: new Set(s.dry), rich: n, words: words - s.fuel}); if (!R.won(s) && (s.fuel > 0 || s.cells.some(R.isExtra))) yield* go(s, way, n);
    }
  }
  yield* go(R.create(own, 1, {solo: true, plan}), [], 0); if (spent > 900 || leaves.length < 6) return null;
  const last = leaves.filter(x => x.words === words).sort((a, b) => b.rich - a.rich).slice(0, 10); let best = null;
  for (const x of last) {
    const reach = field.filter(c => !x.left.has(c)); if (reach.length < 5) continue; let rivals = leaves.filter(y => !x.way.every((m, i) => m === y.way[i]) && !y.way.every((m, i) => m === x.way[i])), dry = [];
    while (dry.length < Math.min(10, reach.length)) { const c = reach.filter(c => !dry.includes(c)).map(c => [rivals.filter(y => !y.left.has(c)).length, c]).sort((a, b) => a[0] - b[0] || a[1] - b[1])[0]; dry.push(c[1]); rivals = rivals.filter(y => !y.left.has(c[1])); if (!rivals.length && dry.length > 4) break; }
    const first = new Set(rivals.map(y => String(y.way[0]))); first.add(String(x.way[0])); if (rivals.some(y => y.words < words) || rivals.length > 2 + leaves.length / 40 || first.size > 2) continue; // Mit weniger Wörtern geht es nicht, und höchstens zwei Anfänge führen ans Ziel
    const {way, rich} = leaves.filter(y => y.way.every((m, i) => m === x.way[i]) && !dry.some(c => y.left.has(c))).reduce((a, b) => b.way.length < a.way.length ? b : a), used = way.filter(m => m.length > 1).length, charm = rich - rivals.length * .3 + partsIn(plan).length; if (used === words && (!best || charm > best.charm)) best = {charm, dry, way}; // way: ohne überflüssige Züge am Ende
  }
  return best && best.charm > 3 ? {...plan, dry: best.dry, goals: [{type: "dry", need: best.dry.length}], way: best.way, charm: best.charm} : null;
}
/* Dasselbe Level nach tries verlorenen Versuchen: kleinere Aufgaben, dünnere Hindernisse und Extras zum Start. Feld und Tropfen bleiben.
   Jeder Fehlversuch zieht sicher etwas ab. Die ersten helfen am meisten, zusammen fast most, danach geht es in kleinen Schritten weiter. Bei schweren Leveln ist most kleiner, damit aus sehr schwer nicht leicht wird. */
const HELP = [{most: .45, gifts: 4}, {most: .24, gifts: 2}, {most: .18, gifts: 1}], HURDLES = {block: l => ICE.includes(l), weed: l => l === WEED, seed: l => l === SEED, frost: l => l === FROST, root: l => ROOTS.includes(l), gnome: l => GNOMES.includes(l)};
const needOf = (type, cells) => cells.filter(HURDLES[type]).reduce((n, l) => n + (type === "gnome" ? 1 + GNOMES.indexOf(l) : 1), 0); // Beim Wichtel zählt jedes Leben
function softer(plan, tries) {
  if (!tries) return plan;
  if (plan.still) { // Rätsel: ein trockenes Feld weniger, zuerst die kniffligsten, jedes dritte Mal stattdessen ein Wort mehr
    const n = plan.dry.length, off = Math.min(n - 1, tries - Math.floor(tries / 3)), dry = plan.dry.slice(off); return {...plan, dry, goals: [{...plan.goals[0], need: dry.length}], fuel: plan.fuel + Math.floor(tries / 3)};
  }
  const {most, gifts} = HELP[plan.hard], cells = [...plan.cells], thick = c => (layersOf(cells[c])?.indexOf(cells[c]) || 0) + 1, order = mingle(diceOf(plan.stage, 31), cells.map((_, c) => c));
  /* n: so viel gibt es davon, off: so viel fällt weg */
  const hurdles = Object.values(HURDLES).map(test => order.filter(c => test(cells[c]))).filter(list => list.length).map(list => ({list, n: list.reduce((sum, c) => sum + thick(c), 0), off: 0}));
  const tasks = plan.goals.map(g => ({g, unit: g.type === "score" ? 5 : 1, off: 0})).filter(t => !HURDLES[t.g.type]).map(t => ({...t, n: t.g.need / t.unit})), parts = [...hurdles, ...tasks]; let more = 0;
  for (let t = 1; t <= Math.min(tries, 99); t++) {
    const share = Math.min(.6, most * (1 - .72 ** t) + .01 * t); let less = t > 1 && t - 1 <= gifts;
    for (const p of parts) { const off = Math.min(p.n - 1, Math.round(p.n * share)); if (off > p.off) { p.off = off; less = true; } }
    if (!less) { const p = parts.filter(p => p.n - p.off > 1).sort((a, b) => (a.off + 1) / a.n - (b.off + 1) / b.n)[0]; if (p && (more > 3 || (p.off + 1) / p.n <= share + .12)) p.off++; else more++; } // Mindestens eins, dort wo es am wenigsten ausmacht. Wäre auch das ein großer Schritt, gibt es dafür ein Extra
  }
  for (const {list, off} of hurdles) for (let i = 0; i < off; i++) { // Das Dickste zuerst
    const c = list.reduce((a, b) => thick(b) > thick(a) ? b : a); if (thick(c) > 1) cells[c] = layersOf(cells[c])[thick(c) - 2]; else { cells[c] = null; list.splice(list.indexOf(c), 1); }
  }
  const goals = plan.goals.map(g => {
    const t = tasks.find(t => t.g === g), need = t ? (t.n - t.off) * t.unit : needOf(g.type, cells); if (need === g.need) return g;
    return {...g, need, ...g.type === "start" && {what: MOTTOS[need][plan.stage % MOTTOS[need].length]}, ...g.type === "ladder" && {what: g.what.slice(0, need)}}; // Ein kürzeres Wort oder eine kürzere Treppe
  });
  const dry = goals.find(g => g.type === "dry"); return {...plan, cells, goals, ...(dry && {dry: order.filter(c => plan.dry.includes(c)).slice(0, dry.need)}), gifts: Math.min(8, Math.min(gifts, tries - 1) + more)};
}
