"use strict";
/* ---------- Level für den Weg ----------
   makeStage(lex, base, stage) baut Level Nummer stage. base ist die eigene Startzahl des Spielers, gleiche Zahlen ergeben immer dasselbe Level. Deshalb muss nur die Stufe gespeichert werden.
   Ein Entwurf entsteht aus einem Bauplan (bauplaene.js) oder aus einer frei erfundenen Form. Jeder wird mehrmals zur Probe gespielt: Daraus folgt, wie viele Tropfen man bekommt, und was sich nicht schaffen lässt, wird verworfen.
   Von den brauchbaren gewinnt der abwechslungsreichste. Ab und zu kommt statt eines Levels ein Rätsel, siehe unten.
   Jede Gegend hat ihre Lieblingsaufgaben (SCENERY), und jedes zehnte Level hat die Form ihres Wahrzeichens. */
const FIRST = ["score", "letter", "block", "start", "seed", "puzzle", "boom", "bee", "long", "weed", "name", "dry", "bud", "frost", "ladder", "root", "chain", "gnome"], INTRO = FIRST.filter(k => k !== "puzzle"), GOALS = Object.fromEntries(INTRO.map(k => [k, 1])); // FIRST: In dieser Reihenfolge lernt man alles kennen
/* Je Gegend, in derselben Reihenfolge wie LANDS in gaerten.js: Diese Aufgaben kommen dort besonders oft vor, die erste gleich zu Beginn. Was davon auf dem Feld liegt, wächst dort auch neben anderen Aufgaben. */
const SCENERY = [["weed", "name", "letter", "seed"], ["bee", "letter", "boom", "start"], ["dry", "long", "seed", "chain"], ["name", "bee", "dry", "ladder"], ["root", "bud", "weed", "start"], ["root", "chain", "ladder", "score"], ["frost", "gnome", "block", "long"], ["bud", "dry", "seed", "start"], ["dry", "block", "boom", "letter"], ["gnome", "bud", "name", "ladder"]];
const sceneryOf = stage => kitOf(legOf(stage)), CLASH = [["start", "chain", "ladder", "long"], ["name", "letter", "start", "ladder"]]; // CLASH: davon höchstens eine Aufgabe je Level, sonst wird es unübersichtlich
/* Ab dieser Stufe kommt etwas auch dort vor, wo es nicht die Aufgabe ist */
const FROM = {block: 10, worm: 8, bud: 14, frost: 15, root: 17};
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
const MOTTOS = T.letters.mottos, HERBS = Object.values(T.letters.plants);
/* Ein Pflanzenname mit so vielen Buchstaben, am liebsten einer aus der Gegend. pick: Zahl, die unter mehreren auswählt */
function plantFor(need, stage, pick) { const fits = list => list.filter(w => w.length === need), own = fits(HERBS[sceneryOf(stage)]), some = own.length ? own : fits(HERBS.flat()); return some[pick % some.length]; }
const mingle = (dice, list) => { const all = [...list]; for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(roll(dice) * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; } return all; }, oneOf = (dice, list) => list[Math.floor(roll(dice) * list.length)];
const diceOf = (...n) => { const d = {seed: 0}; for (const x of n) { d.seed = Math.imul(d.seed ^ x, 0x9E3779B1) | 0; roll(d); d.seed = Math.floor(roll(d) * 4294967296) | 0; } return d; };
/* Die Grundschwierigkeit ist eine Sinuswelle, die immer weiter steigt. trend ist ihre Mitte: am Anfang 0, Stufe 10 rund .22, Stufe 50 rund .59, Stufe 100 rund .74, danach langsamer, aber ohne Ende.
   Eine Welle dauert fünf Stufen. Ihr Kamm ist ein schweres Level, danach fällt sie ab, und jede liegt höher als die vorige. Die ersten zehn Stufen schwingen nur wenig.
   Mit rise wachsen Aufgaben, Hindernisse und Wortlängen, und der Vorrat wird knapper. */
