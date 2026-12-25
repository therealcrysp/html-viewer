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
/* Nur in den Leveln des Wegs: HOLE gehört nicht zum Feld, ein leeres Feld ist null. Blöcke haben 1 bis 3 Lagen und halten Steine auf. SLIME wächst, POD ist eine Rettungskapsel, die nach unten muss. */
const HOLE = " ", BLOCKS = ["1", "2", "3"], SLIME = "s", POD = "&";
const createRules = (SIZE, level) => {
  const LEVEL = Object.hasOwn(LEVELS, level) ? level : "mittel", COLORS = [..."abcdefg"].slice(0, LEVELS[LEVEL]), CELLS = SIZE * SIZE;
  /* Extras liegen wie Steine im Feld, haben aber keine Farbe. ROW und COL sind Raketen, sie räumen eine Reihe oder eine Spalte. LASER trifft beide Diagonalen, NOVA alle acht Richtungen. COMET trifft seine vier Nachbarn und fliegt dann zu einem lohnenden Ziel. */
  const ROW = "-", COL = "|", BOMB = "*", RAINBOW = "@", COMET = "%", LASER = "x", NOVA = "$", EXTRAS = [ROW, COL, BOMB, RAINBOW, COMET, LASER, NOVA], isExtra = l => EXTRAS.includes(l), isStone = l => COLORS.includes(l);
  const isWall = l => l === SLIME || BLOCKS.includes(l), loose = l => l === POD || isStone(l) || isExtra(l); // loose: lässt sich tauschen und fällt
  /* Nur im Moment des Zündens: zwei getauschte Extras zusammen */
  const CROSS = "+", WIDE = "#", BLAST = "O", LASERS = "X", GIANT = "N", ALL = "!";
  const HAY = 10, HAY_MAX = 2, HAY_EVERY = 40, MAX_FACTOR = 5, REFILL = 3; // HAY_EVERY: nach so vielen neuen Steinen kommt neue Energie nach. REFILL: so viel Treibstoff bringt eine Energie im Level
  const row = c => c / SIZE | 0, col = c => c % SIZE, ALL_CELLS = Array.from({length: CELLS}, (_, c) => c);
  const near = (a, b) => Math.abs(row(a) - row(b)) + Math.abs(col(a) - col(b)) === 1;

  /* Alle Gruppen: mindestens drei gleiche in einer Linie oder vier im Quadrat. Was sich Steine teilt, gehört zusammen.
     kind: das Extra, das aus der Form entsteht, at: wo es liegen bleibt, am liebsten auf einem der gerade getauschten Felder (focus). */
  function matches(cells, focus = [], extras = true) {
    const groups = [], join = part => {
      const parts = [part];
      for (const g of groups.filter(g => g.some(p => p.cells.some(x => part.cells.includes(x))))) { parts.push(...g); groups.splice(groups.indexOf(g), 1); }
      groups.push(parts);
    };
    const scan = (start, step) => {
      for (let i = 0, n; i < SIZE; i += n) {
        const c = start + i * step; n = 1; if (!isStone(cells[c])) continue;
        while (i + n < SIZE && cells[c + n * step] === cells[c]) n++;
        if (n > 2) join({cells: Array.from({length: n}, (_, k) => c + k * step), across: step === 1, line: true});
      }
    };
    for (let i = 0; i < SIZE; i++) scan(i * SIZE, 1);
    for (let i = 0; i < SIZE; i++) scan(i, SIZE);
    for (let r = 0; r < SIZE - 1; r++) for (let c = r * SIZE; c < r * SIZE + SIZE - 1; c++) if (isStone(cells[c]) && cells[c] === cells[c + 1] && cells[c] === cells[c + SIZE] && cells[c] === cells[c + SIZE + 1]) join({cells: [c, c + 1, c + SIZE, c + SIZE + 1]});
    return groups.map(parts => {
      const all = [...new Set(parts.flatMap(p => p.cells))], {kind, spot} = extras ? shape(parts, all) : {kind: null};
      return {color: cells[all[0]], cells: all, kind, at: kind ? focus.find(c => all.includes(c)) ?? spot : -1};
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

  /* Alle möglichen Züge. Ein Extra lässt sich immer tauschen. cells: die Steine, die zusammenkommen, auf ihren jetzigen Feldern */
  function options(cells) {
    const found = [];
    for (const a of ALL_CELLS) for (const b of [a + 1, a + SIZE]) {
      if (b >= CELLS || !near(a, b) || !loose(cells[a]) || !loose(cells[b])) continue;
      if (isExtra(cells[a]) || isExtra(cells[b])) { found.push({a, b, size: 0, cells: [a, b]}); continue; }
      if (cells[a] === cells[b]) continue;
      const next = [...cells]; next[a] = cells[b]; next[b] = cells[a];
      const hit = matches(next).filter(g => g.cells.includes(a) || g.cells.includes(b));
      if (hit.length) found.push({a, b, size: Math.max(...hit.map(g => g.cells.length)), cells: hit.flatMap(g => g.cells).map(c => c === a ? b : c === b ? a : c)});
    }
    return found;
  }
  const stuck = state => !state.cells.some(isExtra) && !options(state.cells).length;

  const common = (cells, gone) => { // Häufigste Farbe, bei Gleichstand die erste
    const count = COLORS.map(l => cells.filter((x, c) => x === l && !gone.has(c)).length); return COLORS[count.indexOf(Math.max(...count))];
  };
  function area({kind, cell, color}, cells) {
    const dr = c => Math.abs(row(c) - row(cell)), dc = c => Math.abs(col(c) - col(cell));
    const straight = c => !dr(c) || !dc(c), slant = c => Math.abs(dr(c) - dc(c));
    const test = {[ROW]: c => !dr(c), [COL]: c => !dc(c), [CROSS]: straight, [WIDE]: c => dr(c) < 2 || dc(c) < 2, [LASER]: c => !slant(c), [LASERS]: c => slant(c) < 2, [NOVA]: c => straight(c) || !slant(c), [GIANT]: c => dr(c) < 2 || dc(c) < 2 || slant(c) < 2,
      [COMET]: c => dr(c) + dc(c) < 2, [BOMB]: c => dr(c) < 3 && dc(c) < 3, [BLAST]: c => dr(c) < 4 && dc(c) < 4, [RAINBOW]: c => cells[c] === color, [ALL]: () => true}[kind];
    return ALL_CELLS.filter(test);
  }
  /* Ziel eines Kometen: irgendein Block, Schleim, Stein oder Extra. Es wird ausgelost und richtet sich bewusst nicht nach den Aufgaben. */
  function aim(state, gone) { const free = ALL_CELLS.filter(c => !gone.has(c) && (isWall(state.cells[c]) || isStone(state.cells[c]) || isExtra(state.cells[c]))); return free.length ? pick(state, free) : -1; }
  /* Zündet Extras. Getroffene Extras zünden mit. Jedes ist ein Baum: {kind, cell, cells, next}, next enthält die Extras, die es ausgelöst hat.
     turn: Der Regenbogen macht aus allen Steinen der Farbe erst dieses Extra. count: so viele Kometen fliegen los, carry: dieses Extra zündet an ihrem Ziel. */
  function ignite(state, roots, gone) {
    const {cells} = state, queue = [...roots]; for (const b of roots) { gone.add(b.cell); if (b.partner >= 0) gone.add(b.partner); }
    for (const b of queue) {
      if (b.kind === RAINBOW) b.color ??= common(cells, gone);
      const zone = area(b, cells);
      if (b.kind === COMET) { b.targets = []; const taken = new Set([...gone, ...zone]); for (let i = 0; i < (b.count || 1); i++) { const t = aim(state, taken); if (t < 0) break; b.targets.push(t); for (const c of area({kind: COMET, cell: t}, cells)) { taken.add(c); zone.push(c); } } }
      for (const c of zone) {
        if (gone.has(c) || cells[c] === null || cells[c] === HOLE || cells[c] === POD) continue; gone.add(c); // Blöcke zerspringen beim Treffer eines Extras sofort
        if (b.turn) cells[c] = b.turn !== ROW ? b.turn : random(state) < .5 ? ROW : COL;
        if (isExtra(cells[c])) { const n = {kind: cells[c], cell: c, cells: [], next: []}; b.next.push(n); queue.push(n); } else b.cells.push(c);
      }
      if (b.carry) b.cells = b.cells.filter(c => !b.targets.includes(c)); // Dort räumt das mitgebrachte Extra
      if (b.carry) for (const cell of b.targets) { const n = {kind: b.carry, cell, cells: [], next: []}; b.next.push(n); queue.push(n); }
    }
    return queue;
  }
  /* Freies Spiel (state.wild): Neue Steine fallen gern in Schwärmen einer Farbe, dann passt öfter von selbst wieder etwas zusammen. Mit jeder Runde der Kette lässt das nach, damit sie ein Ende findet. */
  const SWARM = .55, CALM = .88;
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
  const above = (cells, c) => { do c -= SIZE; while (c >= 0 && cells[c] === HOLE); return c; }; // Löcher werden überflogen
  const lowest = (cells, c) => { do c += SIZE; while (c < CELLS && cells[c] === HOLE); return c >= CELLS; };
  function flow(state, gone) {
    const {cells} = state, items = new Map(), free = Array(CELLS).fill(0), walls = [];
    for (const c of ALL_CELLS) { if (gone.has(c)) cells[c] = null; else if (loose(cells[c])) items.set(c, {from: c, at: 0, path: []}); else if (isWall(cells[c])) walls.push({from: c, to: c, path: []}); }
    const go = (item, to, rows) => { const start = Math.max(item.at, free[to]); item.at = start + rows; item.path.push({cell: to, start, at: item.at}); items.set(to, item); return start; };
    const step = (a, b) => { const item = items.get(a); items.delete(a); cells[b] = cells[a]; cells[a] = null; free[a] = go(item, b, row(b) - row(a)); };
    for (let again = true; again;) {
      again = false;
      for (let c = CELLS - 1; c >= 0; c--) {
        if (cells[c] !== null) continue; const a = above(cells, c);
        if (a < 0) { cells[c] = pick(state, COLORS); go({from: -1, at: 0, path: []}, c, 1); again = true; } else if (loose(cells[a])) { step(a, c); again = true; }
      }
      if (again) continue;
      for (const c of ALL_CELLS) { // Von oben fällt nichts mehr, jetzt höchstens ein Stein von der Seite
        if (cells[c] !== null) continue;
        const from = [c - SIZE - 1, c - SIZE + 1].filter(x => x >= 0 && Math.abs(col(x) - col(c)) === 1 && loose(cells[x])).sort((x, y) => items.get(x).at - items.get(y).at || (c % 2 ? x - y : y - x))[0];
        if (from !== undefined) { step(from, c); again = true; break; }
      }
    }
    return [...[...items].map(([to, {from, path}]) => ({from, to, path})), ...walls];
  }
  /* Blöcke und Schleim neben abgeräumten Gruppen verlieren je Runde eine Lage */
  function chip(state, groups, lit, gone) {
    const by = new Set([...groups, ...lit.filter(b => b.kind === RAINBOW)].flatMap(x => x.cells)), hit = [];
    for (const c of ALL_CELLS) {
      const l = state.cells[c]; if (!isWall(l) || gone.has(c) || !sides(c).some(x => by.has(x))) continue;
      const left = l === SLIME ? 0 : +l - 1; hit.push({cell: c, left}); if (left) state.cells[c] = String(left); else gone.add(c);
    }
    return hit;
  }
  const bump = (state, type, n, what) => { for (const g of state.goals) if (g.type === type && g.what === what) g.have = Math.min(g.need, g.have + n); };
  /* Zählt, was diese Runde zu den Aufgaben beiträgt. old: das Feld vor der Runde */
  function tally(state, old, gone, {groups, eaten, made, home, points}) {
    const list = [...gone];
    for (const l of COLORS) bump(state, "color", list.filter(c => old[c] === l).length, l);
    bump(state, "block", list.filter(c => BLOCKS.includes(old[c])).length); bump(state, "slime", list.filter(c => old[c] === SLIME).length);
    bump(state, "energy", eaten.length); bump(state, "pod", home.length); bump(state, "score", points);
    for (const m of made) bump(state, "form", 1, FORMS.findIndex(f => f.includes(m.kind)));
    /* Farbcode: Jede Gruppe in der Farbe, die gerade dran ist, rückt ihn um eine Stelle weiter. */
    for (const g of state.goals) if (g.type === "code") for (const open = groups.map(x => x.color); g.have < g.need;) { const i = open.indexOf(g.what[g.have]); if (i < 0) break; open.splice(i, 1); g.have++; }
  }
  /* Freies Spiel: Platzt eine Gruppe direkt neben einem Extra, springt der Funke über und es zündet mit. */
  function sparks(state, groups, roots) {
    if (!state.wild || !groups.length) return []; const taken = new Set(roots.flatMap(b => [b.cell, b.partner]));
    return [...new Set(groups.flatMap(g => g.cells).flatMap(sides))].filter(c => isExtra(state.cells[c]) && !taken.has(c)).map(cell => ({kind: state.cells[cell], cell, cells: [], next: []}));
  }
  /* Räumt ab, bis nichts mehr zusammenpasst. Jede weitere Runde ist ein Glied der Kette und zählt mehr, nur im freien Spiel nicht: Dort sind lange Ketten der Normalfall. Ein Schritt enthält alles, was die Anzeige braucht. */
  function resolve(state, roots = [], focus = [], making = state.extras) {
    const steps = [];
    for (let n = 1; ; n++) {
      const home = state.goals ? ALL_CELLS.filter(c => state.cells[c] === POD && lowest(state.cells, c)) : [];
      const groups = matches(state.cells, n === 1 ? focus : [], making), blasts = [...n === 1 ? roots : [], ...sparks(state, groups, n === 1 ? roots : [])]; if (!groups.length && !blasts.length && !home.length) return steps;
      const old = [...state.cells], factor = state.wild ? 1 : Math.min(n, MAX_FACTOR), gone = new Set(groups.flatMap(g => g.cells)), lit = ignite(state, blasts, gone), chips = state.goals ? chip(state, groups, lit, gone) : []; home.forEach(c => gone.add(c));
      const eaten = state.hay.filter(c => gone.has(c)), boom = lit.reduce((s, b) => s + b.cells.length + (b.turn ? b.next.length : 0), 0), free = state.wild; // Im freien Spiel zählt nur voll, was man selbst zusammengelegt hat, alles Weitere halb
      for (const g of groups) g.points = free && n > 1 ? Math.ceil(g.cells.length / 2) : worth(g.cells.length) * factor;
      const made = groups.filter(g => g.kind).map(({at, kind}) => ({cell: at, kind})), points = groups.reduce((s, g) => s + g.points, 0) + (free ? Math.ceil(boom / 2) : boom * factor) + eaten.length * HAY; if (state.goals) tally(state, old, gone, {groups, eaten, made, home, points});
      for (const m of made) { state.cells[m.cell] = m.kind; gone.delete(m.cell); }
      const moves = (state.goals ? flow : collapse)(state, gone, n), to = new Map(moves.map(m => [m.from, m.to]));
      state.hay = state.hay.filter(c => !eaten.includes(c)).map(c => to.get(c));
      steps.push({factor, groups, made, blasts, lit: lit.length, eaten, points, moves, cells: [...state.cells], hay: [...state.hay], ...(state.goals && {chips, home, slimed: [...gone].some(c => old[c] === SLIME), have: state.goals.map(g => g.have)})});
    }
  }
  /* Energie: Manche Steine tragen etwas, das beim Abräumen HAY Punkte extra bringt. Es fällt mit seinem Stein mit.
     In Leveln ist Energie auch Treibstoff: Jeder Zug verbraucht 1, jede Energie bringt REFILL zurück. Wie viele Züge man hat, steht also nicht fest. */
  const supply = ({goals}) => !goals ? [HAY_MAX, HAY_EVERY] : goals.some(g => g.type === "energy") ? [4, 28] : [1, 32]; // Höchstens so viele, eine neue nach so vielen Steinen
  const refill = steps => REFILL * steps.reduce((n, s) => n + s.eaten.length, 0); // So viel Treibstoff kommt dabei zurück
  function grow(state, fresh) {
    const [most, every] = supply(state); if (!most) return;
    state.hayNew = state.hay.length >= most ? 0 : state.hayNew + fresh;
    if (state.hayNew < every) return;
    const free = ALL_CELLS.filter(c => isStone(state.cells[c]) && !state.hay.includes(c)); if (free.length) state.hay.push(pick(state, free)); state.hayNew = 0;
  }
  const FORMS = [[COMET], [ROW, COL], [BOMB], [LASER], [RAINBOW], [NOVA]]; // Reihenfolge der Formen in state.forms
  const won = state => state.goals ? state.goals.every(g => g.have >= g.need) : state.score >= state.goal, over = state => won(state) || !!state.goals && state.fuel <= 0;
  /* Wurde in einem Zug kein Schleim getroffen, verschluckt er einen Stein daneben. */
  function creep(state, steps) {
    if (!state.goals || won(state) || !state.cells.includes(SLIME) || steps.some(s => s.slimed)) return -1;
    const next = ALL_CELLS.filter(c => isStone(state.cells[c]) && !state.hay.includes(c) && sides(c).some(x => state.cells[x] === SLIME)); if (!next.length) return -1;
    const c = pick(state, next); state.cells[c] = SLIME; for (const g of state.goals) if (g.type === "slime") g.need++; return c;
  }
  const no = {ok: false, steps: [], points: 0};
  /* Längste Reihe: die meisten gleichen Steine, die auf einmal zusammen verschwunden sind, und ihre Farbe */
  const measure = (state, steps) => { for (const g of steps.flatMap(s => s.groups)) if (g.cells.length > (state.long || 0)) { state.long = g.cells.length; state.hue = g.color; } };
  /* help: Aufholhilfe im Rennen, abhängig von den Punkten des Zugs */
  function finish(state, steps, help) {
    const base = steps.reduce((n, s) => n + s.points, 0), extra = Math.max(0, Math.floor(help?.(base) || 0)), points = base + extra, chain = steps.length;
    state.score += points; state.count++; state.chain = Math.max(state.chain, chain); state.top = Math.max(state.top, points); for (const m of steps.flatMap(s => s.made)) state.forms[FORMS.findIndex(f => f.includes(m.kind))]++; measure(state, steps);
    if (state.goals) state.fuel += refill(steps) - 1;
    grow(state, steps.reduce((n, s) => n + s.moves.filter(m => m.from < 0).length, 0));
    return {ok: true, steps, points, help: extra, chain, spread: creep(state, steps)};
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
    else if (!matches(cells).length) { cells[a] = x; cells[b] = y; return no; }
    state.hay = state.hay.map(c => c === a ? b : c === b ? a : c);
    return finish(state, resolve(state, roots, [b, a]), help);
  }
  /* Zündet ein Extra an Ort und Stelle. Der Regenbogen nimmt die häufigste Farbe. */
  function tap(state, cell, help) {
    if (over(state) || !exists(cell) || !isExtra(state.cells[cell])) return no;
    return finish(state, resolve(state, [{kind: state.cells[cell], cell, cells: [], next: []}]), help);
  }
  /* Setzt ein gekauftes Extra an die Stelle eines Steins. Der Stein verschwindet samt Energie und bringt nichts. Das kostet keinen Zug. */
  function put(state, cell, kind) {
    if (over(state) || !state.extras || !exists(cell) || !isStone(state.cells[cell]) || !isExtra(kind)) return false;
    state.cells[cell] = kind; state.hay = state.hay.filter(c => c !== cell); state.bought = (state.bought || 0) + 1; return true;
  }
  /* Level geschafft: Jeder übrige Treibstoff wird zu einem zufälligen Extra auf einem zufälligen Stein. Je stärker ein Extra, desto seltener kommt es. Gezündet werden sie gleich danach in finale().
     state.spare zählt mit, wie viele es waren. */
  const LUCK = [[ROW, 20], [COL, 20], [COMET, 22], [LASER, 16], [BOMB, 12], [NOVA, 7], [RAINBOW, 3]];
  function salute(state) {
    if (!state.goals || !won(state) || !state.extras || !state.fuel) return [];
    const gifts = mingle(state, ALL_CELLS.filter(c => isStone(state.cells[c]) && !state.hay.includes(c))).slice(0, state.fuel).map(cell => { let at = random(state) * 100; return {cell, kind: (LUCK.find(([, n]) => (at -= n) < 0) || LUCK[0])[0]}; });
    for (const {cell, kind} of gifts) state.cells[cell] = kind; state.fuel -= gifts.length; state.spare = (state.spare || 0) + gifts.length; return gifts;
  }
  /* Ist das Spiel zu Ende, zünden alle übrigen Extras von selbst und umsonst. Das zählt noch für Punkte und Aufgaben: So kann auf den letzten Drücker noch alles gut werden, oder etwas Energie bringt das Spiel wieder in Gang.
     Neue Extras entstehen dabei nicht, sonst fände es kein Ende. */
  function finale(state) {
    const last = over(state) ? ALL_CELLS.filter(c => isExtra(state.cells[c])) : []; if (!last.length) return no;
    const done = won(state), steps = resolve(state, last.map(cell => ({kind: state.cells[cell], cell, cells: [], next: []})), [], false), points = steps.reduce((n, s) => n + s.points, 0);
    state.score += points; measure(state, steps); if (state.goals && !done) state.fuel += refill(steps); if (done) for (const s of steps) s.dry = true; // Nach dem Sieg wird nicht mehr getankt
    grow(state, steps.reduce((n, s) => n + s.moves.filter(m => m.from < 0).length, 0)); return {ok: true, steps, points, help: 0, chain: steps.length, spread: -1, done};
  }
  const ready = cells => !matches(cells).length && !stuck({cells});
  /* Mischt, bis nichts von selbst passt und wieder ein Zug möglich ist. Liefert die Herkunft jedes Steins. Gibt es mit diesen Steinen keine Lösung, werden einzelne ersetzt. */
  function shuffle(state) {
    const order = [...ALL_CELLS], own = ALL_CELLS.filter(c => isStone(state.cells[c]) || isExtra(state.cells[c])); if (!own.length) return order; // Blöcke und Kapseln bleiben liegen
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
    const state = {level: LEVEL, goal, extras, ...(wild && {wild}), seed: seed | 0, cells: Array(CELLS).fill(null), score: 0, count: 0, chain: 0, top: 0, hay: [], hayNew: 0, forms: FORMS.map(() => 0)}, {cells} = state; let tries = 0;
    if (plan) Object.assign(state, {stage: plan.stage, fuel: plan.fuel, tank: plan.fuel, goals: plan.goals.map(g => ({...g, have: 0}))});
    do for (const c of ALL_CELLS) { // Beim Austeilen liegt noch nichts zusammen
      if (plan && plan.cells[c] !== null) { cells[c] = plan.cells[c]; continue; }
      const taken = [[1, 2, col(c) > 1], [SIZE, 2 * SIZE, row(c) > 1]].filter(([p, q, on]) => on && cells[c - p] === cells[c - q]).map(([p]) => cells[c - p]);
      if (row(c) && col(c) && cells[c - 1] === cells[c - SIZE] && cells[c - 1] === cells[c - SIZE - 1]) taken.push(cells[c - 1]);
      cells[c] = pick(state, COLORS.filter(l => !taken.includes(l)));
    } while (options(cells).length < 3 && (!plan || tries++ < 40));
    if (tries > 40) return null;
    for (let i = 0; i < (plan?.gifts || 0); i++) cells[pick(state, ALL_CELLS.filter(c => isStone(cells[c])))] = pick(state, [ROW, COL, BOMB, LASER]);
    for (const [most, every] = supply(state); state.hay.length < most;) { state.hayNew = every; grow(state, 0); }
    return state;
  }
  const count = n => Number.isInteger(n) && n >= 0;
  const what = {color: w => COLORS.includes(w), form: w => count(w) && w < FORMS.length, code: (w, need) => typeof w === "string" && w.length === need && [...w].every(l => COLORS.includes(l))};
  const staged = s => count(s.fuel) && count(s.tank) && count(s.stage) && s.goals.length > 0 && s.goals.every(g => Object.hasOwn(GOALS, g?.type) && count(g.need) && count(g.have) && g.have <= g.need && (!what[g.type] || what[g.type](g.what, g.need)));
  /* former: Stände der früheren Fassung ohne Formen, dort darf auch schon ein Quadrat liegen. Danach muss gemischt werden. */
  const valid = (s, former) => !!s && typeof s === "object" && (!s.goals || Array.isArray(s.goals)) && s.level === LEVEL && s.goal > 0 && typeof s.extras === "boolean" && Number.isInteger(s.seed) && [s.score, s.count, s.chain, s.top, s.hayNew].every(count)
    && Array.isArray(s.hay) && s.hay.length <= supply(s)[0] && new Set(s.hay).size === s.hay.length && s.hay.every(exists) && Array.isArray(s.cells) && s.cells.length === CELLS && s.cells.every(l => isStone(l) || isExtra(l) || !!s.goals && (l === null || l === HOLE || l === POD || isWall(l))) && (!s.goals || staged(s)) && Array.isArray(s.forms) && s.forms.length === FORMS.length && s.forms.every(count) && [s.long, s.bought, s.gold, s.spare].every(n => n === undefined || count(n)) && (s.wild === undefined || s.wild === true) && (former || !matches(s.cells).length);
  return {SIZE, LEVEL, COLORS, CELLS, REFILL, refill, ROW, COL, BOMB, RAINBOW, CROSS, WIDE, BLAST, LASERS, GIANT, ALL, COMET, LASER, NOVA, FORMS, HAY, HAY_MAX, HAY_EVERY, MAX_FACTOR, near, isExtra, isStone, isWall, loose, matches, worth, options, stuck, won, over, lowest, play, tap, put, salute, finale, shuffle, create, valid};
};
