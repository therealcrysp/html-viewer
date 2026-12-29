"use strict";
/* ---------- Spielregeln, unabhängig von der Anzeige ----------
   Alles Zufällige kommt aus state.seed. Gleicher Stand und gleiche Züge ergeben auf jedem Gerät dasselbe Feld. */
/* Schwierigkeit: Je höher, desto länger sind die Wörter, die das Feld anlegt. Mittel ist die Voreinstellung.
   min: kürzestes erlaubtes Wort, from und to: Länge der angelegten Wörter, long: wie oft zuerst ganz lange versucht werden (beim Austeilen, beim Nachfüllen),
   worth: Wert eines gut lesbaren Wortes nach Länge ab 4, fields und tries: wie viele Felder und Wörter probiert werden, bis der Wert enough erreicht ist, tip: Länge des ersten Tipps,
   corners: wie oft beim Anlegen nur gerade Wege und wie oft zwei Ecken erlaubt sind, sonst ist es eine, bends: mit so vielen Ecken gilt ein Wort noch als gut lesbar,
   tricky: wie oft ein Wort mit einem schweren Buchstaben versucht wird, gifts: ab wie vielen Buchstaben es die Rakete und die Bombe gibt */
const LEVELS = {
  leicht: {min: 3, gifts: [4, 6], from: 4, to: 6, long: [0, 0], worth: [1.5, 3, 3, .5, 0, 0], fields: 10, tries: 55, enough: 40, tip: 4, corners: [.93, 0], bends: 1, tricky: .55},
  mittel: {min: 3, gifts: [4, 6], from: 0, to: 99, long: [25, 12], worth: [.2, 1.5, 3, 5, 5, 9], fields: 10, tries: 55, enough: 40, tip: 4, corners: [0, .08], bends: 1, tricky: .7},
  schwer: {min: 5, gifts: [5, 7], from: 5, to: 99, long: [40, 10], worth: [-.3, 3, 6, 8, 10, 12], fields: 20, tries: 140, enough: 100, tip: 6, corners: [0, .3], bends: 2, tricky: .6}
};
/* Auf kleineren Feldern liegen weniger Steine, darum zählt jeder mehr. Ein Wort bringt dort samt dem Punkt je Buchstabe etwa so viel mehr, wie Steine fehlen: 64/49 oder 64/36. */
const {values: BASE, weights: WEIGHTS, codes: CODES} = T.letters, VOWELS = new Set(T.letters.vowels), HARD = new Set(T.letters.hard);
/* Die Wortlisten in woerter/ sind zum Lesen und Ändern von Hand gedacht. Hier wird daraus eine sortierte Liste in der Schreibweise des Spiels, ohne Wörter, die sich nicht legen lassen. */
const readWords = text => [...new Set(text.normalize().toUpperCase().replace(/Ё/g, "Е").split(/\s+/).filter(w => w.length > 2 && [...w].every(l => Object.hasOwn(BASE, l))).map(w => [...w].map(l => CODES[l] || l.toLowerCase()).join("")))].sort();
const valuesFor = size => Object.fromEntries(Object.entries(BASE).map(([l, v]) => [l, Math.round((v + 1) * 64 / size ** 2 - 1)])), starFor = size => Math.round(25 * 64 / size ** 2);
function roll(state) { // mulberry32
  let t = state.seed = (state.seed + 0x6D2B79F5) | 0;
  t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61);
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
}
/* Was in Leveln außer Buchstaben und Extras auf dem Feld steht:
   HOLE Loch, ICE Eisblock in drei Dicken, SEED Samen, BLOOM Blume, WEED Unkraut, VINE Ranke, ROOTS Wurzel mit ein oder zwei Schichten, GNOMES Frostwichtel mit einem bis drei Leben, BUDS Knospe in drei Größen, WORM Raupe, EMPTY leeres Feld, bis etwas hineinfällt.
   Eis, Unkraut, Ranken, Wurzeln, Wichtel und Knospen stehen fest und halten auf, was darüber liegt. Darunter kommt nur schräg von der Seite etwas nach, sonst bleibt es leer. Ranken verschwinden erst mit der letzten Wurzel.
   Samen fallen mit, blühen am Boden auf und sind beim nächsten Wort weg. Die Raupe fällt auch mit und frisst nach jedem Wort, was unter ihr liegt. Am Boden wird sie zum Schmetterling und lässt ein Extra da.
   Jeder Treffer öffnet eine Knospe ein Stück, beim letzten wird sie zu einem Extra.
   Eingefrorene Buchstaben (state.frost) stehen auch fest, passen aber in Wörter. Dabei taut der Buchstabe auf und bleibt liegen. FROST steht nur in Bauplänen.
   Trockene Erde (state.dry) liegt unter den Buchstaben. Gegossen ist ein Feld, sobald sein Buchstabe gebraucht wird.
   Die Biene (state.bee) sitzt auf einem Buchstaben und fällt mit ihm. Kommt er in einem Wort vor, ist sie zufrieden und fliegt zum nächsten. Eine Explosion verscheucht sie nur. */