const trend = stage => stage / (stage + 35), rise = stage => Math.max(0, trend(stage) + .2 * Math.min(1, stage / 10) * Math.cos(stage * Math.PI * .4));
const hardOf = stage => stage % 10 === 0 ? 2 : stage % 5 === 0 ? 1 : 0; // Jedes fünfte Level ist schwer, jedes zehnte sehr schwer
/* Die Hauptaufgabe einer Stufe. Nach dem Kennenlernen in jeder Gegend die vier Lieblinge und fünf andere. Zum Schluss kommt eine, die zum Wahrzeichen passt. */
function introOf(base, stage) {
  if (stage <= FIRST.length) return FIRST[stage - 1]; const land = sceneryOf(stage), own = SCENERY[land], tour = Math.floor((stage - 1) / 10), k = (stage - 1) % 10, dice = diceOf(base, 7, tour);
  const map = Object.values(LANDMARKS)[land], next = SCENERY[sceneryOf(stage + 10)][0], fits = own.filter(kind => kind !== next && (!needs[kind] || needs[kind].test(map))), last = fits[(1 + Math.floor(tour / SCENERY.length)) % fits.length]; if (k === 9) return last;
  const list = [own[0], ...mingle(dice, [...own.slice(1), ...mingle(dice, INTRO.filter(kind => !own.includes(kind))).slice(0, 5)])]; if (list[8] === last) [list[7], list[8]] = [list[8], list[7]]; return list[k]; // Nie zweimal dieselbe hintereinander
}
/* Was in den Bauplänen steht: Zeichen, wozu es gehört und welche Zeichen eine Aufgabe braucht */
const SIGNS = {"#": "block", x: "block", o: "frost", W: "root", "=": "root", G: "gnome", "~": "weed", "&": "seed", r: "worm", k: "bud"}, LAID = {}, needs = {block: /[#x]/, weed: /~/, seed: /&/, dry: /[*x]/, frost: /o/, root: /=/, gnome: /G/, bud: /k/};
const NAMES = Object.keys(BLUEPRINTS), laid = (name, mirror, flip) => LAID[name + mirror + flip] ??= readMap(BLUEPRINTS[name] || LANDMARKS[name], mirror, flip);
/* Prüft eine Feldform: Jedes Feld muss zu einer Geraden aus vier Feldern gehören und mit allen anderen zusammenhängen, sonst findet man dort nie ein Wort */
function fertile(size, holes) {
  const on = (r, c) => r >= 0 && c >= 0 && r < size && c < size && !holes.has(r * size + c), row = c => c / size | 0, field = Array.from({length: size * size}, (_, c) => c).filter(c => !holes.has(c));
  const useful = c => [[0, 1], [1, 0], [1, 1], [1, -1]].some(([dr, dc]) => [0, 1, 2, 3].some(i => [0, 1, 2, 3].every(j => on(row(c) + (j - i) * dr, c % size + (j - i) * dc))));
  return field.length >= 34 && field.every(useful) && partsOf(size, on, true).length === 1;
}
/* Neue Buchstaben kommen nur vom Rand und fallen wie Sand. Prüft, ob sie gleich genug Felder erreichen und nach und nach jedes, wenn man wegräumt, woran man herankommt. So wird kein Level mittendrin leer oder unschaffbar. */
const AIRY = 24;
function airy(size, cells) {
  const {beside} = rulesFor(size, "leicht"), left = new Set(cells.flatMap((l, c) => l === FROST || isFixed(l) ? [c] : [])), reached = new Set(), at = (r, k) => k >= 0 && k < size && reached.has(r * size + k);
  for (let first = true, more = true; more; first = false) {
    more = false; cells.forEach((l, c) => { if (l === HOLE || left.has(c) || reached.has(c)) return; const r = c / size | 0, k = c % size; let up = r - 1; while (up >= 0 && cells[up * size + k] === HOLE) up--; if (up < 0 || at(up, k) || at(r - 1, k - 1) || at(r - 1, k + 1)) { reached.add(c); more = true; } });
    if (first && reached.size < AIRY) return false; const bound = [...left].some(c => ROOTS.includes(cells[c]));
    for (const c of left) if (cells[c] === VINE ? !bound : beside(c).some(x => reached.has(x))) { left.delete(c); more = true; }
  }
  return reached.size === cells.filter(l => l !== HOLE).length;
}
/* Eine freie Form: ein Umriss oder zwei, vereint oder geschnitten. Extra Löcher sind gespiegelt. */
function invent(dice, stage) {
  const chance = p => roll(dice) < p, size = oneOf(dice, [7, 8, 8]), m = (size - 1) / 2, names = Object.keys(OUTLINES), one = OUTLINES[oneOf(dice, names)], two = OUTLINES[oneOf(dice, names)], way = stage < 5 ? 0 : Math.floor(roll(dice) * 4), flip = chance(.5) ? -1 : 1, holes = new Set();
  const inside = (x, y) => way === 1 ? one(x, y, m) && two(x, y, m) : way === 2 ? one(x, y, m) && two(-x, -y, m) : way === 3 ? one(x, y, m) || two(x * 1.4, y * 1.4, m) : one(x, y, m);
  for (let c = 0; c < size * size; c++) if (!inside(flip * (c % size - m), (c / size | 0) - m)) holes.add(c);
  if (stage > 6 && chance(.35)) { const c = Math.floor(roll(dice) * size * size); holes.add(c); holes.add(c - c % size + size - 1 - c % size); }
  return fertile(size, holes) ? {size, holes, signs: Array.from({length: size * size}, (_, c) => holes.has(c) ? "_" : ".")} : null;
}
/* Ein Bauplan, der zur Aufgabe passt. Derselbe kommt frühestens nach vier Stufen wieder, außer es gibt zu wenige passende. Jede zehnte Stufe bekommt das Wahrzeichen. */
function suited(dice, base, stage, kind) {
  if (stage % 10 === 0) { const name = Object.keys(LANDMARKS)[sceneryOf(stage)], map = laid(name, roll(dice) < .5, false); return {name, size: map.size, holes: new Set(map.at("_")), signs: map.signs}; }
  const fits = NAMES.filter(name => !needs[kind] || needs[kind].test(BLUEPRINTS[name])), some = fits.filter(name => (NAMES.indexOf(name) + (base >>> 0) + stage) % 4 === 0), name = oneOf(dice, some.length ? some : fits), mirror = roll(dice) < .5, flip = roll(dice) < .35;
  const map = laid(name, mirror, flip && !/[&r]/.test(BLUEPRINTS[name])); return {name, size: map.size, holes: new Set(map.at("_")), signs: map.signs}; // Samen und Raupen stehen nur richtig herum sinnvoll
}
function sketch(base, stage, round, load = 1) { // load: Umfang der Aufgaben
  const dice = diceOf(base, stage, round), chance = p => roll(dice) < p, between = (a, b) => a + Math.floor(roll(dice) * (b - a + 1)), hard = hardOf(stage), kinds = [introOf(base, stage)], own = SCENERY[sceneryOf(stage)];
  const drawn = stage > 2 && (["root", "gnome"].includes(kinds[0]) || stage % 10 === 0 || chance(stage < 6 ? .35 : .7)), form = stage === 1 ? {size: 7, holes: new Set(), signs: Array(49).fill(".")} : drawn && suited(dice, base, stage, kinds[0]) || invent(dice, stage); if (!form) return null;
  const {size, holes, signs} = form, m = (size - 1) / 2, level = stage > 8 && chance(.35 + .6 * rise(stage)) ? "mittel" : "leicht", all = Array.from({length: size * size}, (_, c) => c), cells = all.map(c => holes.has(c) ? HOLE : null), row = c => c / size | 0, field = all.filter(c => cells[c] !== HOLE);
  const top = c => { for (let x = c - size; x >= 0; x -= size) if (cells[x] !== HOLE) return false; return true; }, under = c => all.filter(x => x > c && x % size === c % size && cells[x] !== HOLE).length, free = c => cells[c] === null && !top(c);
  const others = INTRO.filter(k => k !== kinds[0] && !["root", "gnome"].includes(k) && !CLASH.some(list => list.includes(k) && list.includes(kinds[0])) && (stage > FIRST.length || FIRST.indexOf(k) < stage) && (!form.name || !needs[k] || needs[k].test(signs.join("")))), dear = others.filter(k => own.includes(k)); // Auf einem Bauplan nur, was dort eingezeichnet ist
  if (stage > 9 && others.length && (hard > 1 || chance(.2 + .6 * rise(stage)))) kinds.push(oneOf(dice, dear.length && chance(.5) ? dear : others)); // Zwei Aufgaben auf einmal
  const more = 1.8 * rise(stage), two = kinds.length > 1, half = (two ? .65 : 1) * [1, 1.15, 1.35][hard] * load, share = field.length / 56, wants = k => kinds.includes(k), layers = () => stage < 6 ? 1 : oneOf(dice, stage < 20 ? [1, 2, 2] : stage < 60 ? [2, 2, 2, 3] : [2, 2, 3, 3]), dry = [];
  const budOf = () => BUDS[oneOf(dice, stage < 20 ? [0, 1] : [0, 1, 1, 2])]; // Mal fast offen, mal noch ganz zu
  const spots = (min, max, fits = free) => { for (let i = 0; i < 12; i++) { const f = PATTERNS[oneOf(dice, Object.keys(PATTERNS))], some = field.filter(c => fits(c) && f(c % size - m, row(c) - m, m)); if (some.length >= min && some.length <= max * share) return some; } return null; };
  /* Erst die Hindernisse, dann die Samen */
  if (form.name) { // Der Bauplan sagt, was wo steht. Was noch niemand kennt, bleibt weg
    const n = layers(), tough = stage > 24 && chance(.6), grows = k => wants(k) || stage >= FROM[k] && chance(own.includes(k) || stage % 10 === 0 ? .9 : .6), cast = {block: grows("block") || wants("dry") && chance(.5), frost: grows("frost"), root: grows("root"), gnome: wants("gnome"), weed: wants("weed"), seed: wants("seed"), worm: grows("worm"), bud: grows("bud")};
    signs.forEach((l, c) => { if ((l === "*" || l === "x") && wants("dry")) dry.push(c); const what = SIGNS[l]; if (what && cast[what]) cells[c] = {block: ICE[n - 1], frost: FROST, root: l === "=" ? VINE : ROOTS[tough ? 1 : 0], gnome: GNOMES[stage < 25 ? 1 : 2], weed: WEED, seed: SEED, worm: WORM, bud: budOf()}[what]; });
  } else {
    if (wants("block") || stage >= FROM.block && chance(.3)) { const list = spots(5, 15), n = layers(); if (!list) return null; for (const c of list) cells[c] = ICE[n - 1]; }
    if (wants("dry")) dry.push(...spots(6, 17, c => cells[c] !== HOLE) || []); // Trockene Erde darf auch unter Eis liegen
    if (wants("bud") || stage >= FROM.bud && chance(.25)) { const list = []; for (const c of mingle(dice, field.filter(c => free(c) && row(c) < size - 1))) if (list.length < (wants("bud") ? 5 : 3) && list.every(x => Math.abs(x % size - c % size) + Math.abs(row(x) - row(c)) > 2)) list.push(c); for (const c of list) cells[c] = budOf(); }
    if (wants("frost") || stage >= FROM.frost && chance(.3)) for (const c of spots(wants("frost") ? 5 : 3, 12) || []) cells[c] = FROST;
    if (wants("weed")) { const list = mingle(dice, field.filter(c => free(c) && row(c) > m)).slice(0, between(5 + Math.round(trend(stage)), stage < 20 ? 6 : stage < 60 ? 8 : 10)); for (const c of list) cells[c] = WEED; }
    if (stage >= FROM.worm && chance(.2)) for (const c of mingle(dice, field.filter(c => top(c) && cells[c] === null)).slice(0, between(1, 2))) cells[c] = WORM;
  }
  if (wants("seed") && !cells.includes(SEED)) for (const c of mingle(dice, field.filter(c => top(c) && cells[c] === null && under(c) > 3)).slice(0, stage < 9 ? 2 : between(3, stage < 25 ? 3 : stage < 60 ? 4 : 5))) cells[c] = SEED;
  const count = test => cells.filter(test).length, goals = [], letters = T.letters.goals; if (count(l => l === null || l === FROST) < 28 || cells.includes(VINE) && !cells.some(l => ROOTS.includes(l)) || !airy(size, cells)) return null;
  for (const type of kinds) {
    if (type === "score") goals.push({type, need: Math.round((130 + 150 * more) * half * 64 / size ** 2 / 5) * 5});
    if (type === "letter") { const n = stage < 6 ? 2 : between(2, 3); for (const what of mingle(dice, Object.keys(letters)).slice(0, n)) goals.push({type, what, need: Math.max(2, Math.min(18, Math.round(letters[what] * (1.1 + .7 * more) * half * (n > 2 ? .8 : 1))))}); }
    if (HURDLES[type]) goals.push({type, need: needOf(type, cells)});
    if (type === "dry") goals.push({type, need: dry.length});
    if (type === "start") { const need = Math.max(3, Math.min(two ? 6 : 8, Math.round((4.8 + 3.4 * more) * half))); goals.push({type, what: oneOf(dice, MOTTOS[need]), need}); }
    if (type === "name") { const need = Math.max(5, Math.min(two ? 7 : 9, Math.round((5 + 3.4 * more) * half))); goals.push({type, what: plantFor(need, stage, Math.floor(roll(dice) * 99)), need}); }
    if (type === "bee") goals.push({type, need: Math.max(3, Math.min(two ? 5 : 8, Math.round((3.6 + 2.6 * more) * half)))});
    if (type === "chain") goals.push({type, need: Math.max(3, Math.min(two ? 5 : 8, Math.round((4 + 2.8 * more) * half)))});
    if (type === "long") { const what = stage > 20 && chance(.25 + .4 * rise(stage)) ? 6 : 5; goals.push({type, what, need: Math.max(2, Math.round((5 + 4 * more) * half * (what > 5 ? .6 : 1)))}); }
    if (type === "ladder") { const what = oneOf(dice, half < .9 ? [[3, 4, 5], [3, 4, 5, 6], [4, 5, 5]] : stage < 16 ? [[3, 3, 4, 4, 5], [3, 4, 4, 5, 5]] : stage < 60 ? [[3, 4, 4, 5, 5, 6], [4, 4, 5, 5, 6], [3, 4, 5, 6, 7]] : [[4, 4, 5, 5, 6, 6], [4, 5, 5, 6, 6], [4, 5, 5, 6, 7], [3, 4, 5, 5, 6, 7]]); goals.push({type, what, need: what.length}); }
    if (type === "boom") goals.push({type, need: Math.max(2, Math.min(stage < 60 ? 9 : 12, Math.round((4 + 3 * more) * half)))});
  }
  const least = {weed: 4, seed: 2, dry: 5, frost: 5, block: 4, bud: 2}; if (goals.some(g => g.need < (least[g.type] || 1))) return null;
  return {stage, size, level, cells, goals: goals.slice(0, 4), hard, ...(form.name && {name: form.name}), ...(dry.length && {dry})};
}
/* Was in einem Level steckt, für die Hinweise beim ersten Mal und für die Bewertung */
const partsIn = plan => { const has = test => plan.cells.some(test); return [["block", has(l => ICE.includes(l))], ["seed", has(l => l === SEED)], ["weed", has(l => l === WEED)], ["dry", !!plan.dry?.length], ["frost", has(l => l === FROST) || !!plan.frost?.length], ["root", has(l => ROOTS.includes(l))], ["worm", has(l => l === WORM)], ["gnome", has(l => GNOMES.includes(l))], ["bud", has(l => BUDS.includes(l))], ["bee", plan.goals.some(g => g.type === "bee")], ["chain", plan.goals.some(g => g.type === "chain")]].filter(([, on]) => on).map(([k]) => k); };
const memo = {}, rulesFor = (size, level) => memo[size + level] ??= createRules(size, level);
/* Spielt ein Level zur Probe: Aus einigen Wörtern, die gerade zu sehen sind, nimmt es das, was den Aufgaben am meisten hilft. Lange Wörter übersieht es oft, wie ein Mensch. look: unter so vielen Wörtern wählt es. Liefert die Tropfen, die dafür am Start nötig waren, oder 0. */
function rehearse(lex, plan, seed, most, look = 3) {
  const R = rulesFor(plan.size, plan.level), own = {...lex, tips: lex.deal[plan.level].tips}, dice = {seed: seed | 0}; let used = 1;
  const state = R.create(own, seed, {solo: true, trial: true, plan: {...plan, fuel: 999}}); state.light = true;
  while (state.count < most) {
    const extra = state.cells.findIndex(R.isExtra); if (extra >= 0) { used = Math.max(used, 1000 - state.fuel); R.trigger(own, state, extra); if (R.won(state)) return used; } // Vor jedem Zug muss noch ein Tropfen da sein
    R.offer(own, state); const words = R.readable(own.tips, state.cells).filter(p => p.length >= R.MIN_LENGTH); if (!words.length) { R.shuffle(own, state); if (!roll(dice)) return 0; state.count++; continue; }
    const path = mingle(dice, words.filter((p, i) => !i || p.length < 5 || roll(dice) < SEEN[Math.min(7, p.length)])).slice(0, look).map(p => [p, R.promise(state, p)]).reduce((a, b) => b[1] > a[1] ? b : a)[0];
    used = Math.max(used, 1000 - state.fuel); if (!R.play(own, state, path).ok) return 0; if (R.won(state)) return used;
  }
  return 0;
}
const REHEARSALS = 5, LONGEST = 28, DRAFTS = 2, SEEN = {5: .7, 6: .45, 7: .25}, KNACK = {long: 1.3, ladder: 1.3, bee: 1.1, weed: 1.12, block: 1.08, chain: .93, bud: .93}, EACH = ["start", "ladder", "chain", "bee", "long"]; // DRAFTS: so viele brauchbare Entwürfe treten gegeneinander an, SEEN: so oft fällt einem Menschen ein Wort dieser Länge auf, KNACK: so viel mehr oder weniger Tropfen braucht ein Anfänger dafür als im Schnitt, EACH: Hier bringt ein Wort die Aufgabe höchstens um eins weiter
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
    /* So viel mehr oder weniger, als der Proberoboter im Mittel brauchte. Je mehr das Glück mitredet, desto mehr gibt es dazu. Nie weniger als bei seinem besten Versuch und nie weniger, als Wörter verlangt sind: Zu schaffen ist es also immer. */
    const ease = [1.88 - 1.1 * high, 1.25 - .45 * mid, .95 - .3 * mid][hard], luck = (runs.at(-2) - middle) * [.6, .25, .1][hard], tricky = plan.goals.map(g => KNACK[g.type] || 1), knack = Math.max(...tricky) > 1 ? Math.max(...tricky) : tricky.reduce((a, b) => a + b) / tricky.length;
    const words = Math.max(0, ...plan.goals.map(g => EACH.includes(g.type) ? g.need : 0)) + (hard ? 1 : 2);
    const charm = 1.1 * Math.min(4, partsIn(plan).length) + !!plan.name - (runs.at(-1) - runs[0]) / middle; // Schön ist ein Level, in dem viel Verschiedenes steckt und Glück nicht alles entscheidet
    good.push({charm, plan: {...plan, fuel: Math.min(LONGEST + 8, Math.max(hard ? 8 - hard : stage < 5 ? 12 : Math.round(11 - 4 * mid), runs[0], words, Math.ceil((middle * ease + luck) * knack)))}});
  }
  if (good.length) return good.reduce((a, b) => b.charm > a.charm ? b : a).plan;
  return {stage, size: 7, level: "leicht", cells: Array(49).fill(null), goals: [{type: "score", need: 150}], hard, fuel: 16}; // Kommt praktisch nie vor
}
function makeStage(lex, base, stage) { const steps = stageSteps(lex, base, stage); for (;;) { const {done, value} = steps.next(); if (done) return value; } }
/* ---------- Rätsel ----------
   Ein festes Beet, zwei oder drei Züge, und nichts wächst nach. Ein Zug ist ein Wort oder ein angetipptes Extra. Alle trockenen Felder müssen gegossen werden, das geht nur mit den richtigen Wörtern.
   Der Generator legt Buchstaben aus, spielt alle gut lesbaren Wortfolgen durch und merkt sich, welche Felder jede erreicht. Dann sucht er eine besondere aus, am liebsten eine, die erst ein Extra baut und es dann zündet, und trocknet Felder aus, die sonst kaum eine schafft.
   So gibt es immer eine Lösung, und irgendein Wort genügt nicht. way enthält die Lösung: je Zug den Weg des Worts oder das Feld des Extras. */
