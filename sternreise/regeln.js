"use strict";
/* ---------- Spielregeln, unabhängig von der Anzeige ----------
   Alles Zufällige kommt aus state.seed. Gleicher Stand und gleiche Züge ergeben auf jedem Gerät dasselbe Feld. */
/* Schwierigkeit: so viele Farben liegen im Feld. Je mehr, desto seltener passt etwas zusammen. */
const LEVELS = {leicht: 5, mittel: 6, schwer: 7};
function random(state) { // mulberry32
  let t = state.seed = (state.seed + 0x6D2B79F5) | 0;
  t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61);
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
}
const pick = (state, list) => list[Math.floor(random(state) * list.length)];
/* Nur in den Leveln des Wegs: HOLE gehört nicht zum Feld, ein leeres Feld ist null. Blöcke haben 1 bis 3 Lagen und halten Steine auf. SLIME wächst, POD ist eine Rettungskapsel, die nach unten muss.
   SHIELD ist ein Kraftfeld, dem nichts etwas anhaben kann. Es bricht erst zusammen, wenn kein Generator (CORES, mit einem oder zwei Treffern) mehr läuft. PRISM passt zu jeder Farbe.
   MAGMA sinkt nach jedem Zug ein Feld tiefer und zerstört, was dort liegt. Man darf ihn immer zur Seite tauschen und so lenken. IMPS ist der Frostling mit einem bis drei Leben. Er springt umher und lässt einen eingefrorenen Stein zurück.
   Ein Großbuchstabe ist ein eingefrorener Stein: Er steckt fest, passt aber zu seiner Farbe. Beim ersten Treffer schmilzt nur das Eis.
   Dazu gehören zwei Listen im Spielstand: dust sind Felder mit Sternenstaub, man sammelt ihn ein, indem man genau dort etwas abräumt. warps sind Wurmlöcher [Eingang, Ausgang]: Was am Eingang nach unten fällt, kommt am Ausgang heraus.
   Ein Rätsel (still) hat ein festes Feld und nur wenige Züge. Nichts fällt nach, und gemischt wird auch nicht.
   pull ist die Schwerkraft eines ganzen Levels: 0 oder nichts nach unten, 1 nach oben, 2 nach links, 3 nach rechts. PULL sind die Richtungen dazu als [Spalten, Reihen]. */