const HOLE = " ", ICE = ["1", "2", "3"], SEED = "&", BLOOM = "+", WEED = "#", VINE = "=", ROOTS = ["5", "6"], GNOMES = ["7", "8", "9"], BUDS = ["<", "(", "["], WORM = "~", EMPTY = ".", FROST = "o";
const LAYERS = [ICE, ROOTS, GNOMES, BUDS], layersOf = l => LAYERS.find(list => list.includes(l)), isFixed = l => l === WEED || l === VINE || !!layersOf(l);
const createRules = (SIZE, level) => {
  const LEVEL = Object.hasOwn(LEVELS, level) ? level : "mittel", WORDS = LEVELS[LEVEL];
  const CELLS = SIZE * SIZE, MIN_LENGTH = WORDS.min, [ROCKET_AT, BOMB_AT] = WORDS.gifts, STORM_AT = 8, DOUBLE_AT = 10, LONG = 9; // LONG: ab hier gilt ein Wort beim Anlegen als ganz lang
  const BOMB = "*", ROCKET = "^", STORM = "!", MINI = "%", isExtra = l => l === BOMB || l === ROCKET || l === STORM || l === MINI; // Extras liegen wie Buchstaben im Feld, passen aber in kein Wort
  const VALUES = valuesFor(SIZE);
  const LETTERS = Object.keys(WEIGHTS), TOTAL = LETTERS.reduce((n, l) => n + WEIGHTS[l], 0);
  const CODE = Object.fromEntries(LETTERS.map(l => [l, CODES[l] || l.toLowerCase()]));

  const random = roll;
  /* Häufige Buchstaben kommen öfter, aber Vokalmangel, Vokalflut und viele gleiche Buchstaben werden gebremst. */
  function draw(state, value) { // value: nur Buchstaben mit diesem Wert
    const on = state.cells.filter(l => VALUES[l]), vowels = on.filter(l => VOWELS.has(l)).length / (on.length || 1);
    const weights = LETTERS.map(l => {
      const expected = WEIGHTS[l] / TOTAL * CELLS, balance = on.length < 12 || !VOWELS.has(l) ? 1 : vowels < .34 ? 2 : vowels > .46 ? .5 : 1;
      return value && VALUES[l] !== value ? 0 : WEIGHTS[l] * balance / (1 + (on.filter(x => x === l).length / (expected + 1)) ** 2);
    });
    let at = random(state) * weights.reduce((a, b) => a + b, 0);
    return LETTERS[weights.findIndex(w => (at -= w) < 0)] || T.letters.vowels[1];
  }
  /* Erste Stelle in list ab lo, deren Wort nicht vor key steht */
  function lower(list, key, lo = 0, hi = list.length) {
    while (lo < hi) { const mid = (lo + hi) >> 1; if (list[mid] < key) lo = mid + 1; else hi = mid; }
    return lo;
  }
  const near = (a, b) => a !== b && Math.abs(a % SIZE - b % SIZE) < 2 && Math.abs((a / SIZE | 0) - (b / SIZE | 0)) < 2;
  const NEAR = Array.from({length: CELLS}, (_, a) => Array.from({length: CELLS}, (_, b) => b).filter(b => near(a, b)));
  CODE[BOMB] = BOMB; CODE[ROCKET] = ROCKET; CODE[STORM] = STORM; CODE[MINI] = MINI; for (const l of [HOLE, SEED, BLOOM, WEED, VINE, WORM, EMPTY, ...LAYERS.flat()]) CODE[l] = l;
  const LETTER = Object.fromEntries(LETTERS.map(l => [CODE[l], l]));
  const encode = letters => letters.map(l => CODE[l]).join("");
  const isWord = (list, letters) => { const key = encode(letters); return letters.length >= MIN_LENGTH && list[lower(list, key)] === key; };

  /* Wie ein Entscheidungsbaum: Geht es mit diesen Buchstaben noch zu irgendeinem Wort weiter? */
  const canStart = (list, letters) => { const key = encode(letters); return !!list[lower(list, key)]?.startsWith(key); };

  /* Sucht irgendein Wort und liefert seinen Weg, sonst null. forward: nur eins, das vorwärts läuft */
  function findWord(list, cells, min = MIN_LENGTH, forward = false) {
    const used = new Set();
    const walk = (cell, prefix, from) => {
      prefix += CODE[cells[cell]]; const at = lower(list, prefix, from);
      if (at >= list.length || !list[at].startsWith(prefix)) return null;
      used.add(cell);
      let found = list[at] === prefix && prefix.length >= min ? [cell] : null;
      for (const next of found ? [] : NEAR[cell]) if (!used.has(next) && (!forward || STEPS.has(next - cell))) { const rest = walk(next, prefix, at); if (rest) { found = [cell, ...rest]; break; } }
      used.delete(cell); return found;
    };
    for (let i = 0; i < CELLS; i++) { const path = walk(i, "", 0); if (path) return path; }
    return null;
  }
  /* Die Lupe: geht alle Wörter durch, die gerade im Feld stecken, und liefert die Wege zum längsten und zu dem mit den meisten Punkten. Oft ist es dasselbe.
     Wörter, die überwiegend rückwärts laufen, nimmt sie nur, wenn es gar keine anderen gibt. */
  function search(list, state) {
    const {cells} = state, path = []; let longest = null, best = null, good = false;
    const walk = (cell, prefix, from) => {
      prefix += CODE[cells[cell]]; const at = lower(list, prefix, from); if (at >= list.length || !list[at].startsWith(prefix)) return;
      path.push(cell);
      if (list[at] === prefix && path.length >= MIN_LENGTH) {
        const word = {path: [...path], points: points(path.map(c => cells[c]), bonus(state, path)).total + (state.goals ? 0 : fodder(state, path) * HAY)}, ahead = path.filter((c, i) => i && !STEPS.has(c - path[i - 1])).length * 3 < path.length, more = (a, b) => a.path.length - b.path.length || a.points - b.points;
        if (ahead && !good) { good = true; longest = best = null; } if (ahead || !good) {
        if (!longest || more(word, longest) > 0) longest = word; if (!best || word.points > best.points || word.points === best.points && more(word, best) > 0) best = word; }
      }
      for (const next of NEAR[cell]) if (!path.includes(next)) walk(next, prefix, at); path.pop();
    };
    for (let i = 0; i < CELLS; i++) walk(i, "", 0);
    return longest && {longest, best: best.points > longest.points ? best : longest};
  }
  const points = (letters, star = 0) => {
    const length = letters.length, values = letters.reduce((n, l) => n + VALUES[l], star), factor = length < DOUBLE_AT ? 1 : 2;
    return {length, values, star, factor, total: (length + values) * factor};
  };

  /* Gut lesbar ist ein Wort, wenn es gerade verläuft oder waagerecht und senkrecht mit einer Ecke von 90°, auf Schwer auch mit zweien. Schräge Wörter haben keine Ecke. Verbinden darf man trotzdem in alle Richtungen. Die acht Richtungen gehen im Kreis. */
  const DIRS = [[0, 1], [1, 1], [1, 0], [1, -1], [0, -1], [-1, -1], [-1, 0], [-1, 1]];
  const GO = Array.from({length: CELLS}, (_, cell) => DIRS.map(([dr, dc]) => { const r = (cell / SIZE | 0) + dr, c = cell % SIZE + dc; return r < 0 || c < 0 || r >= SIZE || c >= SIZE ? -1 : r * SIZE + c; }));
  const TURNS = [0, 2, 6]; // geradeaus, dann 90°
  const LOOSE = [0, 1, 7, 2, 6]; // auch 45°

  /* Leserichtung: nach rechts und nach unten, auch schräg. Nach links, nach oben und schräg nach links oben ist rückwärts. */
  const FORWARD = [0, 2, 1, 7, 3], CHANCE = [.4, .36, .12, .06, .06], STEPS = new Set(FORWARD.map(d => DIRS[d][0] * SIZE + DIRS[d][1]));
  const isForward = path => path.every((c, i) => !i || STEPS.has(c - path[i - 1]));

  /* Alle gut lesbaren geläufigen Wörter mit ihrem Weg. Rückwärts gelesene gehören nicht dazu: Das Feld legt sie nicht an, und kein Tipp zeigt sie. Spielen darf man sie trotzdem. */
  function readable(common, cells, loose = false) { // loose: auch mit einem beliebigen Knick
    const found = new Map(), path = [];
    const walk = (cell, prefix, from, dir, left) => {
      if (cell < 0 || path.includes(cell)) return;
      prefix += CODE[cells[cell]]; const at = lower(common, prefix, from);
      if (at >= common.length || !common[at].startsWith(prefix)) return;
      path.push(cell);
      if (common[at] === prefix && !found.has(prefix)) found.set(prefix, [...path]);
      if (dir < 0) for (const d of FORWARD) walk(GO[cell][d], prefix, at, d, loose ? 1 : d % 2 ? 0 : WORDS.bends);
      else for (const t of !left ? [0] : loose ? LOOSE : TURNS) if (FORWARD.includes((dir + t) % 8)) walk(GO[cell][(dir + t) % 8], prefix, at, (dir + t) % 8, left - (t > 0));
      path.pop();
    };
    for (let i = 0; i < CELLS; i++) walk(i, "", 0, -1, 0);
    return [...found.values()];
  }
  /* Jede Stufe legt nur Wörter aus ihrer eigenen Liste an. tricky: die mit einem schweren Buchstaben, using: alle mit einem bestimmten.
     tips: Wörter, die für die Stufe als geläufig gelten, also auch die der leichteren. */
  function lexicon(all, common, hard, easy) {
    const pools = {leicht: easy, mittel: common, schwer: hard}, deal = {}, known = [];
    for (const [name, {from, to}] of Object.entries(LEVELS)) {
      const own = pools[name]; known.push(...own);
      const words = own.filter(w => w.length >= from && w.length <= to && (w.length > 4 || from === 4)), having = (words, letters) => words.filter(w => [...letters].some(l => w.includes(CODE[l]))), tricky = having(words, T.letters.hard), rare = having(words, T.letters.rare); // Die seltensten kommen sonst fast nie
      deal[name] = {words, tricky: [...tricky, ...rare, ...rare, ...having(rare, T.letters.rarest)], long: words.filter(w => w.length >= LONG), own: new Set(own),
        using: Object.fromEntries([...HARD].map(l => [l, words.filter(w => w.includes(CODE[l]))])), tips: [...new Set(known)].sort((a, b) => a < b ? -1 : 1)};
    }
    for (const d of Object.values(deal)) { const memo = {}; d.first = {}; for (const w of d.words) (d.first[w[0]] ??= []).push(w); d.holding = code => memo[code] ??= d.words.filter(w => w.includes(code)); } // holding: alle mit diesem Buchstaben
    return {all, deal, tips: deal[LEVEL].tips};
  }
  /* Wie viel ein gut lesbares Wort zum Spielspaß beiträgt: je nach Stufe zählen kurze oder lange */
  const worth = path => WORDS.worth[Math.max(0, Math.min(path.length, LONG) - 4)];

  /* Geschmack: Das Spiel beobachtet, welche der gut lesbaren Wörter der Spieler findet und welche er liegen lässt, getrennt nach Länge, Leserichtung und Ecken.
     state.taste enthält je Merkmal [gefunden, angeboten], Älteres verblasst. Was er öfter findet, als es angeboten wird, kommt häufiger, damit er weniger suchen muss. Schnell Gefundenes zählt mehr. Gilt nur für dieses Spiel und bleibt auf dem Gerät. */
  const sized = n => `n${Math.min(n, 8)}`, headed = d => d === 0 ? "rechts" : d === 2 ? "runter" : isAhead(d) ? "schräg" : "rückwärts", isAhead = d => FORWARD.includes(d);
  function traits(path) {
    const way = i => GO[path[i]].indexOf(path[i + 1]); let corners = 0;
    for (let i = 1; i < path.length - 1; i++) if (way(i) !== way(i - 1)) corners++;
    return [sized(path.length), headed(way(0)), `e${Math.min(corners, 2)}`];
  }
  const taste = (state, trait) => { const [hit, offered] = state.taste?.[trait] || [0, 0]; return Math.max(.5, Math.min(2, (hit + 2) / (offered + 2))); };
  const likes = (state, path) => state.taste ? traits(path).reduce((n, t) => n * taste(state, t), 1) : 1;
  function observe(lex, state, path, ms) {
    const seen = {}, offers = readable(lex.tips, state.cells).filter(p => p.length >= MIN_LENGTH); offers.push(path);
    for (const p of offers) for (const t of traits(p)) seen[t] = (seen[t] || 0) + 1 / offers.length;
    const old = state.taste || {}, mine = traits(path), quick = ms > 0 && state.pace ? Math.max(.5, Math.min(1.5, state.pace / ms)) : 1; state.taste = {};
    if (ms > 0) state.pace = Math.round(state.pace ? state.pace * .8 + ms * .2 : ms); // Übliche Suchzeit
    for (const t of new Set([...Object.keys(old), ...Object.keys(seen)])) { const [hit, offered] = old[t] || [0, 0]; state.taste[t] = [hit * .93 + mine.includes(t) * quick, offered * .93 + (seen[t] || 0)].map(n => Math.round(n * 1000) / 1000); }
  }

  /* Sucht für ein Wort einen gut lesbaren Weg durch passende Buchstaben und leere Felder. So verbindet es alte mit neuen Steinen. */
  function fit(state, cells, code, empty, isOld, given) {
    const path = [], start = Math.floor(random(state) * CELLS);
    const bend = random(state), none = WORDS.corners[0] * Math.min(1, taste(state, "e0")) + Math.max(0, taste(state, "e0") - 1) * .4, two = WORDS.corners[1] * Math.min(1, taste(state, "e2")), // Mehr Ecken als auf der Stufe üblich werden es nie
       corners = bend < two ? 2 : bend < two + none ? 0 : 1, slanted = random(state) < .0015 ? 1 : 0; // Je schwerer, desto verwinkelter: Auf Mittel haben 9 von 10 Wörtern höchstens eine Ecke. Von 100 schrägen hat etwa eins eine. Wege mit Ecken passen öfter, darum sind die Chancen kleiner als der Anteil im Ergebnis
    const chance = CHANCE.map((p, i) => p * taste(state, headed(FORWARD[i])));
    let at = random(state) * chance.reduce((a, b) => a + b), first = chance.findIndex(p => (at -= p) < 0); if (first < 0) first = 0;
    const all = [FORWARD[first], ...FORWARD.filter((_, i) => i !== first)]; // Nie rückwärts
    const ways = corners || random(state) < .25 ? all : all.filter(d => d % 2 < 1); // Sonst weicht ein Wort ohne Ecke zu oft auf die Schräge aus
    const walk = (cell, dir, left) => { // left: so viele Ecken sind noch erlaubt
      if (cell < 0 || path.includes(cell) || (cells[cell] ? CODE[cells[cell]] !== code[path.length] : given[cell] && VALUES[LETTER[code[path.length]]] !== given[cell])) return false;
      path.push(cell);
      if (path.length === code.length) { if (path.filter(c => !cells[c]).length >= empty && path.filter(isOld).length >= OLD_LETTERS) return true; }
      else if (dir < 0) { for (const d of ways) if (walk(GO[cell][d], d, d % 2 ? slanted : corners)) return true; }
      else for (const t of left ? TURNS : [0]) if (ways.includes((dir + t) % 8) && walk(GO[cell][(dir + t) % 8], (dir + t) % 8, left - (t > 0))) return true;
      path.pop(); return false;
    };
    for (let i = 0; i < CELLS; i++) if (walk((start + i * 29) % CELLS, -1, 0)) return path;
    return null;
  }
  /* Fällt ein fertiges Wort nur aus neuen Steinen herunter, könnte man es endlos wiederholen, etwa in der obersten Reihe.
     Darum braucht jedes angelegte Wort mindestens zwei Buchstaben, die schon lagen. Beim Austeilen gilt das nicht. */
  const OLD_LETTERS = 2;
  /* Füllt leere Felder: erst geläufige Wörter anlegen, dann den Rest ziehen. Von mehreren Versuchen gewinnt der reichste. */
  /* Damit nicht ständig dieselben Wörter kommen: Die letzten RECENT gespielten legt das Feld nicht an, und zufällig entstandene machen ein Feld ärmer.
     Gespielt werden dürfen sie trotzdem, zu vollen Punkten. */
  const RECENT = 30, isRecent = (state, letters) => !!state.recent?.includes(encode(letters));
  const missing = state => [...new Set((state.goals || []).flatMap(g => g.type === "start" ? [...g.what].filter((_, i) => !g.done[i]) : g.type === "chain" && g.last && g.have < g.need ? [g.last] : []))]; // Offene Anfangsbuchstaben, auch der für die Wortkette
  const lacking = state => [...new Set((state.goals || []).filter(g => g.type === "letter" && g.have < g.need).map(g => g.what))]; // Buchstaben, von denen noch welche zu sammeln sind
  const gaps = state => [...new Set((state.goals || []).filter(g => g.type === "name").flatMap(g => [...g.what].filter((_, i) => !g.done[i])))]; // Buchstaben, die auf dem Pflanzenschild noch fehlen
  const sought = state => { const all = new Set([...missing(state), ...lacking(state), ...gaps(state)]); return all.size === 1 ? [...all][0] : null; }; // Sucht der Spieler nur noch einen einzigen Buchstaben, leuchtet er im Feld
  /* Was dafür im Feld liegen muss. Zu den Anfangsbuchstaben genügt zusammen ein Wort, zum Sammeln braucht jeder Buchstabe seines, für das Pflanzenschild erst die letzten beiden. list: Wörter, die passen.
     trial: Probespiel des Generators. Dort hilft beim Sammeln nichts nach, sonst würde er dafür mehr verlangen, und der Spieler hätte nichts davon. */
  function wishes(lex, state) {
    const start = missing(state).filter(l => lex.first[CODE[l]]), blank = state.trial ? [] : gaps(state), having = some => ({fits: (path, cells) => path.some(c => some.includes(cells[c])), list: dice => lex.holding(CODE[some[Math.floor(dice * some.length)]]), rare: cells => cells.filter(x => some.includes(x)).length < 2});
    const all = [...state.trial ? [] : lacking(state), ...blank.length < 3 ? blank : []].map(l => having([l])); if (blank.length > 2) all.push(having(blank));
    if (start.length) all.unshift({fits: (path, cells) => start.includes(cells[path[0]]), list: dice => lex.first[CODE[start[Math.floor(dice * start.length)]]], rare: () => true, start: true}); return all;
  }
  /* Steht zu einer offenen Aufgabe etwas auf dem Feld, soll auch ein Wort daran vorbeiführen. Liefert höchstens einen Wunsch, at: Diese Felder helfen. */
  const isCold = (state, c) => !!state.frost?.includes(c), TARGETS = {block: l => ICE.includes(l), weed: l => l === WEED, root: l => ROOTS.includes(l), gnome: l => GNOMES.includes(l), bud: l => BUDS.includes(l)};
  function aims(lex, state) {
    if (state.trial) return []; const at = new Set(); for (const g of state.goals || []) if (g.have < g.need) { if (g.type === "frost") state.frost?.forEach(c => at.add(c)); if (g.type === "dry") state.dry?.forEach(c => at.add(c)); if (g.type === "bee") at.add(state.bee); if (TARGETS[g.type]) state.cells.forEach((l, c) => { if (TARGETS[g.type](l)) beside(c).forEach(x => at.add(x)); }); }
    for (const c of at) if (!VALUES[state.cells[c]]) at.delete(c); return at.size ? [{at, fits: path => path.some(c => at.has(c)), list: () => lex.words, rare: () => false}] : [];
  }
  /* Rechnet vor, was ein Zug für die gesuchten Buchstaben bringt, damit für Erledigtes nichts mehr nachkommt. Liefert, womit man es zurücknimmt, denn gezählt wird erst am Ende des Zugs. */
  function foresee(state, got) { const old = (state.goals || []).map(g => [g, g.have, g.done && [...g.done], g.last]); tally(state, got); return () => { for (const [g, have, done, last] of old) { g.have = have; if (done) g.done = done; if (g.type === "chain") g.last = last; } }; }
  /* So viele Wörter braucht es für die offenen Aufgaben ungefähr noch. Ein Wort hilft oft mehreren. EACH: So viel schafft eins auf einmal, wo es mehr als 1 ist */
  const EACH = {score: 20, name: 2.5, letter: 1.5, weed: 1.4, frost: 1.4}, toil = state => { const all = state.goals.map(g => Math.ceil((g.need - g.have) / (EACH[g.type] || 1))), most = Math.max(...all); return most + .3 * (all.reduce((a, b) => a + b) - most); };
  /* Sorgt dafür, dass zu jedem Wunsch ein gut lesbares Wort im Feld liegt. Sonst sucht es die Stelle, an der sich dafür die wenigsten Buchstaben ändern. Liefert die geänderten Felder.
     fresh: Nur diese Felder dürfen sich ändern, sie fallen gerade erst herein.
     Ohne fresh drehen sich liegende Buchstaben sichtbar um. Das soll selten sein: Nicht jedes Wort muss der Aufgabe helfen. Erst nach LULL Wörtern ohne etwas Passendes geschieht es, und früher nur, wenn die Tropfen für eine Pause nicht reichen oder gar kein Wort daliegt.
     state.met: nach so vielen Wörtern lag zuletzt etwas Passendes da */
  const LULL = 3;
  function offer(words, state, fresh) {
    const {cells} = state, lex = words.deal[LEVEL], easy = readable(words.tips, cells).filter(p => p.length >= MIN_LENGTH); if (!fresh && !state.trial && state.bee >= 0 && !easy.some(p => p.includes(state.bee))) { state.bee = -1; perch(words, state); } // Kommt man an ihren Buchstaben nicht mehr heran, fliegt die Biene von selbst weiter
    const open = over(state) || state.still ? [] : [...wishes(lex, state), ...aims(lex, state)], changed = []; if (!open.length) return changed;
    const keep = new Set(), unmet = open.filter(w => { const path = easy.find(p => w.fits(p, cells)); path?.forEach(c => keep.add(c)); return !path; }); // keep: Wörter für die anderen Wünsche bleiben liegen, sonst nähme einer dem anderen das Wort weg
    if (!fresh) { // Liegt zu irgendeiner Aufgabe etwas da, bleibt alles, wie es ist
      if (unmet.length < open.length) { state.met = state.count; return changed; }
      const lull = state.count - (state.met ?? -LULL); if (easy.length && lull < LULL && lull <= state.fuel + 2 * state.hay.length - toil(state)) return changed; // Tau im Feld bringt auch wieder Tropfen
    }
    for (const w of unmet) {
      const start = Math.floor(random(state) * CELLS); let best = null, least = 99;
      for (let n = 0; n < 120 && least > 1; n++) { const all = w.list(random(state)), code = all[Math.floor(random(state) * all.length)]; if (!code || code.length > 5 && least < 99) continue; // Kurze Wörter ändern weniger
        for (let i = 0; i < CELLS; i++) for (const d of [0, 2]) { const swap = [], path = []; let c = (start + i) % CELLS, k = 0;
          for (; k < code.length && c >= 0 && VALUES[cells[c]] && swap.length < least; k++, c = GO[c][d]) { path.push(c); if (CODE[cells[c]] !== code[k]) { if (c === state.star || keep.has(c) || isCold(state, c) || fresh && !fresh.has(c)) break; swap.push([c, LETTER[code[k]]]); } }
          if (k === code.length && swap.length < least && (!w.at || w.fits(path))) { best = {swap, path}; least = swap.length; } }
      }
      if (best) { for (const [c, l] of best.swap) { cells[c] = l; changed.push(c); } best.path.forEach(c => keep.add(c)); }
    }
    if (!fresh && changed.length) state.met = state.count; return changed;
  }
  function fill(words, state, given = {}) {
    const lex = {...words.deal[LEVEL], tips: words.tips};
    const known = [...new Set(state.recent)].sort((a, b) => a < b ? -1 : 1), base = state.cells, holes = base.filter(l => !l).length, dealing = !base.some(l => VALUES[l]), isOld = c => dealing || base[c]; if (!holes) return; let best = null, most = -Infinity;
    const want = wishes(lex, state), scarce = want.filter(w => w.rare(base)); // Diese Buchstaben braucht der Spieler noch, scarce: und davon liegen kaum welche da
    const fields = state.light ? 1 : Math.round(WORDS.fields * (state.wild ? 1.5 : 1)), SURE = 200, enough = WORDS.enough * (state.wild ? 4 : 1) + SURE * want.length; /* SURE: Ein Feld mit Wörtern für mehr Wünsche gewinnt immer */ // light: nur für die Probespiele des Generators, dort muss es schnell gehen
    const stretch = path => !state.wild ? 1 : path.length > 6 ? 4 : path.length > 5 ? 3 : path.length > 4 ? 1.5 : .5; // Im freien Spiel sind lange Wörter mehr wert, darum liegen öfter welche bereit
    const rate = cells => { const met = new Set(); return readable(lex.tips, cells).reduce((n, path) => // Wörter der eigenen Stufe und nach dem Geschmack des Spielers zählen mehr. Zufällig entstandene Geschenke möglichst verwerfen
      n + (!dealing && path.length > 3 && path.filter(isOld).length < OLD_LETTERS ? -60 : worth(path) * stretch(path) * likes(state, path) * (lex.own.has(encode(path.map(c => cells[c]))) ? 1 : .6) * (path.some(c => HARD.has(cells[c])) ? 1.6 : 1) * (path.length >= MIN_LENGTH && want.filter(w => w.fits(path, cells) && met.add(w)).some(w => w.start) ? 2.2 : 1)), 0) + SURE * met.size - 15 * readable(known, cells).filter(path => path.some(c => !base[c])).length; };
    for (let n = 0; n < fields && most < enough; n++) {
      if (n && n * 2 === fields && !readable(lex.tips, best).some(p => p.length >= MIN_LENGTH)) given = {}; // Lieber ändert sich ausnahmsweise ein Wert, als dass kein Wort da ist
      const cells = [...base]; let left = holes;
      for (let tries = 0; left && tries < WORDS.tries + holes; tries++) {
        // Zuerst ganz lange Wörter, die brauchen den meisten Platz. Danach Wörter für schwere Buchstaben, die schon liegen, sonst meist anspruchsvolle.
        const stuck = cells.filter(l => HARD.has(l)), dice = random(state);
        const some = scarce.length && random(state) < (want.length > 1 ? .3 : .5) ? scarce[Math.floor(random(state) * scarce.length)].list(random(state)) : tries < WORDS.long[dealing ? 0 : 1] * (state.wild ? 2 : 1) && lex.long.length ? lex.long : stuck.length && dice < .35 ? lex.using[stuck[Math.floor(random(state) * stuck.length)]] : dice < WORDS.tricky ? lex.tricky : lex.words, list = some.length ? some : lex.words;
        const pick = () => list[Math.floor(random(state) * list.length)]; let code = pick(); if (state.wild) for (let i = 0; i < 2; i++) { const other = pick(); if (other.length > code.length) code = other; } if (random(state) * 1.5 > taste(state, sized(code.length))) code = pick(); // Längen, die der Spieler gern findet, kommen öfter
        const path = !state.recent?.includes(code) && fit(state, cells, code, dealing ? 2 : 1, isOld, given);
        if (path) path.forEach((c, i) => { if (!cells[c]) { cells[c] = LETTER[code[i]]; left--; } });
      }
      state.cells = cells;
      for (let i = 0; i < CELLS; i++) if (!cells[i]) cells[i] = draw(state, given[i]);
      const value = rate(cells);
      if (value > most) { most = value; best = cells; }
    }
    // Feinschliff: einzelne neue Buchstaben tauschen, solange das Feld dadurch reicher wird
    const fresh = base.map((l, i) => l ? -1 : i).filter(i => i >= 0);
    for (let n = 0; n < 90 && most < enough && !state.light; n++) {
      const cells = [...best], i = fresh[Math.floor(random(state) * fresh.length)];
      cells[i] = null; state.cells = cells; cells[i] = draw(state, given[i]);
      const value = cells[i] === best[i] ? most : rate(cells);
      if (value > most) { most = value; best = cells; }
    }
    state.cells = best;
  }
  /* Der nächste Stein jeder Spalte schaut schon über dem Feld hervor, state.next enthält seinen Buchstaben. Zu sehen sind nur Farbe und Wert, und nur die stehen fest:
     Beim Nachfüllen darf es ein anderer Buchstabe mit demselben Wert werden, damit sich weiter Wörter anlegen lassen. */
  function ahead(state) { state.next = (state.next || Array(SIZE).fill(null)).map(l => l || draw(state)); }
  /* plan: ein Level aus makeStage. Es gibt Form, Hindernisse, Aufgaben und Tropfen vor, die Buchstaben kommen aus seed. */
  function create(lex, seed, {goal = 500, extras = true, solo = false, wild = false, trial = false, plan} = {}) {
    const start = plan ? plan.cells.map(l => l === FROST ? null : l) : Array(CELLS).fill(null), cold = plan ? plan.cells.flatMap((l, c) => l === FROST ? [c] : []) : [], state = {level: LEVEL, goal, extras, ...(solo && {solo}), ...(plan?.prize && {prize: plan.prize}), ...(wild && {wild}), ...(trial && {trial}), ...(plan?.still && {still: true}), seed: seed | 0, cells: [], score: 0, count: 0, last: [], longest: null, best: null}; let n = 0;
    if (plan) Object.assign(state, {stage: plan.stage, fuel: plan.fuel, tank: plan.fuel, goals: plan.goals.map(g => ({...g, have: 0, ...(LISTED.has(g.type) && {done: Array(g.need).fill(false)}), ...(g.type === "chain" && {last: null})})), ...(cold.length && {frost: cold}), ...(plan.dry?.length && {dry: [...plan.dry]})});
    if (state.still) { Object.assign(state, {cells: [...start], star: null, hay: []}); return state; } // Im Rätsel liegt alles schon fest
    const fine = () => plan ? ++n > 30 || readable(lex.tips, state.cells).filter(p => p.length >= MIN_LENGTH).length > 3 : state.cells.some(l => HARD.has(l)); // Der besondere Stein braucht einen schweren Buchstaben
    do { state.cells = [...start]; fill(lex, state); } while (!fine());
    for (let i = 0; i < (plan?.gifts || 0); i++) { const free = state.cells.map((_, c) => c).filter(c => VALUES[state.cells[c]] && !isCold(state, c)); state.cells[free[Math.floor(random(state) * free.length)]] = [ROCKET, BOMB][Math.floor(random(state) * 2)]; }
    state.star = null; offer(lex, state); state.hay = []; grow(lex, state, []); state.star = -1; if (plan?.goals.some(g => g.type === "bee")) state.bee = -1; shine(lex, state);
    return state;
  }
  const extraFor = (state, length) => !state.extras || length < ROCKET_AT ? null : length < BOMB_AT ? ROCKET : length < STORM_AT ? BOMB : STORM;
  /* Entfernt Felder, dann fällt alles wie Sand, Schritt für Schritt um ein Feld: gerade nach unten, und wo das besetzt ist, schräg in ein leeres Feld daneben.
     Kommt über einem leeren Feld noch etwas gerade herunter, hat das Vorrang. Neue Steine kommen nur vom oberen Rand, also am obersten Feld jeder Spalte. Lücken in der Form überspringt der Fall. Was nichts erreicht, bleibt EMPTY. Im Rätsel kommt nichts nach.
     moves: {from, to}, from < 0 heißt: neu vom Rand. In Spalten, zwischen denen etwas schräg gefallen ist, steht in way das Feld nach jedem Schritt. */
  const beyond = (cells, c, step) => { do c += step; while (cells[c] === HOLE); return c >= 0 && c < CELLS ? c : -1; }; // Das nächste Feld derselben Spalte
  function collapse(lex, state, gone) {
    const old = state.cells, given = {}, came = Array(SIZE).fill(0), slid = new Set(), stays = c => isFixed(old[c]) || isCold(state, c);
    const grid = old.map((l, c) => l === HOLE || l === EMPTY || gone.has(c) ? null : {from: c, way: [c], stays: stays(c)}); let tick = 0;
    const fed = c => { while ((c = beyond(old, c, -SIZE)) >= 0) if (grid[c]) return !grid[c].stays; return !state.still; }, full = c => c < 0 || !!grid[c];
    const slope = to => (tick % 2 ? [5, 7] : [7, 5]).map(d => GO[to][d]).find(c => c >= 0 && grid[c] && !grid[c].stays && full(beyond(old, c, SIZE))) ?? -1; // Abwechselnd zuerst von links und von rechts
    for (let moved = true; moved;) {
      moved = false; tick++;
      for (let to = CELLS - 1; to >= 0; to--) { // Von unten nach oben, so rückt eine ganze Säule auf einmal nach
        if (grid[to] || old[to] === HOLE) continue; const up = beyond(old, to, -SIZE), col = to % SIZE; let stone;
        if (up < 0 && !state.still) { stone = {from: col - ++came[col] * SIZE, way: Array(tick).fill(to - SIZE)}; if (came[col] < 2) stone.first = true; }
        else { const from = fed(to) ? up : slope(to); if (from < 0 || !grid[from]) continue; stone = grid[from]; grid[from] = null; if (from % SIZE !== col) slid.add(stone); }
        while (stone.way.length < tick) stone.way.push(stone.way.at(-1)); stone.way.push(to); grid[to] = stone; moved = true;
      }
    }
    const cols = new Set([...slid].flatMap(s => s.way.map(c => (c + SIZE) % SIZE)));
    const moves = grid.flatMap((s, to) => {
      if (!s) return []; if (s.first) { given[to] = VALUES[state.next[to % SIZE]]; state.next[to % SIZE] = null; }
      if (s.from === to || !cols.has(to % SIZE)) return [{from: s.from, to}]; while (s.way.length < tick) s.way.push(to); return [{from: s.from, to, way: s.way}];
    });
    state.cells = old.map((l, c) => l === HOLE ? HOLE : !grid[c] ? EMPTY : grid[c].from < 0 ? null : old[grid[c].from]); fill(lex, state, given); return moves;
  }
  /* Nichts hängt in der Luft: Über und schräg über einem leeren Feld liegt nichts, was fallen könnte. */
  const settled = state => state.cells.every((l, c) => l !== EMPTY || [beyond(state.cells, c, -SIZE), GO[c][5], GO[c][7]].every(x => x < 0 || [HOLE, EMPTY].includes(state.cells[x]) || isFixed(state.cells[x]) || isCold(state, x)));
  /* ---- Level ----
     goals: Aufgaben {type, what, need, have}. Bei start, ladder und name merkt sich done, welche Buchstaben oder Längen schon erledigt sind, bei chain last, womit das nächste Wort beginnen muss.
     Jedes Wort und jedes angetippte Extra kostet einen Tropfen, state.fuel zählt sie. Ein Buchstabe mit Tau bringt DEW dazu. Wie viele Züge man hat, steht also nicht fest. */
  const RAINBOW_AT = 7, LISTED = new Set(["start", "ladder", "name"]), beside = c => [0, 2, 4, 6].map(d => GO[c][d]).filter(x => x >= 0);
  const highest = (cells, c) => { for (let x = c - SIZE; x >= 0; x -= SIZE) if (cells[x] !== HOLE) return false; return true; }, ground = (cells, c) => { for (let x = c + SIZE; x < CELLS; x += SIZE) if (cells[x] !== HOLE) return false; return true; }; // Unter diesem Feld kommt keines mehr
  const slot = (g, letters) => g.type === "start" ? [...g.what].findIndex((l, i) => !g.done[i] && l === letters[0]) : g.what.findIndex((n, i) => !g.done[i] && (letters.length === n || letters.length > n && n === Math.max(...g.what))); // Die größte Länge der Treppe erfüllt auch ein längeres Wort
  /* Pflanzenschild: Jeder Buchstabe füllt höchstens eine offene Stelle. Liefert, welche Stellen des Namens das sind. */
  function letterIn(g, letters) { const done = [...g.done], found = []; for (const l of letters) { const i = [...g.what].findIndex((x, i) => x === l && !done[i]); if (i >= 0) { done[i] = true; found.push(i); } } return found; }
  /* Wortkette: Das nächste Wort beginnt mit dem letzten Buchstaben. Fängt damit kaum eines an (T.letters.idle), zählt der davor. */
  const linkOf = letters => [...letters].reverse().find(l => !T.letters.idle.includes(l)) || letters[0], linked = (g, letters) => !g.last || letters[0] === g.last;
  /* Trägt ein, was ein Wort oder ein Extra für die Aufgaben gebracht hat. got: letters = weggeräumte Buchstaben, word = Wort, sonst Anzahlen */
  function tally(state, got) {
    for (const g of state.goals || []) {
      if (g.type === "name") { for (const i of letterIn(g, got.letters)) { g.done[i] = true; g.have++; } continue; }
      if (g.type === "chain") { if (got.word && g.have < g.need && linked(g, got.word)) { g.have++; g.last = linkOf(got.word); } continue; }
      if (LISTED.has(g.type)) { const i = got.word ? slot(g, got.word) : -1; if (i >= 0) { g.done[i] = true; g.have++; } continue; }
      const n = g.type === "letter" ? got.letters.filter(l => l === g.what).length : g.type === "long" ? +(got.word?.length >= g.what) : got[g.type] || 0; g.have = Math.min(g.need, g.have + n);
    }
  }
  /* Trifft, was fest steht: Eis, Unkraut und Wurzeln verlieren eine Schicht, der Wichtel ein Leben, eingefrorene Buchstaben tauen auf, Knospen öffnen sich. Was weg ist, kommt zu gone. Mit der letzten Wurzel gehen alle Ranken (swept).
     Wo eine Knospe aufgeht, liegt danach ein Extra. Im Rätsel ist es immer die Bombe, damit die Lösung feststeht. */
  function strike(state, hits, gone) {
    const n = {block: 0, weed: 0, root: 0, gnome: 0, frost: 0, bud: 0, hits: [...hits], swept: [], picked: []};
    for (const c of hits) {
      if (isCold(state, c)) { n.frost++; state.frost = state.frost.filter(x => x !== c); continue; } const l = state.cells[c], list = layersOf(l), left = list ? list.indexOf(l) : 0;
      if (list === BUDS && !left) { state.cells[c] = state.still ? state.prize || BOMB : lot(state, LUCK); n.bud++; continue; }
      if (left) state.cells[c] = list[left - 1]; else gone.add(c); if (list === BUDS) continue; if (l === WEED) n.weed++; else if (list === GNOMES) n.gnome++; else if (!left) n[list === ICE ? "block" : "root"]++; // Beim Wichtel zählt jeder Treffer
    }
    if (n.root && !state.cells.some((l, c) => ROOTS.includes(l) && !gone.has(c))) state.cells.forEach((l, c) => { if (l === VINE) { gone.add(c); n.swept.push(c); } });
    state.cells.forEach((l, c) => { if (l === BLOOM) { gone.add(c); n.picked.push(c); } }); return n;
  }
  /* Trockene Felder, deren Buchstabe gebraucht wurde, sind gegossen. Liefert ihre Anzahl. */
  function water(state, used) { if (!state.dry) return 0; const n = state.dry.length; state.dry = state.dry.filter(c => !used.has(c)); return n - state.dry.length; }
  /* Jede Raupe frisst, was nach dem Wort unter ihr liegt: einen Buchstaben oder Unkraut. Auf allem anderen wartet sie. Kommt zu gone, liefert die Felder. */
  function munch(state, gone) {
    const eaten = []; if (!state.cells.includes(WORM)) return eaten;
    for (let c = CELLS - 1; c >= 0; c--) { if (state.cells[c] !== WORM) continue; let x = c + SIZE; while (x < CELLS && (state.cells[x] === HOLE || state.cells[x] === EMPTY || gone.has(x))) x += SIZE; if (x < CELLS && (VALUES[state.cells[x]] || state.cells[x] === WEED) && !isCold(state, x)) { gone.add(x); eaten.push(x); } }
    return eaten;
  }
  /* Der Wichtel springt nach jedem Wort und nach jedem Treffer, möglichst neben ein gut lesbares Wort. Er tauscht mit einem Buchstaben, und der friert ein. */
  const FREEZE = 8; // Liegen schon so viele im Eis, kommt keiner mehr dazu, außer er hinge sonst über einem leeren Feld in der Luft
  function leap(lex, state, hit, word) {
    const leaps = [], here = state.cells.flatMap((l, c) => GNOMES.includes(l) ? [c] : []); if (!here.length || won(state)) return leaps;
    for (const c of here) {
      if (!word && !hit.includes(c)) continue; const ways = readable(lex.tips, state.cells).filter(p => p.length >= MIN_LENGTH);
      const free = state.cells.flatMap((l, x) => VALUES[l] && !state.hay.includes(x) && x !== state.star && x !== state.bee && !isCold(state, x) && Math.abs(x % SIZE - c % SIZE) + Math.abs((x / SIZE | 0) - (c / SIZE | 0)) > 2 && !highest(state.cells, x) ? [x] : []); if (!free.length) continue;
      const good = free.filter(x => beside(x).some(y => ways.some(p => p.includes(y) && !p.includes(x)))), from = good.length ? good : free, to = from[Math.floor(random(state) * from.length)]; [state.cells[c], state.cells[to]] = [state.cells[to], state.cells[c]]; if ((state.frost?.length || 0) < FREEZE || !settled(state)) state.frost = [...state.frost || [], c]; leaps.push({from: c, to});
    }
    return leaps;
  }
  /* Samen am Boden blühen auf, und aus einer Raupe wird dort ein Schmetterling. Wurde kein Unkraut getroffen, breitet es sich um ein Feld aus. */
  function bloom(state) { let n = 0; state.cells.forEach((l, c) => { if (l === SEED && ground(state.cells, c)) { state.cells[c] = BLOOM; n++; } if (l === WORM && ground(state.cells, c)) state.cells[c] = state.still ? state.prize || BOMB : random(state) < .6 ? ROCKET : BOMB; }); return n; } // prize: Im Rätsel steht vorher fest, welches Extra Raupe und Knospe hinterlassen. Es sieht zufällig aus, passt aber immer zur Lösung
  function spread(state) {
    const next = [...new Set(state.cells.flatMap((l, c) => l === WEED ? beside(c) : []))].filter(c => VALUES[state.cells[c]] && !state.hay.includes(c) && c !== state.star && c !== state.bee && !isCold(state, c) && !highest(state.cells, c)); if (!next.length) return -1; // Am oberen Rand nie, sonst käme irgendwann nichts mehr herein
    const c = next[Math.floor(random(state) * next.length)]; state.cells[c] = WEED; for (const g of state.goals) if (g.type === "weed") g.need++; return c;
  }
  /* Schätzt, wie viel ein Wort den Aufgaben hilft: für die Tipps und für die Probespiele */
  function promise(state, path) {
    const letters = path.map(c => state.cells[c]), hits = new Set(path.flatMap(beside).filter(c => isFixed(state.cells[c])));
    return state.goals.reduce((n, g) => {
      if (g.have >= g.need) return n; const t = g.type;
      const got = t === "name" ? letterIn(g, letters).length : t === "chain" ? +linked(g, letters) : t === "bee" ? +path.includes(state.bee) : LISTED.has(t) ? +(slot(g, letters) >= 0) : t === "letter" ? letters.filter(l => l === g.what).length : t === "long" ? +(letters.length >= g.what) : t === "score" ? points(letters).total : t === "boom" ? .4 * (letters.length >= ROCKET_AT) + .4 * (letters.length >= BOMB_AT)
        : t === "seed" ? path.filter(c => { for (let x = c - SIZE; x >= 0 && !isFixed(state.cells[x]) && !isCold(state, x); x -= SIZE) if (state.cells[x] === SEED) return true; return false; }).length / SIZE
        : t === "frost" ? path.filter(c => isCold(state, c)).length : t === "dry" ? path.filter(c => state.dry?.includes(c)).length : [...hits].filter(c => TARGETS[t](state.cells[c])).length * .7;
      return n + Math.min(got, g.need - g.have) / g.need;
    }, 0) + .1 * fodder(state, path) + .06 * (letters.length >= RAINBOW_AT) + .02 * (letters.length >= ROCKET_AT) + .03 * path.filter(c => isCold(state, c)).length;
  }
  /* Merkt sich das längste und das punktbeste Wort des Spiels. Bei Gleichstand entscheidet jeweils der andere Wert. */
  function record(state, entry) {
    const beats = (a, b, x, y) => !b || a[x] > b[x] || a[x] === b[x] && a[y] > b[y], e = {...entry, length: entry.word.length};
    if (beats(e, state.longest, "length", "points")) state.longest = e;
    if (beats(e, state.best, "points", "length")) state.best = e;
  }
  /* Ergänzt Spielstände aus älteren Versionen */
  function upgrade(state) {
    state.level ??= "mittel"; state.goal ??= 500; state.extras ??= true;
    if (state.longest === undefined || state.best === undefined) {
      state.longest = state.best = null; state.last.forEach((entry, i) => { entry.n = state.count - i; });
      [...state.last].reverse().forEach(entry => record(state, entry));
    }
    return state;
  }
  /* Spielt einen Weg aus Feldnummern. Ab ROCKET_AT Buchstaben bleibt am letzten Feld ein Extra liegen. */
  /* Heu: Zu Beginn liegen ein oder zwei Buchstaben mit Heu auf dem Feld. Verbrauchtes wächst nach HAY_EVERY neuen Steinen nach, möglichst dort, wo gerade ein gut lesbares Wort liegt.
     state.hay enthält ihre Felder. Das Heu fällt mit seinem Buchstaben mit.
     In Leveln ist es Tau: Er bringt DEW Tropfen und kommt erst nach DEW_EVERY Steinen neu, sonst ginge der Vorrat nie aus. */
  const HAY = 10, HAY_HIT = 5, HAY_EVERY = 12, DEW = 3, DEW_EVERY = 52, fallen = moves => moves.filter(m => m.from < 0).length;
  function grow(lex, state, moves, eaten = false) {
    if (state.solo && !state.goals) return; // Allein gibt es kein Futter. In Leveln ist es der Tau
    const at = new Map(moves.map(m => [m.from, m.to]));
    state.hay = state.hay.filter(c => at.has(c)).map(c => at.get(c)); // Verbrauchtes Heu ist weg
    // hayNew zählt die neuen Steine, seit zuletzt Heu verbraucht wurde oder nachgewachsen ist
    state.hayNew = eaten || state.hay.length > 1 ? 0 : (state.hayNew ?? 0) + fallen(moves);
    const due = state.hayNew >= (state.goals ? DEW_EVERY : HAY_EVERY), goal = !moves.length ? random(state) < .5 ? 1 : 2 : state.hay.length + due; if (due) state.hayNew = 0;
    const free = c => VALUES[state.cells[c]] && !state.hay.includes(c) && !isCold(state, c), useful = state.hay.length < goal ? [...new Set(readable(lex.tips, state.cells).filter(p => p.length >= MIN_LENGTH).flat())].filter(free).sort((a, b) => a - b) : [];
    while (state.hay.length < goal) {
      const from = useful.length ? useful : state.cells.map((_, c) => c).filter(free); if (!from.length) break;
      const c = from[Math.floor(random(state) * from.length)]; state.hay.push(c); if (useful.length) useful.splice(useful.indexOf(c), 1);
    }
  }
  /* Besonderer Stein: ein schwerer Buchstabe. state.star ist sein Feld, null nach dem Verbrauchen, bis STAR_EVERY neue Steine gefallen sind, und -1, solange dann noch kein schwerer Buchstabe da ist.
     Er nutzt den gemeinsamen Zufall nur lesend, damit alle Felder gleich bleiben. */
  const STAR = starFor(SIZE), STAR_EVERY = 2 * HAY_EVERY;
  function shine(lex, state) { glow(lex, state); perch(lex, state); if (!state.still) ahead(state); }
  /* Die Biene sucht sich einen neuen Platz, sobald sie keinen mehr hat (-1): am liebsten auf einem Buchstaben, durch den gerade ein gut lesbares Wort geht. Ist ihre Aufgabe geschafft, bleibt sie weg. */
  function perch(lex, state) {
    if (state.bee === undefined) return; if (!state.goals?.some(g => g.type === "bee" && g.have < g.need)) { state.bee = -1; return; }
    if (state.bee >= 0 && VALUES[state.cells[state.bee]]) return;
    const free = c => VALUES[state.cells[c]] && !state.hay.includes(c) && c !== state.star && !isCold(state, c), good = [...new Set(readable(lex.tips, state.cells).filter(p => p.length >= MIN_LENGTH).flat())].filter(free).sort((a, b) => a - b), from = good.length ? good : state.cells.map((_, c) => c).filter(free);
    state.bee = from.length ? from[Math.floor(random(state) * from.length)] : -1;
  }
  function glow(lex, state) {
    if (state.still || state.goals && !state.goals.some(g => g.type === "score")) { state.star = null; return; } // Ohne Punkteziel bringt er nichts
    if (state.star === null || state.star >= 0 && HARD.has(state.cells[state.star])) return;
    const hard = state.cells.map((_, c) => c).filter(c => HARD.has(state.cells[c]) && !isCold(state, c)), good = new Set(readable(lex.tips, state.cells).filter(p => p.length >= MIN_LENGTH).flat());
    const best = [c => good.has(c) && !state.hay.includes(c), c => good.has(c), c => true].map(f => hard.filter(f)).find(l => l.length); // Am liebsten dort, wo gerade ein gut lesbares Wort liegt
    state.star = best ? best[(state.seed >>> 0) % best.length] : -1;
  }
  function follow(lex, state, moves, used) {
    if (used) { state.star = null; state.starNew = 0; }
    else if (state.star === null) { state.starNew = (state.starNew ?? 0) + fallen(moves); if (state.starNew >= STAR_EVERY) state.star = -1; }
    else if (state.star >= 0) state.star = moves.find(m => m.from === state.star).to;
    if (state.bee >= 0) state.bee = moves.find(m => m.from === state.bee)?.to ?? -1; shine(lex, state); // Ist ihr Buchstabe weg, fliegt die Biene weiter
  }
  /* So viel zählt der besondere Stein mehr als sein Buchstabe, falls er unter den Feldern ist */
  const bonus = (state, cells) => state.star !== null && cells.includes(state.star) ? STAR - VALUES[state.cells[state.star]] : 0;
  const fodder = (state, cells) => cells.filter(c => state.hay.includes(c)).length;
  const won = state => state.goals ? state.goals.every(g => g.have >= g.need) : state.goal > 0 && state.score >= state.goal;
  /* Ein Rätsel ist zu Ende, wenn kein Tropfen mehr übrig ist oder kein Wort mehr zu finden ist und kein Extra mehr liegt. state.stuck merkt es sich nach jedem Zug.
     blocked: Hier hilft auch Mischen nicht mehr, weil kaum noch Buchstaben da sind. */
  const stop = (lex, state) => { if (state.still) state.stuck = !won(state) && (state.fuel <= 0 || !state.cells.some(isExtra) && !findWord(lex.all, state.cells)); };
  const blocked = state => !!state.goals && (state.still ? !!state.stuck : !state.cells.some(isExtra) && state.cells.filter(l => VALUES[l]).length < MIN_LENGTH), over = state => won(state) || !!state.goals && state.fuel <= 0 || blocked(state); // Was dann noch an Extras liegt, zündet in finale() von selbst
  /* Der Punktestand zählt Bruchteile mit, sichtbar ist er immer abgerundet. Liefert, um wie viel der sichtbare Stand steigt. */
  const after = (state, points) => Math.round((state.score + points) * 100) / 100, gain = (state, points) => Math.floor(after(state, points)) - Math.floor(state.score);
  const tallied = (state, points) => state.goal === 0 ? Math.round(after(state, points) % 1 * 100) / 100 : after(state, points); // Endlos: keine Summe, nur der Bruchteil bleibt
  function play(lex, state, path, help, ms = 0) { // ms: so lange hat der Spieler gesucht
    if (won(state) || state.goals && state.fuel <= 0) return {ok: false, letters: []};
    if (!Array.isArray(path) || new Set(path).size !== path.length || path.some((c, i) => !NEAR[c] || i && !near(path[i - 1], c))) return {ok: false, letters: []};
    const letters = path.map(c => state.cells[c]);
    if (!isWord(lex.all, letters)) return {ok: false, letters};
    const p = points(letters, bonus(state, path)); p.dew = state.goals ? DEW * fodder(state, path) : 0; p.hay = p.dew ? 0 : fodder(state, path) * HAY; p.total += p.hay; p.help = help?.(p.total) || 0; p.total += p.help;
    if (!state.still) observe(lex, state, path, ms);
    const extra = extraFor(state, path.length), last = path[path.length - 1], gone = new Set(path);
    const buzz = state.bee >= 0 && path.includes(state.bee); if (buzz) state.bee = -1; if (extra) { state.cells[last] = extra; gone.delete(last); }
    state.hay = state.hay.filter(c => !path.includes(c)); const thawed = path.filter(c => isCold(state, c)), hit = state.goals && strike(state, new Set([...thawed, ...path.flatMap(beside).filter(c => isFixed(state.cells[c]) && state.cells[c] !== VINE)]), gone); if (extra) thawed.splice(0, thawed.length, ...thawed.filter(c => c !== last)); thawed.forEach(c => gone.delete(c));
    const eaten = state.goals ? munch(state, gone) : [], food = eaten.map(c => state.cells[c]).filter(l => VALUES[l]), dry = water(state, new Set([...path, ...eaten])); p.dew += state.goals ? DEW * fodder(state, eaten) : 0;
    const lit = state.wild && state.extras ? [...state.fuse || [], ...path.flatMap(beside).filter(c => isExtra(state.cells[c]) && !path.includes(c))] : null;
    state.recent = [encode(letters), ...(state.recent || [])].slice(0, RECENT);
    const back = foresee(state, {letters: [...letters, ...food], word: letters, bee: +buzz}), moves = collapse(lex, state, gone); offer(lex, state, new Set(moves.filter(m => m.from < 0).map(m => m.to))); back(); grow(lex, state, moves, p.hay + p.dew > 0); follow(lex, state, moves, p.star > 0 || eaten.includes(state.star)); if (lit) { state.link = 0; kindle(state, moves, lit, .2 + .16 * (path.length - 2)); }
    p.total = gain(state, p.exact = p.total); state.score = tallied(state, p.exact); state.count++; 
    const entry = {n: state.count, word: letters.join(""), points: p.total}; record(state, entry);
    state.last = [entry, ...state.last].slice(0, 12); // 10 zum Anzeigen und Platz für die beiden Rekorde
    if (state.goals) { const wild = !hit.weed && eaten.length === food.length && state.cells.includes(WEED) ? spread(state) : -1; state.fuel += p.dew - 1; hit.weed += eaten.length - food.length; tally(state, {letters: [...letters, ...food], word: letters, score: p.total, seed: bloom(state), dry, bee: +buzz, ...hit}); perch(lex, state); const leaps = leap(lex, state, hit.hits, true); stop(lex, state); return {ok: true, letters, points: p, extra, moves, wild, thawed, eaten, leaps, hits: hit.hits, swept: hit.swept, picked: hit.picked}; }
    return {ok: true, letters, points: p, extra, moves};
  }
  /* Zündet ein Extra. Die Bombe trifft alle Nachbarn, die Rakete alles in ihrer Reihe und Spalte,
     das Gewitter alles in den acht Richtungen bis zum Rand. Getroffene Extras zünden mit.
     blast ist ein Baum: {kind, cell, cells, next}, next enthält die Extras, die dieses ausgelöst hat. */
  function reach(state, ...roots) {
    const node = c => ({kind: state.cells[c], cell: c, cells: [], next: [], hits: []}), blasts = roots.map(node), queue = [...blasts], gone = new Set(roots), hits = new Set();
    let worth = 0, step = 0;
    for (const b of queue) {
      const share = .5 * ++step * (b.kind === MINI ? .5 : 1); // Das erste Extra zählt halb, jedes weitere der Kette einen halben Buchstabenwert mehr. Die kleine Bombe bringt davon die Hälfte
      const line = [];
      for (let d = 0; d < 8; d++) {
        if (b.kind === ROCKET && d % 2) continue; // nur gerade, nicht schräg
        for (let c = GO[b.cell][d]; c >= 0; c = b.kind === BOMB || b.kind === MINI ? -1 : GO[c][d]) line.push(c);
      }
      for (const c of line) {
        if (gone.has(c) || hits.has(c)) continue;
        if (state.cells[c] === VINE) continue; if (isFixed(state.cells[c]) || isCold(state, c)) { hits.add(c); b.hits.push(c); continue; }
        if (!VALUES[state.cells[c]] && !isExtra(state.cells[c])) continue; // Loch, Samen, Raupe oder Blume
        gone.add(c);
        if (isExtra(state.cells[c])) { const n = node(c); b.next.push(n); queue.push(n); } else { b.cells.push(c); worth += share * (VALUES[state.cells[c]] + bonus(state, [c]) + (state.goals ? 0 : fodder(state, [c]) * HAY)); }
      }
    }
    return {blasts, queue, gone, hits, worth};
  }
  /* Zündet ein angetipptes Extra. In Leveln kostet das einen Tropfen, erst zum Schluss in finale() ist es umsonst. */
  function trigger(lex, state, cell) {
    if (over(state) || !isExtra(state.cells[cell])) return {ok: false};
    if (state.goals) state.fuel--; return light(lex, state, [cell]);
  }
  /* Freies Spiel (state.wild): Hier soll es krachen. Räumt ein Wort Buchstaben direkt neben einem Extra ab, springt der Funke über. Und unter den neuen Buchstaben fallen brennende Extras mit, die beim Landen zünden, was wieder neue bringt.
     state.fuse enthält die Felder aller Extras, die gleich von selbst zünden, state.link das wievielte Glied der Kette zuletzt gezündet hat. Je länger die Kette, desto seltener kommt noch etwas nach. */
  const SPARKS = [[MINI, 30], [BOMB, 34], [ROCKET, 28], [STORM, 8]];
  function kindle(state, moves, lit, chance) {
    const to = new Map(moves.map(m => [m.from, m.to])), open = mingle(state, moves.filter(m => m.from < 0).map(m => m.to).filter(c => VALUES[state.cells[c]] && !state.hay.includes(c) && c !== state.star)); state.fuse = [...new Set(lit)].filter(c => to.has(c)).map(c => to.get(c));
    for (; open.length && random(state) < chance; chance -= .55) { const c = open.pop(); state.cells[c] = lot(state, SPARKS); state.fuse.push(c); }
  }
  const lot = (state, list) => { let at = random(state) * list.reduce((n, [, w]) => n + w, 0); return list.find(([, w]) => (at -= w) < 0)?.[0] ?? list[0][0]; };
  /* Level geschafft: Jeder übrige Tropfen wird zu einem zufälligen Extra auf einem zufälligen Buchstaben. Je stärker ein Extra, desto seltener kommt es. Gezündet werden sie gleich danach in finale().
     state.spare zählt mit, wie viele es waren. */
  const LUCK = [[BOMB, 50], [ROCKET, 34], [STORM, 16]], soil = state => state.cells.flatMap((l, c) => VALUES[l] && !state.hay.includes(c) && c !== state.star && c !== state.bee && !isCold(state, c) ? [c] : []);
  const ripe = state => !!state.goals && !state.still && won(state) && state.extras && state.fuel > 0 && soil(state).length > 0;
  function pour(state) {
    if (!ripe(state)) return []; const gifts = mingle(state, soil(state)).slice(0, state.fuel).map(cell => ({cell, kind: lot(state, LUCK)}));
    for (const {cell, kind} of gifts) state.cells[cell] = kind; state.fuel -= gifts.length; state.spare = (state.spare || 0) + gifts.length; return gifts;
  }
  const due = state => over(state) && !state.still && (state.cells.some(isExtra) || ripe(state)); // Zum Schluss gibt es noch etwas zu zünden
  /* Ist das Spiel zu Ende, zünden alle übrigen Extras von selbst und umsonst. Das zählt noch für Punkte und Aufgaben: So kann auf den letzten Drücker noch alles gut werden, oder ein Tautropfen bringt das Spiel wieder in Gang. */
  function finale(lex, state) {
    const last = over(state) ? state.cells.flatMap((l, c) => isExtra(l) ? [c] : []) : []; return last.length ? light(lex, state, last) : {ok: false};
  }
  /* Setzt ein gekauftes Extra an die Stelle eines Buchstabens. Der verschwindet samt Tau und bringt nichts. Das zählt wie ein Wort und kostet einen Tropfen. */
  function put(state, cell, kind) {
    if (over(state) || !state.extras || state.still || !VALUES[state.cells[cell]] || isCold(state, cell) || !isExtra(kind)) return false;
    state.cells[cell] = kind; state.hay = state.hay.filter(c => c !== cell); if (state.bee === cell) state.bee = -1; if (state.star === cell) { state.star = null; state.starNew = 0; } state.bought = (state.bought || 0) + 1; state.count++; if (state.goals) state.fuel--; return true;
  }
  function light(lex, state, roots) {
    const done = won(state); // Nach dem Sieg kommen keine Tropfen mehr dazu, und es brennt nichts mehr weiter
    const {blasts, queue, gone, hits, worth} = reach(state, ...roots), letters = [...gone].map(c => state.cells[c]).filter(l => VALUES[l]), dry = water(state, new Set([...gone, ...[...hits].filter(c => isCold(state, c))])), dew = state.goals ? DEW * fodder(state, [...gone]) : 0;
    const lit = bonus(state, [...gone]), hay = state.goals ? 0 : fodder(state, [...gone]) * HAY_HIT, hit = state.goals && strike(state, hits, gone), total = gain(state, worth), burning = state.wild && state.extras && !done, link = burning ? state.link = roots.some(c => state.fuse?.includes(c)) ? (state.link || 0) + 1 : 1 : 1, back = foresee(state, {letters}), moves = collapse(lex, state, gone);
    offer(lex, state, new Set(moves.filter(m => m.from < 0).map(m => m.to))); back(); grow(lex, state, moves, hay + dew > 0); follow(lex, state, moves, lit > 0); if (burning) kindle(state, moves, state.fuse || [], .8 * .86 ** (link - 1)); else if (state.fuse) state.fuse = [];
    state.score = tallied(state, worth); if (state.goals) { if (!done) state.fuel += dew; tally(state, {letters, score: total, seed: bloom(state), boom: queue.length, dry, ...hit}); } const leaps = hit ? leap(lex, state, hit.hits, false) : []; stop(lex, state);
    return {ok: true, blasts, chain: queue.length, link, hay, dew: done ? 0 : dew, points: total, moves, leaps, hits: hit ? hit.hits : [], swept: hit ? hit.swept : [], picked: hit ? hit.picked : []};
  }
  /* Toter Fleck: ein Bereich von 3 × 3 Steinen, in dem kein geläufiges Wort beginnt oder kein Stein zu einem gut lesbaren Wort gehört.
     Bleibt das REST Wörter lang so, wird sein mittlerer Stein zur kleinen Bombe. Früher nicht, denn meistens löst sich der Fleck von selbst auf, und ständig umgedrehte Steine stören.
     Es liegt höchstens eine im Feld, und Futter oder der besondere Stein werden nicht ersetzt. state.dull: seit so vielen Wörtern gibt es den Fleck. Liefert das Feld oder -1. */
  const REST = 6;
  function mend(lex, state) {
    if (!state.extras || state.still || state.cells.includes(MINI)) return -1;
    const {cells} = state, known = [], handy = new Set(readable(lex.tips, cells, true).filter(p => p.length >= MIN_LENGTH).flat());
    const go = path => { const letters = path.map(c => cells[c]); return canStart(lex.tips, letters) && (isWord(lex.tips, letters) || NEAR[path[path.length - 1]].some(c => !path.includes(c) && go([...path, c]))); };
    const begins = c => known[c] ??= go([c]);
    const dead = area => area.every(c => VALUES[cells[c]]) && (!area.some(c => handy.has(c)) || !area.some(begins)); // Wo schon ein Extra liegt, ist der Fleck nicht tot
    const cell = cells.findIndex((_, c) => NEAR[c].length === 8 && c !== state.star && c !== state.bee && !state.hay.includes(c) && !isCold(state, c) && dead([c, ...NEAR[c]]));
    if (cell < 0) { delete state.dull; return -1; } state.dull ??= state.count; if (state.count - state.dull < REST) return -1;
    cells[cell] = MINI; delete state.dull; return cell;
  }
  /* Mischt, bis wieder ein Wort möglich ist. Geht das mit diesen Buchstaben gar nicht, werden einzelne ersetzt. */
  function shuffle(lex, state) {
    let order = state.cells.map((_, i) => i); const own = order.filter(c => (VALUES[state.cells[c]] || isExtra(state.cells[c])) && !isCold(state, c)); // Alles andere bleibt, wo es ist
    for (let n = 1; ; n++) {
      for (let i = own.length - 1; i > 0; i--) { const j = Math.floor(random(state) * (i + 1)), a = own[i], b = own[j]; [order[a], order[b]] = [order[b], order[a]]; }
      const cells = order.map(i => state.cells[i]);
      if (findWord(lex.all, cells)) { state.cells = cells; if (state.fuse) state.fuse = []; state.hay = state.hay.map(c => order.indexOf(c)); if (state.star !== null) state.star = order.indexOf(state.star); if (state.bee >= 0) state.bee = order.indexOf(state.bee); shine(lex, state); return order; }
      if (n === 600 && own.length) state.cells[own[0]] = BOMB; if (n > 600) { shine(lex, state); return state.cells.map((_, i) => i); } // Zu wenig Platz für irgendein Wort: Dann hilft eine Bombe
      if (n % 20 === 0 && own.length) { const i = own[Math.floor(random(state) * own.length)]; if (!isExtra(state.cells[i])) { state.cells[i] = null; state.cells[i] = draw(state); } }
    }
  }
  const count = n => Number.isInteger(n) && n >= 0, thing = l => l === HOLE || l === SEED || l === BLOOM || l === WORM || isFixed(l), places = (s, name, fits) => s[name] === undefined || !!s.goals && Array.isArray(s[name]) && new Set(s[name]).size === s[name].length && s[name].every(c => count(c) && c < CELLS && fits(s.cells?.[c]));
  const spelled = (w, n) => typeof w === "string" && w.length === n && [...w].every(l => VALUES[l]), WHAT = {letter: l => VALUES[l] > 0, long: n => count(n) && n > 2, start: spelled, name: spelled, ladder: (w, n) => Array.isArray(w) && w.length === n && w.every(x => count(x) && x > 2)};
  const staged = s => count(s.fuel) && count(s.tank) && count(s.stage) && s.goals.length > 0 && s.goals.every(g => g && Object.hasOwn(GOALS, g.type) && count(g.need) && count(g.have) && g.have <= g.need && (!WHAT[g.type] || WHAT[g.type](g.what, g.need)) && (g.type !== "bee" || Number.isInteger(s.bee)) && (g.type !== "chain" || g.last === null || VALUES[g.last] > 0) && (!LISTED.has(g.type) || Array.isArray(g.done) && g.done.length === g.need && g.done.filter(Boolean).length === g.have));
  const valid = s => s && [s.still, s.stuck].every(b => b === undefined || !!s.goals && typeof b === "boolean") && places(s, "frost", l => VALUES[l]) && places(s, "dry", l => l !== HOLE) && (s.prize === undefined || [BOMB, ROCKET, STORM].includes(s.prize)) && (s.bee === undefined || !!s.goals && Number.isInteger(s.bee) && s.bee >= -1 && (s.bee < 0 || VALUES[s.cells?.[s.bee]] > 0)) && [s.spare, s.link, s.met, s.dull].every(n => n === undefined || count(n)) && (s.wild === undefined || s.wild === true) && (s.fuse === undefined || Array.isArray(s.fuse) && s.fuse.every(c => isExtra(s.cells?.[c]))) && (!s.goals || Array.isArray(s.goals) && staged(s)) && (s.next === undefined || Array.isArray(s.next) && s.next.length === SIZE && s.next.every(l => Object.hasOwn(VALUES, l))) && (s.recent === undefined || Array.isArray(s.recent)) && (s.taste === undefined || !!s.taste && typeof s.taste === "object" && Object.values(s.taste).every(t => Array.isArray(t) && t.length === 2 && t.every(n => Number.isFinite(n) && n >= 0))) && (s.level ?? "mittel") === LEVEL && (s.star == null || Number.isInteger(s.star) && s.star >= -1 && s.star < CELLS) && Array.isArray(s.hay) && s.hay.length < 3 && s.hay.every(c => Number.isInteger(c) && c >= 0 && c < CELLS) && Number.isInteger(s.seed) && (s.goal === undefined || s.goal >= 0) && Number.isFinite(s.score) && Number.isInteger(s.count) && [s.bought, s.gold].every(n => n === undefined || count(n)) && Array.isArray(s.last) && Array.isArray(s.cells) && s.cells.length === CELLS && s.cells.every(l => typeof l === "string" && (Object.hasOwn(VALUES, l) || isExtra(l) || !!s.goals && (thing(l) || l === EMPTY))) && (!s.still || settled(s)); // Rätsel aus Fassung 37 können noch steile Türme haben, die beginnen neu
  return {SIZE, LEVEL, CELLS, lexicon, DEW, HAY, HAY_HIT, HAY_EVERY, fodder, STAR, STAR_EVERY, shine, perch, bonus, isRecent, VALUES, MIN_LENGTH, BOMB_AT, ROCKET_AT, STORM_AT, DOUBLE_AT, BOMB, ROCKET, STORM, MINI, isCold, mend, missing, lacking, gaps, sought, letterIn, linkOf, linked, offer, reach, isExtra, extraFor, trigger, finale, pour, due, put, search, readable, isForward, upgrade, near, isWord, canStart, won, over, blocked, promise, ground, highest, beside, slot, RAINBOW_AT, findWord, settled, points, create, play, gain, shuffle, valid};
};