const isPuzzle = (base, stage) => { if (stage <= FIRST.length) return FIRST[stage - 1] === "puzzle"; const block = Math.floor(stage / 5); return stage % 5 === 1 + Math.floor(roll(diceOf(base, 23, block)) * 4) && (block % 3 > 0 || stage < 30); }; // Zwischen zwei schweren Leveln liegt meistens eins
function* puzzleSteps(lex, base, stage) {
  const turns = stage < 9 ? 2 : oneOf(diceOf(base, stage, 5), stage < 25 ? [2, 2, 3] : [2, 3, 3]), good = [];
  for (let round = 0; round < 60 && good.length < 4; round++) { const plan = yield* riddle(lex, diceOf(base, stage, 900 + round), stage, turns); if (plan) good.push(plan); yield; }
  return good.length ? good.reduce((a, b) => b.charm > a.charm ? b : a) : null;
}
function* riddle(lex, dice, stage, turns) {
  const chance = p => roll(dice) < p, size = oneOf(dice, turns > 2 ? [6, 6] : [6, 7]), R = rulesFor(size, "leicht"), own = {...lex, tips: lex.deal.leicht.tips}, wide = size - oneOf(dice, [0, 0, 1]), cells = Array(size * size).fill(HOLE), high = []; for (let k = 0; k < size; k++) { const h = 3 + Math.floor(roll(dice) * (size > 6 ? 3 : 2)), last = high[k - 1] ?? h; high.push(k < wide ? Math.max(last - 1, Math.min(last + 1, h)) : 0); } const tall = Math.max(...high) + 1;
  /* Säulen verschiedener Höhe, darüber freie Felder. Nachbarn unterscheiden sich um höchstens einen Stein, sonst würden sie wie Sand abrutschen. Die Buchstaben legt das Spiel selbst so aus, dass Wörter darin stecken. */
  for (let k = 0; k < wide; k++) for (let r = Math.max(0, size - tall); r < size; r++) cells[r * size + k] = size - r > high[k] ? HOLE : null;
  if (cells.filter(l => l === null).length < 18) return null; const deal = R.create(own, Math.floor(roll(dice) * 1e9), {solo: true, trial: true, plan: {stage, fuel: 9, cells, goals: [{type: "long", what: 5, need: 9}]}});
  for (let k = 0; k < wide; k++) for (let r = Math.max(0, size - tall); r < size; r++) if (size - r > high[k]) deal.cells[r * size + k] = EMPTY;
  const letters = c => R.VALUES[deal.cells[c]], some = mingle(dice, deal.cells.flatMap((l, c) => letters(c) ? [c] : [])), low = some.filter(c => c >= size * (size - 2));
  if (stage > 9 && chance(.4)) for (const c of low.slice(0, 2)) deal.cells[c] = ICE[0]; if (stage > FROM.bud && chance(.35)) deal.cells[some.find(c => letters(c)) ?? 0] = BUDS[0]; if (stage > 10 && chance(.25)) { const c = some.find(c => letters(c) && c >= size && deal.cells[c - size] === EMPTY); if (c) deal.cells[c] = WORM; }
  const field = deal.cells.flatMap((l, c) => l === HOLE || l === EMPTY || l === WORM ? [] : [c]), plan = {stage, size, level: "leicht", cells: deal.cells, goals: [{type: "dry", need: field.length}], dry: field, hard: 0, still: true, fuel: turns, ...(deal.cells.some(l => l === WORM || l === BUDS[0]) && {prize: oneOf(dice, [R.ROCKET, R.ROCKET, R.BOMB, R.BOMB, R.STORM])})}, leaves = []; let spent = 0; // prize: das Extra von Raupe und Knospe
  /* Alle Folgen aus Wörtern und gezündeten Extras. rich: So viel steckt drin, ein selbst gebautes und gezündetes Extra zählt am meisten */
  function* go(state, path, rich) {
    const extras = state.cells.flatMap((l, c) => R.isExtra(l) ? [[c]] : []), all = [...extras, ...R.readable(own.tips, state.cells).filter(p => p.length >= R.MIN_LENGTH)]; if (all.length > 40) { spent = 1e9; return; }
    for (const step of all) {
      if (spent > 900) return; const s = {...state, cells: [...state.cells], dry: [...state.dry], last: [], goals: state.goals.map(g => ({...g}))}, r = step.length > 1 ? R.play(own, s, step) : R.trigger(own, s, step[0]); if (!r.ok) continue; if (++spent % 24 === 0) yield;
      const way = [...path, step], n = rich + (step.length > 1 ? .4 * (step.length - 3) + (r.eaten.length > 0) : 3 + r.chain); leaves.push({way, left: new Set(s.dry), rich: n}); if (!R.over(s)) yield* go(s, way, n);
    }
  }
  yield* go(R.create(own, 1, {solo: true, plan}), [], 0); if (spent > 900 || leaves.length < 6) return null;
  const last = leaves.filter(x => x.way.length === turns).sort((a, b) => b.rich - a.rich).slice(0, 10); let best = null;
  for (const x of last) {
    const reach = field.filter(c => !x.left.has(c)); if (reach.length < 5) continue; let rivals = leaves.filter(y => !x.way.every((m, i) => m === y.way[i]) && !y.way.every((m, i) => m === x.way[i])), dry = [];
    while (dry.length < Math.min(10, reach.length)) { const c = reach.filter(c => !dry.includes(c)).map(c => [rivals.filter(y => !y.left.has(c)).length, c]).sort((a, b) => a[0] - b[0] || a[1] - b[1])[0]; dry.push(c[1]); rivals = rivals.filter(y => !y.left.has(c[1])); if (!rivals.length && dry.length > 4) break; }
    const first = new Set(rivals.map(y => String(y.way[0]))); first.add(String(x.way[0])); if (rivals.some(y => y.way.length < turns) || rivals.length > 2 + leaves.length / 40 || first.size > 2) continue; // Mit weniger Zügen geht es nicht, und höchstens zwei Anfänge führen ans Ziel
    const {way, rich} = x, charm = rich - rivals.length * .3 + partsIn(plan).length; if (!leaves.some(y => y.way.length < turns && !dry.some(c => y.left.has(c))) && (!best || charm > best.charm)) best = {charm, dry, way}; // Kein Zug am Ende ist überflüssig
  }
  return best && best.charm > 3 ? {...plan, dry: best.dry, goals: [{type: "dry", need: best.dry.length}], way: best.way, charm: best.charm} : null;
}
/* Dasselbe Level nach tries verlorenen Versuchen: kleinere Aufgaben, dünnere Hindernisse und Extras zum Start. Feld und Tropfen bleiben.
   Jeder Fehlversuch zieht sicher etwas ab. Die ersten helfen am meisten, zusammen fast most, danach geht es in kleinen Schritten weiter. Bei schweren Leveln ist most kleiner, damit aus sehr schwer nicht leicht wird. */