const PULL = [[0, 1], [0, -1], [-1, 0], [1, 0]];
const HOLE = " ", BLOCKS = ["1", "2", "3"], SLIME = "s", POD = "&", SHIELD = "=", CORES = ["u", "v"], PRISM = "w", MAGMA = "m", IMPS = ["p", "q", "r"];
const FROST = "o", EMPTY = "."; // Nur im Bauplan: Welche Farbe bei FROST einfriert, wird beim Austeilen ausgelost. EMPTY bleibt in einem Rätsel frei
const isIce = l => l >= "A" && l <= "G", melt = l => isIce(l) ? l.toLowerCase() : l;
const createRules = (SIZE, level) => {
  const LEVEL = Object.hasOwn(LEVELS, level) ? level : "mittel", COLORS = [..."abcdefg"].slice(0, LEVELS[LEVEL]), CELLS = SIZE * SIZE;
  /* Extras liegen wie Steine im Feld, haben aber keine Farbe. ROW und COL sind Raketen, sie räumen eine Reihe oder eine Spalte. LASER trifft beide Diagonalen, NOVA alle acht Richtungen. COMET trifft seine vier Nachbarn und fliegt dann zu einem lohnenden Ziel. */
  const ROW = "-", COL = "|", BOMB = "*", RAINBOW = "@", COMET = "%", LASER = "x", NOVA = "$", EXTRAS = [ROW, COL, BOMB, RAINBOW, COMET, LASER, NOVA], isExtra = l => EXTRAS.includes(l), isStone = l => COLORS.includes(l);
  const isWall = l => l === SLIME || l === SHIELD || BLOCKS.includes(l) || CORES.includes(l) || IMPS.includes(l), loose = l => l === POD || l === PRISM || l === MAGMA || isStone(l) || isExtra(l); // loose: lässt sich tauschen und fällt
  /* Nur im Moment des Zündens: zwei getauschte Extras zusammen */
  const CROSS = "+", WIDE = "#", BLAST = "O", LASERS = "X", GIANT = "N", ALL = "!";
  const HAY = 10, HAY_MAX = 2, HAY_EVERY = 40, MAX_FACTOR = 5, REFILL = 3; // HAY_EVERY: nach so vielen neuen Steinen kommt neue Energie nach. REFILL: so viel Treibstoff bringt eine Energie im Level
  const row = c => c / SIZE | 0, col = c => c % SIZE, ALL_CELLS = Array.from({length: CELLS}, (_, c) => c);
  const near = (a, b) => Math.abs(row(a) - row(b)) + Math.abs(col(a) - col(b)) === 1;

  /* Alle Gruppen: mindestens drei gleiche in einer Linie oder vier im Quadrat. Was sich Steine teilt, gehört zusammen.
     kind: das Extra, das aus der Form entsteht, at: wo es liegen bleibt, am liebsten auf einem der gerade getauschten Felder (focus).
     Ein Prisma darf zu zwei Gruppen verschiedener Farbe gehören. Nur aus Prismen entsteht keine Gruppe. */
  function matches(cells, focus = [], extras = true) {
    const groups = [], hues = cells.map(l => l === PRISM || isStone(l) ? l : isIce(l) ? melt(l) : null), join = part => {
      const parts = [part];
      for (const g of groups.filter(g => g[0].color === part.color && g.some(p => p.cells.some(x => part.cells.includes(x))))) { parts.push(...g); groups.splice(groups.indexOf(g), 1); }
      groups.push(parts);
    };
    const scan = (start, step) => {
      for (let i = 0; i < SIZE;) {
        const c = start + i * step; let color = null, n = 0, tail = 0; // tail: Prismen am Ende, die auch zur nächsten Farbe passen
        for (; i + n < SIZE; n++) { const h = hues[c + n * step]; if (h === PRISM) tail++; else if (h && (!color || h === color)) { color = h; tail = 0; } else break; }
        if (n > 2 && color) join({cells: Array.from({length: n}, (_, k) => c + k * step), color, across: step === 1, line: true}); i += Math.max(1, n - tail);
      }
    };
    for (let i = 0; i < SIZE; i++) scan(i * SIZE, 1);
    for (let i = 0; i < SIZE; i++) scan(i, SIZE);
    for (let r = 0; r < SIZE - 1; r++) for (let c = r * SIZE; c < r * SIZE + SIZE - 1; c++) {
      const color = [hues[c], hues[c + 1], hues[c + SIZE], hues[c + SIZE + 1]].reduce((a, h) => a === null || h === null ? null : a === PRISM ? h : h === PRISM || h === a ? a : null);
      if (color && color !== PRISM) join({cells: [c, c + 1, c + SIZE, c + SIZE + 1], color});
    }
    const taken = new Set();
    return groups.map(parts => {
      const all = [...new Set(parts.flatMap(p => p.cells))], {kind, spot} = extras ? shape(parts, all) : {kind: null}, free = c => !taken.has(c) && !isIce(cells[c]); // Auf einem Stein, der gerade erst auftaut, ist kein Platz
      const at = kind ? focus.find(c => all.includes(c) && free(c)) ?? (free(spot) ? spot : all.find(free) ?? -1) : -1; if (at >= 0) taken.add(at);
      return {color: parts[0].color, cells: all, kind: at < 0 ? null : kind, at};
    });
  }
  /* Welche Form ist es? Kreuzen sich zwei Linien, entscheidet, ob der Treffpunkt am Ende liegt: bei beiden ein L, bei einer ein T, bei keiner ein Plus. Ab sechs Steinen zählt jede Kreuzung wie ein Plus. */
  function shape(parts, all) {
    if (all.length < 4) return {kind: null};
    const lines = parts.filter(p => p.line).sort((a, b) => b.cells.length - a.cells.length), long = lines[0], middle = long?.cells[long.cells.length >> 1];
    if (long?.cells.length > 4) return {kind: RAINBOW, spot: middle};
    const ends = (l, c) => l.cells[0] === c || l.cells.at(-1) === c, meet = []; // Je Treffpunkt: wie viele Linien dort enden
    for (const a of lines) if (a.across) for (const b of lines) if (!b.across) { const c = a.cells.find(c => b.cells.includes(c)); if (c !== undefined) meet.push({c, n: ends(a, c) + ends(b, c)}); }
    if (meet.length) { const {c, n} = meet.reduce((a, b) => b.n < a.n ? b : a); return {kind: n === 0 || all.length > 5 ? NOVA : n === 1 ? LASER : BOMB, spot: c}; }
    if (long?.cells.length === 4) return {kind: long.across ? COL : ROW, spot: middle}; // Die Rakete fliegt quer zur Linie
    return {kind: COMET, spot: parts.find(p => !p.line).cells[0]};
  }
  /* 3 Steine zählen einfach, 4 doppelt, ab 5 dreifach */
  const worth = n => n * Math.min(3, Math.max(1, n - 2));

  /* Schneller Vorabtest ohne Prismen: Gehört der Stein auf c zu einer Dreierlinie oder einem Quadrat? */
  function joins(hues, c) {
    const h = hues[c], k = col(c), same = (x, d) => k + d >= 0 && k + d < SIZE && hues[x + d] === h, run = (step, d) => { let n = 0; for (let x = c + step, i = k + d; i >= 0 && i < SIZE && x >= 0 && x < CELLS && hues[x] === h; x += step, i += d) n++; return n; };
    if (run(1, 1) + run(-1, -1) > 1 || run(SIZE, 0) + run(-SIZE, 0) > 1) return true;
    for (const up of [-SIZE, SIZE]) if (hues[c + up] === h) for (const d of [-1, 1]) if (same(c, d) && same(c + up, d)) return true; return false;
  }
  /* Alle möglichen Züge. Ein Extra und Magma lassen sich immer tauschen. cells: die Steine, die zusammenkommen, auf ihren jetzigen Feldern */
  function options(cells) {
    const found = [], hues = cells.map(melt), quick = !cells.includes(PRISM);
    for (const a of ALL_CELLS) for (const b of [a + 1, a + SIZE]) {
      if (b >= CELLS || !near(a, b) || !loose(cells[a]) || !loose(cells[b])) continue;
      if (isExtra(cells[a]) || isExtra(cells[b]) || cells[a] === MAGMA || cells[b] === MAGMA) { found.push({a, b, size: 0, cells: [a, b]}); continue; }
      if (cells[a] === cells[b]) continue;
      if (quick) { hues[a] = cells[b]; hues[b] = cells[a]; const some = joins(hues, a) || joins(hues, b); hues[a] = cells[a]; hues[b] = cells[b]; if (!some) continue; }
      const next = [...cells]; next[a] = cells[b]; next[b] = cells[a];
      const hit = matches(next).filter(g => g.cells.includes(a) || g.cells.includes(b));
      if (hit.length) found.push({a, b, size: Math.max(...hit.map(g => g.cells.length)), cells: hit.flatMap(g => g.cells).map(c => c === a ? b : c === b ? a : c)});
    }
    return found;
  }
  const stuck = state => !state.cells.some(isExtra) && !options(state.cells).some(o => o.size);

  const common = (cells, gone) => { // Häufigste Farbe, bei Gleichstand die erste
    const count = COLORS.map(l => cells.filter((x, c) => x === l && !gone.has(c)).length); return COLORS[count.indexOf(Math.max(...count))];
  };
  function area({kind, cell, color}, cells) {
    const dr = c => Math.abs(row(c) - row(cell)), dc = c => Math.abs(col(c) - col(cell));
    const straight = c => !dr(c) || !dc(c), slant = c => Math.abs(dr(c) - dc(c));
    const test = {[ROW]: c => !dr(c), [COL]: c => !dc(c), [CROSS]: straight, [WIDE]: c => dr(c) < 2 || dc(c) < 2, [LASER]: c => !slant(c), [LASERS]: c => slant(c) < 2, [NOVA]: c => straight(c) || !slant(c), [GIANT]: c => dr(c) < 2 || dc(c) < 2 || slant(c) < 2,
      [COMET]: c => dr(c) + dc(c) < 2, [BOMB]: c => dr(c) < 3 && dc(c) < 3, [BLAST]: c => dr(c) < 4 && dc(c) < 4, [RAINBOW]: c => melt(cells[c] || "") === color, [ALL]: () => true}[kind];
    return ALL_CELLS.filter(test);
  }
  /* Ziel eines Kometen: irgendein Block, Schleim, Stein oder Extra. Es wird ausgelost und richtet sich bewusst nicht nach den Aufgaben. */
  function aim(state, gone) { const free = ALL_CELLS.filter(c => !gone.has(c) && state.cells[c] !== null && ![HOLE, POD, SHIELD].includes(state.cells[c])); return free.length ? pick(state, free) : -1; }
  /* Zündet Extras. Getroffene Extras zünden mit. Jedes ist ein Baum: {kind, cell, cells, next}, next enthält die Extras, die es ausgelöst hat.
     turn: Der Pulsar macht aus allen Steinen der Farbe erst dieses Extra. count: so viele Kometen fliegen los, carry: dieses Extra zündet an ihrem Ziel. */
  function ignite(state, roots, gone, struck) { // struck: getroffene Frostlinge, sie verlieren nur ein Leben
    const {cells} = state, queue = [...roots]; for (const b of roots) { gone.add(b.cell); if (b.partner >= 0) gone.add(b.partner); }
    for (const b of queue) {
      if (b.kind === RAINBOW) b.color ??= common(cells, gone);
      const zone = area(b, cells);
      if (b.kind === COMET) { b.targets = []; const taken = new Set([...gone, ...zone]); for (let i = 0; i < (b.count || 1); i++) { const t = aim(state, taken); if (t < 0) break; b.targets.push(t); for (const c of area({kind: COMET, cell: t}, cells)) { taken.add(c); zone.push(c); } } }
      for (const c of zone) {
        if (gone.has(c) || cells[c] === null || cells[c] === HOLE || cells[c] === POD || cells[c] === SHIELD) continue; if (IMPS.includes(cells[c])) { struck.add(c); continue; } gone.add(c); // Blöcke zerspringen beim Treffer eines Extras sofort
        if (b.turn && !isIce(cells[c])) cells[c] = b.turn !== ROW ? b.turn : random(state) < .5 ? ROW : COL;
        if (isExtra(cells[c])) { const n = {kind: cells[c], cell: c, cells: [], next: []}; b.next.push(n); queue.push(n); } else b.cells.push(c);
      }
      if (b.carry) b.cells = b.cells.filter(c => !b.targets.includes(c)); // Dort räumt das mitgebrachte Extra
      if (b.carry) for (const cell of b.targets) { const n = {kind: b.carry, cell, cells: [], next: []}; b.next.push(n); queue.push(n); }
    }
    return queue;
  }
  /* Freies Spiel (state.wild): Neue Steine fallen gern in Schwärmen einer Farbe, dann passt öfter von selbst wieder etwas zusammen. Mit jeder Runde der Kette lässt das nach, damit sie ein Ende findet. SPARK: So oft springt der Funke auf ein Extra daneben über.
     So kracht es im Schnitt gut viermal so oft wie in den Leveln. Höhere Werte steigern das sehr schnell. */
  const SWARM = .35, CALM = .85, SPARK = .5;
  function fresh(state, c, n) {
    const by = !state.wild || random(state) >= SWARM * CALM ** (n - 1) ? [] : [c % SIZE ? c - 1 : -1, c + SIZE].filter(x => isStone(state.cells[x])).map(x => state.cells[x]); return pick(state, by.length ? by : COLORS);
  }
  /* Entfernt Felder, lässt alles darüber nachrutschen und füllt auf. moves: {from, to}, from < 0 heißt: fällt neu von oben herein. n: Runde der Kette */
  function collapse(state, gone, n) {
    const old = state.cells, moves = []; state.cells = Array(CELLS).fill(null);
    for (let c = 0; c < SIZE; c++) {
      let to = SIZE - 1;
      for (let r = to; r >= 0; r--) { const from = r * SIZE + c; if (gone.has(from)) continue; state.cells[to * SIZE + c] = old[from]; moves.push({from, to: to * SIZE + c}); to--; }
      for (let r = to; r >= 0; r--) { state.cells[r * SIZE + c] = fresh(state, r * SIZE + c, n); moves.push({from: (r - to - 1) * SIZE + c, to: r * SIZE + c}); }
    }
    return moves;
  }
  /* Dasselbe für Level mit Löchern und Blöcken. Unter einem Block rutschen Steine schräg von der Seite nach. Kommt dort nichts hin, bleibt das Feld leer.
     path: der Weg jedes Steins als {cell, start, at}, gemessen in Takten. from ist -1 bei neuen Steinen. */
  const sides = c => [c - SIZE, c + SIZE, c - 1, c + 1].filter(x => x >= 0 && x < CELLS && near(c, x));
  const above = (cells, c, warps) => { const w = warps?.find(w => w[1] === c); if (w) return w[0]; do c -= SIZE; while (c >= 0 && cells[c] === HOLE); return c; }; // Löcher werden überflogen, in den Ausgang eines Wurmlochs fällt es aus dem Eingang
  const lowest = (cells, c, warps) => { if (warps?.some(w => w[0] === c)) return false; do c += SIZE; while (c < CELLS && cells[c] === HOLE); return c >= CELLS; };
  const below = (cells, c, warps) => { const w = warps?.find(w => w[0] === c); if (w) return w[1]; do c += SIZE; while (c < CELLS && cells[c] === HOLE); return c < CELLS ? c : -1; };
  const stays = l => isWall(l) || isIce(l);
  /* Was neu hereinfällt. In Leveln mit Prismen oder Magma kommt nach einigen Steinen wieder etwas davon, solange weniger als am Anfang da sind. */
  const PRISM_EVERY = 36, MAGMA_EVERY = 24;
  function rain(state) {
    if (state.prisms && ++state.prismNew >= PRISM_EVERY && state.cells.filter(l => l === PRISM).length < state.prisms) { state.prismNew = 0; return PRISM; }
    if (state.magmas && ++state.magmaNew >= MAGMA_EVERY && state.cells.filter(l => l === MAGMA).length < state.magmas) { state.magmaNew = 0; return MAGMA; }
    return pick(state, COLORS);
  }
  /* Klappt das Feld so um, dass unten ist, wohin alles fällt. Zweimal angewandt ist alles wieder, wie es war. */
  const tilt = pull => c => [c, (SIZE - 1 - row(c)) * SIZE + col(c), (SIZE - 1 - col(c)) * SIZE + SIZE - 1 - row(c), col(c) * SIZE + row(c)][pull || 0];
  function flow(state, gone) {
    if (state.pull) { // Umklappen, fallen lassen, zurückklappen
      const turn = tilt(state.pull), s = {...state, pull: 0, cells: ALL_CELLS.map(c => state.cells[turn(c)])}, moves = flow(s, new Set([...gone].map(turn)));
      for (const c of ALL_CELLS) state.cells[turn(c)] = s.cells[c]; for (const k of ["seed", "prismNew"]) if (k in s) state[k] = s[k];
      return moves.map(m => ({from: m.from < 0 ? -1 : turn(m.from), to: turn(m.to), path: m.path.map(p => ({...p, cell: turn(p.cell)}))}));
    }
    const {cells, warps} = state, items = new Map(), free = Array(CELLS).fill(0), walls = [];
    for (const c of ALL_CELLS) { if (gone.has(c)) cells[c] = null; else if (loose(cells[c])) items.set(c, {from: c, at: 0, path: []}); else if (stays(cells[c])) walls.push({from: c, to: c, path: []}); }
    const go = (item, to, rows, warp) => { const start = Math.max(item.at, free[to]); item.at = start + rows; item.path.push({cell: to, start, at: item.at, ...(warp && {warp})}); items.set(to, item); return start; };
    const step = (a, b) => { const item = items.get(a), warp = !!warps?.some(w => w[0] === a && w[1] === b); items.delete(a); cells[b] = cells[a]; cells[a] = null; free[a] = go(item, b, warp ? 2 : row(b) - row(a), warp); };
    for (let again = true; again;) {
      again = false;
      for (let c = CELLS - 1; c >= 0; c--) {
        if (cells[c] !== null) continue; const a = above(cells, c, warps);
        if (a < 0) { if (state.still) continue; cells[c] = rain(state); go({from: -1, at: 0, path: []}, c, 1); again = true; } else if (loose(cells[a])) { step(a, c); again = true; }
      }
      if (again || state.still) continue;
      for (const c of ALL_CELLS) { // Von oben fällt nichts mehr, jetzt höchstens ein Stein von der Seite
        if (cells[c] !== null) continue;
        const from = [c - SIZE - 1, c - SIZE + 1].filter(x => x >= 0 && Math.abs(col(x) - col(c)) === 1 && loose(cells[x])).sort((x, y) => items.get(x).at - items.get(y).at || (c % 2 ? x - y : y - x))[0];
        if (from !== undefined) { step(from, c); again = true; break; }
      }
    }
    return [...[...items].map(([to, {from, path}]) => ({from, to, path})), ...walls];
  }
  /* Blöcke und Schleim neben abgeräumten Gruppen verlieren je Runde eine Lage */
  function chip(state, groups, lit, gone, struck) {
    const by = new Set([...groups, ...lit.filter(b => b.kind === RAINBOW)].flatMap(x => x.cells)), hit = [];
    for (const c of ALL_CELLS) {
      const l = state.cells[c]; if (!isWall(l) || l === SHIELD || gone.has(c) || !struck.has(c) && !sides(c).some(x => by.has(x))) continue;
      const left = l === CORES[1] ? CORES[0] : BLOCKS[BLOCKS.indexOf(l) - 1] || IMPS[IMPS.indexOf(l) - 1] || ""; hit.push({cell: c, left}); if (left) state.cells[c] = left; else gone.add(c);
    }
    return [...hit, ...collapseShields(state, gone)];
  }
  /* Der letzte Generator ist aus: Alle Kraftfelder brechen zusammen. */
  function collapseShields(state, gone) {
    if (!state.cells.includes(SHIELD) || state.cells.some((l, c) => CORES.includes(l) && !gone.has(c))) return [];
    const all = ALL_CELLS.filter(c => state.cells[c] === SHIELD); all.forEach(c => gone.add(c)); return all.map(cell => ({cell, left: ""}));
  }
  /* Wo gerade etwas verschwunden ist, ist der Sternenstaub eingesammelt */
  function sweep(state, old, gone) {
    const swept = (state.dust || []).filter(c => gone.has(c) && old[c] !== SHIELD); if (swept.length) state.dust = state.dust.filter(c => !swept.includes(c)); return swept;
  }
  const bump = (state, type, n, what) => { for (const g of state.goals) if (g.type === type && g.what === what) g.have = Math.min(g.need, g.have + n); };
  /* Zählt, was diese Runde zu den Aufgaben beiträgt. old: das Feld vor der Runde */
  function tally(state, old, gone, {groups = [], eaten = [], made = [], home = [], points = 0, thaws = [], swept = [], chips = []}) {
    const list = [...gone, ...thaws];
    for (const l of COLORS) bump(state, "color", list.filter(c => melt(old[c] || "") === l).length + groups.filter(g => g.color === l).flatMap(g => g.cells).filter(c => old[c] === PRISM).length, l);
    bump(state, "block", list.filter(c => BLOCKS.includes(old[c])).length); bump(state, "slime", list.filter(c => old[c] === SLIME).length); bump(state, "core", list.filter(c => CORES.includes(old[c])).length); bump(state, "frost", list.filter(c => isIce(old[c])).length); bump(state, "imp", chips.filter(x => IMPS.includes(old[x.cell])).length); bump(state, "dust", swept.length);
    bump(state, "energy", eaten.length); bump(state, "pod", home.length); bump(state, "score", points);
    for (const m of made) bump(state, "form", 1, FORMS.findIndex(f => f.includes(m.kind)));
    /* Farbcode: Jede Gruppe in der Farbe, die gerade dran ist, rückt ihn um eine Stelle weiter. */
    for (const g of state.goals) if (g.type === "code") for (const open = groups.map(x => x.color); g.have < g.need;) { const i = open.indexOf(g.what[g.have]); if (i < 0) break; open.splice(i, 1); g.have++; }
  }
  /* Freies Spiel: Platzt eine Gruppe direkt neben einem Extra, springt manchmal der Funke über und es zündet mit. */
  function sparks(state, groups, roots) {
    if (!state.wild || !groups.length) return []; const taken = new Set(roots.flatMap(b => [b.cell, b.partner]));
    return [...new Set(groups.flatMap(g => g.cells).flatMap(sides))].filter(c => isExtra(state.cells[c]) && !taken.has(c) && random(state) < SPARK).map(cell => ({kind: state.cells[cell], cell, cells: [], next: []}));
  }
  /* Räumt ab, bis nichts mehr zusammenpasst. Jede weitere Runde ist ein Glied der Kette und zählt mehr, nur im freien Spiel nicht: Dort sind lange Ketten der Normalfall. Ein Schritt enthält alles, was die Anzeige braucht. */
  function resolve(state, roots = [], focus = [], making = state.extras) {
    const steps = [];
    for (let n = 1; ; n++) {
      const home = state.goals ? ALL_CELLS.filter(c => state.cells[c] === POD && lowest(state.cells, c, state.warps)) : [];
      const groups = matches(state.cells, n === 1 ? focus : [], making), blasts = [...n === 1 ? roots : [], ...sparks(state, groups, n === 1 ? roots : [])]; if (!groups.length && !blasts.length && !home.length) return steps;
      const old = [...state.cells], factor = state.wild ? 1 : Math.min(n, MAX_FACTOR), gone = new Set(groups.flatMap(g => g.cells)), struck = new Set(), lit = ignite(state, blasts, gone, struck), chips = state.goals ? chip(state, groups, lit, gone, struck) : []; home.forEach(c => gone.add(c));
      const swept = sweep(state, old, gone), thaws = state.goals ? [...gone].filter(c => isIce(old[c])) : [];
      for (const c of thaws) { gone.delete(c); state.cells[c] = melt(old[c]); } // Das Eis ist weg, der Stein bleibt
      const eaten = state.hay.filter(c => gone.has(c)), boom = lit.reduce((s, b) => s + b.cells.length + (b.turn ? b.next.length : 0), 0), free = state.wild; // Im freien Spiel zählt nur voll, was man selbst zusammengelegt hat, alles Weitere halb
      for (const g of groups) g.points = free && n > 1 ? Math.ceil(g.cells.length / 2) : worth(g.cells.length) * factor;
      const made = groups.filter(g => g.kind).map(({at, kind}) => ({cell: at, kind})), points = groups.reduce((s, g) => s + g.points, 0) + (free ? Math.ceil(boom / 2) : boom * factor) + eaten.length * HAY; if (state.goals) tally(state, old, gone, {groups, eaten, made, home, points, thaws, swept, chips});
      for (const m of made) { state.cells[m.cell] = m.kind; gone.delete(m.cell); }
      const moves = (state.goals ? flow : collapse)(state, gone, n), to = new Map(moves.map(m => [m.from, m.to]));
      state.hay = state.hay.filter(c => !eaten.includes(c)).map(c => to.get(c));
      steps.push({factor, groups, made, blasts, lit: lit.length, eaten, points, moves, cells: [...state.cells], hay: [...state.hay], ...(state.goals && {chips, home, thaws, swept, have: state.goals.map(g => g.have)})});
    }
  }
  /* Energie: Manche Steine tragen etwas, das beim Abräumen HAY Punkte extra bringt. Es fällt mit seinem Stein mit.
     In Leveln ist Energie auch Treibstoff: Jeder Zug verbraucht 1, jede Energie bringt REFILL dazu. Wie viele Züge man hat, steht also nicht fest. */
  const supply = ({goals, still}) => still ? [0, 1] : !goals ? [HAY_MAX, HAY_EVERY] : goals.some(g => g.type === "energy") ? [4, 28] : [1, 32]; // Höchstens so viele, eine neue nach so vielen Steinen
  const refill = steps => REFILL * steps.reduce((n, s) => n + s.eaten.length, 0); // So viel Treibstoff kommt dabei zurück
  function grow(state, fresh) {
    const [most, every] = supply(state); if (!most) return;
    state.hayNew = state.hay.length >= most ? 0 : state.hayNew + fresh;
    if (state.hayNew < every) return;
    const free = ALL_CELLS.filter(c => isStone(state.cells[c]) && !state.hay.includes(c)); if (free.length) state.hay.push(pick(state, free)); state.hayNew = 0;
  }
  const FORMS = [[COMET], [ROW, COL], [BOMB], [LASER], [RAINBOW], [NOVA]]; // Reihenfolge der Formen in state.forms
  const won = state => state.goals ? state.goals.every(g => g.have >= g.need) : state.goal > 0 && state.score >= state.goal, blocked = state => !!state.goals && (state.still ? stuck(state) : !state.cells.some(l => loose(l) && l !== POD)), over = state => won(state) || !!state.goals && state.fuel <= 0 || blocked(state); // blocked: Hier hilft auch Mischen nicht mehr, zum Beispiel weil Schleim alles von oben absperrt
  /* Nach jedem Zug vermehrt sich jeder Schleim, der noch da ist: Er verschluckt einen Stein daneben. Liefert die neuen Felder. */
  function creep(state) {
    if (!state.goals || won(state)) return []; const fresh = [];
    for (const c of ALL_CELLS.filter(c => state.cells[c] === SLIME)) {
      const next = sides(c).filter(x => isStone(state.cells[x]) && !state.hay.includes(x)); if (!next.length) continue;
      const to = pick(state, next); state.cells[to] = SLIME; fresh.push(to); for (const g of state.goals) if (g.type === "slime") g.need++;
    }
    return fresh;
  }
  /* Magma sinkt nach jedem Zug ein Feld. Was darunter liegt, schmilzt, auch Eis, Blöcke und Generatoren. Trifft er ein Extra, zündet es und nimmt ihn mit, ganz unten verglüht er. Auf Kraftfeldern, Kapseln und Frostlingen bleibt er liegen.
     Liefert die Schritte für die Anzeige, danach kann wieder etwas zusammenpassen. */
  function sink(state) {
    const {cells} = state; if (!state.goals || won(state) || !cells.includes(MAGMA)) return [];
    const old = [...cells], gone = new Set(), sunk = [], roots = [];
    for (let c = CELLS - 1; c >= 0; c--) {
      if (old[c] !== MAGMA) continue; const to = below(old, c, state.warps); if (to >= 0 && [SHIELD, POD, MAGMA, ...IMPS].includes(old[to])) continue;
      sunk.push({from: c, to}); if (to < 0) { gone.add(c); continue; } if (isExtra(old[to])) roots.push({kind: old[to], cell: to, cells: [], next: []}); else if (old[to] !== null) gone.add(to);
    }
    if (!sunk.length) return []; const chips = [...gone].filter(c => isWall(old[c])).map(cell => ({cell, left: ""})), eaten = state.hay.filter(c => gone.has(c) || sunk.some(m => m.to === c)), points = [...gone].filter(c => old[c] !== MAGMA).length + eaten.length * HAY, swept = sweep(state, old, gone);
    chips.push(...collapseShields(state, gone)); tally(state, old, gone, {eaten, points, swept, chips});
    for (const {from, to} of sunk) if (to >= 0) { cells[from] = null; cells[to] = MAGMA; gone.delete(to); gone.delete(from); } // Von unten nach oben, so überholt keiner den anderen
    const moves = flow(state, gone), at = new Map(moves.map(m => [m.from, m.to])); state.hay = state.hay.filter(c => !eaten.includes(c)).map(c => at.get(c)); for (const r of roots) r.cell = at.get(r.cell);
    return [{factor: 1, groups: [], made: [], blasts: [], lit: 0, eaten, points, moves, sunk, chips, home: [], thaws: [], swept, cells: [...cells], hay: [...state.hay], have: state.goals.map(g => g.have)}, ...resolve(state, roots)];
  }
  /* Der Frostling springt nach jedem Zug. Er tauscht mit einem Stein, und der friert ein. Dabei darf nichts von selbst zusammenpassen. */
  const FREEZE = 10; // Liegen schon so viele im Eis, kommt keiner mehr dazu
  function leap(state) {
    const {cells} = state, leaps = [], here = ALL_CELLS.filter(c => IMPS.includes(cells[c])); if (!here.length || won(state)) return leaps;
    for (const c of here) {
      const l = cells[c], cold = cells.filter(isIce).length < FREEZE;
      for (const to of mingle(state, ALL_CELLS.filter(x => isStone(cells[x]) && !state.hay.includes(x) && Math.abs(row(x) - row(c)) + Math.abs(col(x) - col(c)) > 2))) {
        const stone = cells[to]; cells[to] = l; cells[c] = cold ? stone.toUpperCase() : stone; if (!matches(cells).length) { leaps.push({from: c, to, cold}); break; } cells[to] = stone; cells[c] = l;
      }
    }
    return leaps;
  }
  const no = {ok: false, steps: [], points: 0};
  /* Längste Reihe: die meisten gleichen Steine, die auf einmal zusammen verschwunden sind, und ihre Farbe */
  const measure = (state, steps) => { for (const g of steps.flatMap(s => s.groups)) if (g.cells.length > (state.long || 0)) { state.long = g.cells.length; state.hue = g.color; } };
  /* help: Aufholhilfe im Rennen, abhängig von den Punkten des Zugs */
  function finish(state, steps, help) {
    steps.push(...sink(state)); const base = steps.reduce((n, s) => n + s.points, 0), extra = Math.max(0, Math.floor(help?.(base) || 0)), points = base + extra, chain = steps.length;
    if (state.goal !== 0) state.score += points; state.count++; state.chain = Math.max(state.chain, chain); state.top = Math.max(state.top, points); for (const m of steps.flatMap(s => s.made)) state.forms[FORMS.findIndex(f => f.includes(m.kind))]++; measure(state, steps);
    if (state.goals) state.fuel += refill(steps) - 1;
    grow(state, steps.reduce((n, s) => n + s.moves.filter(m => m.from < 0).length, 0));
    return {ok: true, steps, points, help: extra, chain, leaps: state.goals ? leap(state) : [], spread: creep(state)};
  }
  const exists = c => Number.isInteger(c) && c >= 0 && c < CELLS;
  /* Zwei Extras getauscht: Sie wirken zusammen und stärker. */
  function combine(x, y, cell, partner) {
    const b = {cell, partner, cells: [], next: []}, has = l => x === l || y === l, other = l => x === l ? y : x, bombs = [x, y].filter(l => l === BOMB).length;
    if (has(RAINBOW)) { const o = other(RAINBOW); return o === RAINBOW ? {...b, kind: ALL} : {...b, kind: RAINBOW, turn: o === COL ? ROW : o}; }
    if (has(COMET)) { const o = other(COMET); return o === COMET ? {...b, kind: COMET, count: 3} : {...b, kind: COMET, count: 2, carry: o}; }
    if (has(NOVA)) return {...b, kind: GIANT};
    if (has(LASER)) { const o = other(LASER); return {...b, kind: o === ROW || o === COL ? NOVA : LASERS}; }
    return {...b, kind: [CROSS, WIDE, BLAST][bombs]};
  }
  /* Tauscht zwei Nachbarn. Ohne Extra muss dabei eine Linie oder ein Quadrat entstehen, sonst bleibt alles, wie es war. */
  function play(state, a, b, help) {
    if (over(state) || !exists(a) || !exists(b) || !near(a, b) || !loose(state.cells[a]) || !loose(state.cells[b])) return no;
    const {cells} = state, x = cells[a], y = cells[b], ex = isExtra(x), ey = isExtra(y); let roots = [];
    if (!ex && !ey && x === y) return no;
    cells[a] = y; cells[b] = x; // x liegt jetzt auf b
    const single = (kind, cell, other) => ({kind, cell, cells: [], next: [], ...(kind === RAINBOW && isStone(other) && {color: other})});
    if (ex && ey) roots = [combine(x, y, b, a)]; else if (ex) roots = [single(x, b, y)]; else if (ey) roots = [single(y, a, x)];
    else if (x !== MAGMA && y !== MAGMA && !matches(cells).length) { cells[a] = x; cells[b] = y; return no; }
    state.hay = state.hay.map(c => c === a ? b : c === b ? a : c);
    return finish(state, resolve(state, roots, [b, a]), help);
  }
  /* Zündet ein Extra an Ort und Stelle. Der Pulsar nimmt die häufigste Farbe. */
  function tap(state, cell, help) {
    if (over(state) || !exists(cell) || !isExtra(state.cells[cell])) return no;
    return finish(state, resolve(state, [{kind: state.cells[cell], cell, cells: [], next: []}]), help);
  }
  /* Setzt ein gekauftes Extra an die Stelle eines Steins. Der Stein verschwindet samt Energie und bringt nichts. Das kostet einen Zug wie jeder andere, nur bewegt sich danach nichts. */
  function put(state, cell, kind) {
    if (over(state) || !state.extras || state.still || !exists(cell) || !isStone(state.cells[cell]) || !isExtra(kind)) return false;
    state.cells[cell] = kind; state.hay = state.hay.filter(c => c !== cell); state.bought = (state.bought || 0) + 1; state.count++; if (state.goals) state.fuel--; return true;
  }
  /* Level geschafft: Jeder übrige Treibstoff wird zu einem zufälligen Extra auf einem zufälligen Stein. Je stärker ein Extra, desto seltener kommt es. Gezündet werden sie gleich danach in finale().
     state.spare zählt mit, wie viele es waren. */
  const LUCK = [[ROW, 20], [COL, 20], [COMET, 22], [LASER, 16], [BOMB, 12], [NOVA, 7], [RAINBOW, 3]];
  function salute(state) {
    if (!state.goals || state.still || !won(state) || !state.extras || !state.fuel) return [];
    const gifts = mingle(state, ALL_CELLS.filter(c => isStone(state.cells[c]) && !state.hay.includes(c))).slice(0, state.fuel).map(cell => { let at = random(state) * 100; return {cell, kind: (LUCK.find(([, n]) => (at -= n) < 0) || LUCK[0])[0]}; });
    for (const {cell, kind} of gifts) state.cells[cell] = kind; state.fuel -= gifts.length; state.spare = (state.spare || 0) + gifts.length; return gifts;
  }
  /* Ist das Spiel zu Ende, zünden alle übrigen Extras von selbst und umsonst. Das zählt noch für Punkte und Aufgaben: So kann auf den letzten Drücker noch alles gut werden, oder etwas Energie bringt das Spiel wieder in Gang.
     Neue Extras entstehen dabei nicht, sonst fände es kein Ende. Im Rätsel gibt es keine letzte Chance, dort zündet nur nach dem Sieg etwas. */
  function finale(state) {
    const last = over(state) && (!state.still || won(state)) ? ALL_CELLS.filter(c => isExtra(state.cells[c])) : []; if (!last.length) return no;
    const done = won(state), steps = resolve(state, last.map(cell => ({kind: state.cells[cell], cell, cells: [], next: []})), [], false), points = steps.reduce((n, s) => n + s.points, 0);
    if (state.goal !== 0) state.score += points; measure(state, steps); if (state.goals && !done) state.fuel += refill(steps); if (done) for (const s of steps) s.dry = true; // Nach dem Sieg wird nicht mehr getankt
    grow(state, steps.reduce((n, s) => n + s.moves.filter(m => m.from < 0).length, 0)); return {ok: true, steps, points, help: 0, chain: steps.length, leaps: [], spread: [], done};
  }
  const ready = cells => !matches(cells).length && !stuck({cells});
  /* Mischt, bis nichts von selbst passt und wieder ein Zug möglich ist. Liefert die Herkunft jedes Steins. Gibt es mit diesen Steinen keine Lösung, werden einzelne ersetzt. */
  function shuffle(state) {
    const order = [...ALL_CELLS], own = ALL_CELLS.filter(c => loose(state.cells[c]) && state.cells[c] !== POD); if (!own.length) return order; // Blöcke und Kapseln bleiben liegen
    for (let n = 1; ; n++) {
      for (let i = own.length - 1; i > 0; i--) { const j = Math.floor(random(state) * (i + 1)), a = own[i], b = own[j]; [order[a], order[b]] = [order[b], order[a]]; }
      const cells = order.map(c => state.cells[c]);
      if (ready(cells)) { state.cells = cells; state.hay = state.hay.map(c => order.indexOf(c)); return order; }
      if (n % 400 === 0) { const c = pick(state, ALL_CELLS); if (isStone(state.cells[c])) state.cells[c] = pick(state, COLORS); }
      if (n === 1200) state.cells[pick(state, own)] = BOMB; // Zu wenig Platz für irgendeinen Zug: Dann hilft eine Bombe
    }
  }
  /* plan: ein Level aus makeStage. Es gibt Form, Blöcke, Aufgaben und Treibstoff vor, die Steine kommen aus seed. Passen keine drei Züge hinein, kommt null. plan.gifts: so viele Extras liegen schon bereit. */
  function create(seed, {goal = 500, extras = true, wild = false, plan} = {}) {
    const still = !!plan?.still, state = {level: LEVEL, goal, extras, ...(wild && {wild}), ...(still && {still}), seed: (still ? plan.seed : seed) | 0, cells: Array(CELLS).fill(null), score: 0, count: 0, chain: 0, top: 0, hay: [], hayNew: 0, forms: FORMS.map(() => 0)}, {cells} = state; let tries = 0;
    if (plan) Object.assign(state, {stage: plan.stage, fuel: plan.fuel, tank: plan.fuel, goals: plan.goals.map(g => ({...g, have: 0})), ...(plan.dust?.length && {dust: [...plan.dust]}), ...(plan.warps?.length && {warps: plan.warps}), ...(plan.pull && {pull: plan.pull}), ...(plan.prisms && {prisms: plan.prisms, prismNew: 0}), ...(plan.magmas && {magmas: plan.magmas, magmaNew: 0})});
    do for (const c of ALL_CELLS) { // Beim Austeilen liegt noch nichts zusammen
      if (plan && plan.cells[c] !== null && plan.cells[c] !== FROST) { cells[c] = plan.cells[c] === EMPTY ? null : plan.cells[c]; continue; } const hue = c => cells[c] && melt(cells[c]);
      const taken = [[1, 2, col(c) > 1], [SIZE, 2 * SIZE, row(c) > 1]].filter(([p, q, on]) => on && hue(c - p) === hue(c - q)).map(([p]) => hue(c - p));
      if (row(c) && col(c) && hue(c - 1) === hue(c - SIZE) && hue(c - 1) === hue(c - SIZE - 1)) taken.push(hue(c - 1));
      cells[c] = pick(state, COLORS.filter(l => !taken.includes(l))); if (plan?.cells[c] === FROST) cells[c] = cells[c].toUpperCase();
    } while (!still && options(cells).length < 3 && (!plan || tries++ < 40));
    if (tries > 40) return null;
    for (let i = plan?.prisms || 0, n = 0; i > 0 && n < 200; n++) { const c = pick(state, ALL_CELLS.filter(c => isStone(cells[c]))), old = cells[c]; cells[c] = PRISM; if (matches(cells).length) cells[c] = old; else i--; } // Auch mit Prismen liegt am Anfang noch nichts zusammen
    for (let i = 0; i < (plan?.gifts || 0); i++) cells[pick(state, ALL_CELLS.filter(c => isStone(cells[c])))] = pick(state, [ROW, COL, BOMB, LASER]);
    for (const [most, every] = supply(state); state.hay.length < most;) { state.hayNew = every; grow(state, 0); }
    return state;
  }
  const count = n => Number.isInteger(n) && n >= 0;
  const what = {color: w => COLORS.includes(w), form: w => count(w) && w < FORMS.length, code: (w, need) => typeof w === "string" && w.length === need && [...w].every(l => COLORS.includes(l))};
  const staged = s => count(s.fuel) && count(s.tank) && count(s.stage) && s.goals.length > 0 && s.goals.every(g => Object.hasOwn(GOALS, g?.type) && count(g.need) && count(g.have) && g.have <= g.need && (!what[g.type] || what[g.type](g.what, g.need)));
  /* former: Stände der früheren Fassung ohne Formen, dort darf auch schon ein Quadrat liegen. Danach muss gemischt werden. */
  const valid = (s, former) => !!s && typeof s === "object" && (!s.goals || Array.isArray(s.goals)) && s.level === LEVEL && s.goal >= 0 && typeof s.extras === "boolean" && Number.isInteger(s.seed) && [s.score, s.count, s.chain, s.top, s.hayNew].every(count)
    && Array.isArray(s.hay) && s.hay.length <= supply(s)[0] && new Set(s.hay).size === s.hay.length && s.hay.every(exists) && Array.isArray(s.cells) && s.cells.length === CELLS && s.cells.every(l => isStone(l) || isExtra(l) || !!s.goals && (l === null || l === HOLE || l === POD || l === PRISM || l === MAGMA || isWall(l) || isIce(l) && COLORS.includes(melt(l)))) && (!s.goals || staged(s)) && Array.isArray(s.forms) && s.forms.length === FORMS.length && s.forms.every(count) && [s.long, s.bought, s.gold, s.spare].every(n => n === undefined || count(n)) && (s.wild === undefined || s.wild === true) && (s.dust === undefined || Array.isArray(s.dust) && new Set(s.dust).size === s.dust.length && s.dust.every(exists)) && (s.warps === undefined || Array.isArray(s.warps) && s.warps.every(w => Array.isArray(w) && w.length === 2 && w.every(exists))) && (s.still === undefined || s.still === true) && (s.pull === undefined || [1, 2, 3].includes(s.pull) && !s.warps && !s.magmas) && [s.prisms, s.prismNew, s.magmas, s.magmaNew].every(n => n === undefined || count(n)) && (former || !matches(s.cells).length);
  return {SIZE, LEVEL, COLORS, CELLS, REFILL, refill, ROW, COL, BOMB, RAINBOW, CROSS, WIDE, BLAST, LASERS, GIANT, ALL, COMET, LASER, NOVA, FORMS, HAY, HAY_MAX, HAY_EVERY, MAX_FACTOR, near, isExtra, isStone, isWall, loose, stays, above, below, matches, worth, options, stuck, won, over, blocked, lowest, tilt, play, tap, put, salute, finale, shuffle, create, valid};
};
