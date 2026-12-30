"use strict";
/* Der Berater von Würfeln: die genau gerechnete beste Strategie bis zum Spielende. Ohne Seite, Speicher und Texte.
   V(mask, u) sind die erwarteten Punkte, die von hier an noch dazukommen: mask = belegte Felder, u = Summe oben, höchstens 63.
   Die Werte aller Zustände stehen gepackt in strategie.js (erzeugt von werkzeuge/wuerfeln.js). */
const Advice = (() => {
  const FULL = 210, ALL = 462, SIZE = 8192 * 64, STEPS = 20, CLOSE = 0.03, NEED = 63, BONUS = 35;
  let tables = null, table = null, loading = null;

  /* Haltungen: alle 0 bis 5 Würfel als sechs Anzahlen, nach Zahl der Würfel sortiert. Ab FULL sind es volle Würfe. */
  function prepare() {
    if (tables) return tables;
    const holds = [], index = new Map(), key = c => c.reduce((k, n, d) => k + n * 6 ** d, 0);
    const add = (counts, from, left) => {
      if (!left) { index.set(key(counts), holds.length); holds.push(counts); return; }
      for (let d = from; d < 6; d++) add(counts.map((n, k) => n + (k === d)), d, left - 1);
    };
    for (let size = 0; size <= 5; size++) add([0, 0, 0, 0, 0, 0], 0, size);
    const up = holds.slice(0, FULL).map(c => [0, 1, 2, 3, 4, 5].map(d => index.get(key(c) + 6 ** d)));
    const sizes = holds.map(c => c.reduce((a, b) => a + b));
    const subs = holds.map((c, i) => i < FULL ? null : holds.map((s, k) => k).filter(k => holds[k].every((n, d) => n <= c[d])));
    const scores = holds.map((c, i) => {
      if (i < FULL) return null;
      const dice = c.flatMap((n, d) => Array(n).fill(d + 1));
      return Array.from({length: Rules.FIELDS}, (_, f) => Rules.score(dice, f));
    });
    return tables = {holds, index, key, up, sizes, subs, scores};
  }

  /* Die mit den oberen Feldern in hi erreichbaren Summen, aufsteigend */
  function reach(hi) {
    let sums = new Set([0]);
    for (let f = 0; f < 6; f++) {
      if (!(hi & 1 << f)) continue;
      const next = new Set();
      for (const u of sums) for (let k = 0; k <= 5; k++) next.add(Math.min(NEED, u + k * (f + 1)));
      sums = next;
    }
    return [...sums].sort((a, b) => a - b);
  }

  /* Was ein Eintrag von p Punkten in Feld f auf Dauer wert ist */
  function entry(V, mask, u, f, p) {
    const u2 = f < 6 ? Math.min(NEED, u + p) : u;
    return p + (u < NEED && u2 === NEED ? BONUS : 0) + V[(mask | 1 << f) * 64 + u2];
  }

  /* Unter fast gleich guten Haltungen gewinnt die mit mehr gehaltenen Würfeln */
  function choose(list, value) {
    const {sizes} = tables;
    let top = -Infinity, best = -1;
    for (const s of list) top = Math.max(top, value(s));
    for (const s of list) {
      if (value(s) < top - CLOSE) continue;
      if (best < 0 || sizes[s] > sizes[best] || sizes[s] === sizes[best] && value(s) > value(best)) best = s;
    }
    return best;
  }

  const average = (to, up) => {
    for (let i = FULL - 1; i >= 0; i--) {
      let v = 0;
      for (const k of up[i]) v += to[k];
      to[i] = v / 6;
    }
  };

  /* Rechnet einen Zug. end: nach dem letzten Wurf, one und two: noch ein oder zwei Würfe nach dem Halten.
     field: bestes Feld je vollem Wurf, keep: beste Haltung nach dem zweiten Wurf, start: Wert zu Beginn des Zuges. */
  function levels(V, mask, u) {
    const {up, subs, scores} = prepare(), values = V || table;
    const end = new Float64Array(ALL), one = new Float64Array(ALL), two = new Float64Array(ALL);
    const field = new Int8Array(ALL), keep = new Int16Array(ALL), free = [];
    for (let f = 0; f < Rules.FIELDS; f++) if (!(mask & 1 << f)) free.push(f);
    for (let j = FULL; j < ALL; j++) {
      let top = -Infinity;
      for (const f of free) {
        const v = entry(values, mask, u, f, scores[j][f]);
        if (v > top) { top = v; field[j] = f; }
      }
      end[j] = one[j] = top;
    }
    average(one, up);
    for (let j = FULL; j < ALL; j++) {
      let top = -Infinity;
      for (const s of subs[j]) if (one[s] > top) top = one[s];
      two[j] = top;
      keep[j] = choose(subs[j], s => one[s]);
    }
    average(two, up);
    /* Zu Beginn des Zuges kommen drei Würfe: der erste und danach noch zwei */
    const three = new Float64Array(ALL);
    for (let j = FULL; j < ALL; j++) {
      let top = end[j];
      for (const s of subs[j]) if (s !== j && two[s] > top) top = two[s];
      three[j] = top;
    }
    average(three, up);
    return {end, one, two, field, keep, start: three[0]};
  }

  /* Zustand einer Karte */
  function state(card) {
    let mask = 0, u = 0;
    card.forEach((v, f) => {
      if (v === null) return;
      mask |= 1 << f;
      if (f < 6) u += v;
    });
    return {mask, u: Math.min(NEED, u)};
  }

  const counts = dice => dice.reduce((c, d) => { c[d - 1]++; return c; }, [0, 0, 0, 0, 0, 0]);
  const value = (mask, u) => table[mask * 64 + u];

  function goal(card) {
    const {mask, u} = state(card);
    return Rules.sums(card).total + value(mask, u);
  }

  function fields(card, dice) {
    const {mask, u} = state(card);
    const list = card.map((v, field) => ({v, field})).filter(x => x.v === null).map(({field}) => {
      const points = Rules.score(dice, field);
      return {field, points, worth: entry(table, mask, u, field, points)};
    }).sort((a, b) => b.worth - a.worth);
    return list.map(({field, points, worth}) => ({field, points, loss: list[0].worth - worth}));
  }

  /* Wohin der Zug führt, wenn man ab der Haltung hold dem Rat folgt */
  function outlook(turn, hold, left) {
    const {up, scores} = tables, end = new Float64Array(ALL);
    const spread = start => {
      for (let i = 0; i < FULL; i++) if (start[i]) for (const k of up[i]) start[k] += start[i] / 6;
      return start;
    };
    const first = new Float64Array(ALL);
    first[hold] = 1;
    spread(first);
    const again = new Float64Array(ALL);
    for (let j = FULL; j < ALL; j++) {
      if (left < 2 || turn.keep[j] === j) end[j] += first[j];
      else again[turn.keep[j]] += first[j];
    }
    spread(again);
    const found = new Map();
    for (let j = FULL; j < ALL; j++) {
      const chance = end[j] + again[j];
      if (!chance) continue;
      const points = scores[j][turn.field[j]], name = points ? turn.field[j] : null;
      const e = found.get(name) || {field: name, chance: 0, points: 0};
      e.chance += chance;
      e.points += chance * points;
      found.set(name, e);
    }
    return [...found.values()].map(e => ({...e, points: e.points / e.chance})).sort((a, b) => b.chance - a.chance);
  }

  function advise(card, dice, left) {
    const {holds, index, key, subs} = prepare(), {mask, u} = state(card);
    const turn = levels(table, mask, u), roll = index.get(key(counts(dice)));
    /* Alle fünf halten heißt aufhören: Dann zählt der Eintrag, nicht ein weiterer Wurf */
    const worth = s => s === roll ? turn.end[roll] : left > 1 ? turn.two[s] : turn.one[s];
    const best = choose(subs[roll], worth), stop = best === roll;
    let other = -1;
    for (const s of subs[roll]) if (s !== best && (other < 0 || worth(s) > worth(other))) other = s;
    return {
      stop, hold: [...holds[best]],
      chances: stop ? [] : outlook(turn, best, left),
      other: other < 0 ? null : {hold: [...holds[other]], loss: Math.max(0, worth(best) - worth(other))}
    };
  }

  /* 5 × true/false: welche Würfel die Haltung meint. Behaltene zuerst, dann die auf dem Filz. */
  function pick(hold, dice, place) {
    const want = [...hold], out = Array(5).fill(false);
    for (const spot of ["kept", "table", "cup"]) dice.forEach((d, i) => {
      if (place[i] === spot && want[d - 1] > 0) { want[d - 1]--; out[i] = true; }
    });
    return out;
  }

  /* Die Reihenfolge und Schätzung der gepackten Tabelle. q: ganze Zahlen je mask * 64 + u.
     each(i, guess) wird für jeden Zustand gerufen und muss danach q[i] stehen haben. */
  function walk(q, each) {
    for (let hi = 0; hi < 64; hi++) {
      let v = -1;
      for (const u of reach(hi)) {
        for (let lo = 0; lo < 128; lo++) {
          const mask = lo << 6 | hi, less = (lo & lo - 1) << 6 | hi;
          let guess = 0;
          if (v >= 0) guess += q[mask * 64 + v];
          if (lo) guess += q[less * 64 + u] - (v >= 0 ? q[less * 64 + v] : 0);
          each(mask * 64 + u, guess);
        }
        v = u;
      }
    }
  }
  const count = () => { let n = 0; for (let hi = 0; hi < 64; hi++) n += reach(hi).length * 128; return n; };
  const through = (bytes, stream) => new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer();

  async function pack(V) {
    const q = new Int32Array(SIZE), n = count(), raw = new Uint8Array(2 * n);
    for (let i = 0; i < SIZE; i++) q[i] = Math.round(V[i] * STEPS);
    let at = 0;
    walk(q, (i, guess) => {
      const z = q[i] - guess, code = z >= 0 ? 2 * z : -2 * z - 1;
      if (code > 65535) throw new Error("too big");
      raw[at] = code & 255;
      raw[n + at++] = code >> 8;
    });
    const packed = new Uint8Array(await through(raw, new CompressionStream("deflate-raw")));
    let text = "";
    for (let i = 0; i < packed.length; i += 8192) text += String.fromCharCode(...packed.subarray(i, i + 8192));
    return btoa(text);
  }

  /* true, wenn die Tabelle gelesen ist; wirft nie */
  async function unpack(text) {
    try {
      const bytes = Uint8Array.from(atob(text), c => c.charCodeAt(0));
      const raw = new Uint8Array(await through(bytes, new DecompressionStream("deflate-raw"))), n = count();
      if (raw.length !== 2 * n) return false;
      const q = new Int32Array(SIZE);
      let at = 0;
      walk(q, (i, guess) => {
        const code = raw[at] | raw[n + at] << 8;
        at++;
        q[i] = guess + (code & 1 ? -(code + 1) / 2 : code / 2);
      });
      table = Float32Array.from(q, x => x / STEPS);
      return true;
    } catch (e) { return false; }
  }

  function ready() {
    return loading ||= typeof STRATEGY === "string" ? unpack(STRATEGY) : Promise.resolve(false);
  }

  function size() {
    const {holds, subs} = prepare();
    return {holds: holds.length, subs: subs.reduce((a, s) => a + (s ? s.length : 0), 0), states: count()};
  }

  return {ready, get loaded() { return !!table; }, goal, fields, advise, pick, levels, pack, unpack, value, reach, size};
})();