const HELP = [{most: .45, gifts: 4}, {most: .24, gifts: 2}, {most: .18, gifts: 1}], HURDLES = {block: l => ICE.includes(l), weed: l => l === WEED, seed: l => l === SEED, frost: l => l === FROST, root: l => ROOTS.includes(l), gnome: l => GNOMES.includes(l), bud: l => BUDS.includes(l)};
const needOf = (type, cells) => cells.filter(HURDLES[type]).reduce((n, l) => n + (type === "gnome" ? 1 + GNOMES.indexOf(l) : 1), 0); // Beim Wichtel zählt jedes Leben
function softer(plan, tries) {
  if (!tries) return plan;
  if (plan.still) { // Rätsel: ein trockenes Feld weniger, zuerst die kniffligsten, jedes dritte Mal stattdessen ein Zug mehr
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
    const t = tasks.find(t => t.g === g), need = t ? Math.max(g.type === "name" ? 3 : 1, t.n - t.off) * t.unit : needOf(g.type, cells); if (need === g.need) return g;
    return {...g, need, ...g.type === "start" && {what: MOTTOS[need][plan.stage % MOTTOS[need].length]}, ...g.type === "name" && {what: plantFor(need, plan.stage, plan.stage)}, ...g.type === "ladder" && {what: g.what.slice(0, need)}}; // Ein kürzeres Wort oder eine kürzere Treppe
  });
  const dry = goals.find(g => g.type === "dry"); return {...plan, cells, goals, ...(dry && {dry: order.filter(c => plan.dry.includes(c)).slice(0, dry.need)}), gifts: Math.min(8, Math.min(gifts, tries - 1) + more)};
}
