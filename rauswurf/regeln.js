"use strict";
/* Die Regeln von Rauswurf: Züge, Rauswerfen und Zugfolge. Ohne Seite, Speicher und Texte.
   Stände mit rule "russian" reichen die öffentlichen Funktionen an Russian (russisch.js) weiter. */
const Rules = (() => {
  const PHASES = ["roll", "rolled", "moved", "over"], TRACK = 40, LAST = 43;
  const whole = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;
  const spots = n => n === 2 ? [0, 2] : [0, 1, 2, 3].slice(0, n);
  const finished = p => p.at.every(a => a >= TRACK);

  /* cast: [{id, name, pet, bot, tint}]. Plätze der Reihe nach, wer beginnt, ist ausgelost. */
  function create(cast, rule) {
    if (rule === "russian") return Russian.create(cast);
    const start = Math.floor(api.random() * cast.length), at = spots(cast.length);
    const seats = cast.map((p, i) => ({id: p.id, name: p.name, pet: p.pet, bot: p.bot || "", auto: false, tint: p.tint, spot: at[i], at: [-1, -1, -1, -1]}));
    return {cast: [...seats.slice(start), ...seats.slice(0, start)], turn: 0, phase: "roll", left: 3, die: 1, n: 0, toss: 0, runs: 0, last: null};
  }

  const russian = g => g.rule === "russian";
  const active = g => russian(g) ? Russian.active(g) : g.cast[g.turn % g.cast.length];
  /* Feld auf dem gemeinsamen Rundweg */
  const field = (p, pos) => (p.spot * 10 + pos) % TRACK;
  const landing = (g, k) => active(g).at[k] < 0 ? 0 : active(g).at[k] + g.die;

  /* Darf der Stein für sich allein ziehen? */
  function reach(at, die, k) {
    const from = at[k];
    if (from < 0) return die === 6 && !at.includes(0);
    const to = from + die;
    /* Im Ziel wird nicht übersprungen */
    return to <= LAST && !at.some(a => a === to || (a >= TRACK && a > from && a < to));
  }

  function moves(g) {
    if (g.phase !== "rolled") return [];
    const at = active(g).at, all = [0, 1, 2, 3].filter(k => reach(at, g.die, k));
    const out = all.filter(k => at[k] < 0);
    if (out.length) return out;
    /* Solange Steine im Haus sind, wird das Startfeld geräumt */
    const clear = at.includes(-1) ? all.filter(k => at[k] === 0) : [];
    return clear.length ? clear : all;
  }

  /* Alle erlaubten Wahlen als {d: Würfel, k: Stein, to: Ziel}; to -1 heißt Freikauf */
  function options(g) {
    return russian(g) ? Russian.options(g) : moves(g).map(k => ({d: 0, k, to: landing(g, k)}));
  }

  /* Genau ein Zug und kein Freikauf */
  function single(g) {
    const list = options(g), at = list.length && active(g).at;
    return list.length > 0 && list.every(o => o.to >= 0 && o.d === list[0].d && at[o.k] === at[list[0].k]);
  }

  /* Fremder Stein auf dem Feld to des Spielers p oder null */
  function struck(g, p, to) {
    if (to >= TRACK) return null;
    const goal = field(p, to);
    for (const q of g.cast) {
      if (q === p) continue;
      const i = q.at.findIndex(a => a >= 0 && a < TRACK && field(q, a) === goal);
      if (i >= 0) return {id: q.id, k: i};
    }
    return null;
  }

  const victim = (g, k) => struck(g, active(g), landing(g, k));

  /* Der Zug, der bei einem Menschen von selbst läuft, weil es nichts zu entscheiden gibt; sonst null */
  const auto = g => russian(g) ? Russian.auto(g) : single(g) ? options(g)[0] : null;
  /* Schlägt diese Wahl wirklich? */
  const strikes = (g, o) => russian(g) ? Russian.strikes(g, o) : o.to >= 0 && !!struck(g, active(g), o.to);
  /* Ziele, die ein Stein mit beiden Würfeln erreicht */
  const sums = g => russian(g) ? Russian.sums(g) : [];

  const turnOf = (g, id, phase) => g.phase === phase && active(g).id === id;

  function roll(g, id) {
    if (russian(g)) return Russian.roll(g, id);
    if (!turnOf(g, id, "roll")) return false;
    g.die = 1 + Math.floor(api.random() * 6);
    g.phase = "rolled";
    g.toss++;
    g.n++;
    return true;
  }

  function go(g, id, k, d) {
    if (russian(g)) return Russian.go(g, id, k, d);
    if (!turnOf(g, id, "rolled") || !moves(g).includes(k)) return false;
    const p = active(g), from = p.at[k], to = landing(g, k), hit = victim(g, k);
    p.at[k] = to;
    if (hit) g.cast.find(q => q.id === hit.id).at[hit.k] = -1;
    g.last = {id, k, from, to, hit};
    g.phase = "moved";
    g.runs++;
    g.n++;
    return true;
  }

  /* Ruht: kein Stein unterwegs und die Zielsteine lückenlos von innen */
  function resting(p) {
    const home = p.at.filter(a => a >= TRACK).length;
    return p.at.every(a => a < 0 || a > LAST - home);
  }

  function pass(g) {
    g.turn++;
    g.phase = "roll";
    g.left = resting(active(g)) ? 3 : 1;
  }

  function again(g, left) {
    g.phase = "roll";
    g.left = left;
  }

  const skip = (g, id) => russian(g) && Russian.skip(g, id);

  function next(g) {
    if (russian(g)) return Russian.next(g);
    if (g.phase === "moved") {
      if (finished(active(g))) g.phase = "over";
      else if (g.die === 6) again(g, 1);
      else pass(g);
    } else if (g.phase === "rolled" && !moves(g).length) {
      if (g.die === 6) again(g, 1);
      else if (g.left > 1) again(g, g.left - 1);
      else pass(g);
    } else return false;
    g.n++;
    return true;
  }

  function ranking(g) {
    const list = g.cast.map(p => ({id: p.id, total: p.at.reduce((a, pos) => a + Math.max(0, pos + 1), 0)})).sort((a, b) => b.total - a.total);
    return list.map(p => ({id: p.id, total: p.total, rank: 1 + list.filter(q => q.total > p.total).length}));
  }

  /* Plätze und Steine beider Regelwerke; low ist die kleinste erlaubte Position, loose ein Stein [Platz, k], der sein Feld teilen darf */
  function seated(g, low, loose) {
    const list = (a, n, ok) => Array.isArray(a) && a.length === n && [...a].every(ok);
    if (!g || !Array.isArray(g.cast) || !whole(g.cast.length, 2, 4)) return false;
    const n = g.cast.length;
    const seat = p => !!p && typeof p.name === "string" && typeof p.pet === "string" && typeof p.bot === "string"
      && (p.bot ? whole(p.id, 10, 13) : whole(p.id, 0, 3)) && typeof p.auto === "boolean"
      && whole(p.tint, 0, 3) && spots(n).includes(p.spot) && list(p.at, 4, a => whole(a, low, LAST));
    if (![...g.cast].every(seat)) return false;
    if (["id", "tint", "spot"].some(key => new Set(g.cast.map(p => p[key])).size !== n)) return false;
    /* Eigene Steine nie auf demselben Feld, fremde auch nicht auf dem Rundweg */
    const taken = new Set();
    for (const [seat, p] of g.cast.entries()) {
      for (const [k, a] of p.at.entries()) {
        if (a < 0 || loose && loose[0] === seat && loose[1] === k) continue;
        const spot = a < TRACK ? field(p, a) : `${p.spot}:${a}`;
        if (taken.has(spot)) return false;
        taken.add(spot);
      }
    }
    return true;
  }

  function check(g) {
    if (!seated(g, -1)) return false;
    if (!PHASES.includes(g.phase) || !whole(g.turn, 0, 1e6) || !whole(g.left, 1, 3) || !whole(g.die, 1, 6)) return false;
    if (!whole(g.n, 0, 1e7) || !whole(g.toss, 0, g.n) || !whole(g.runs, 0, g.toss)) return false;
    const done = g.phase === "moved" || g.phase === "over";
    if (g.cast.some(p => finished(p) && (!done || p !== active(g)))) return false;
    if (g.phase === "over" && !finished(active(g))) return false;
    const last = g.last;
    if (last === null) return !done && g.runs === 0;
    if (!last || g.runs < 1 || !whole(last.k, 0, 3) || !whole(last.from, -1, LAST) || !whole(last.to, 0, LAST)) return false;
    if (last.from < 0 ? last.to !== 0 : !whole(last.to - last.from, 1, 6)) return false;
    const owner = g.cast.find(p => p.id === last.id), hit = last.hit;
    if (!owner || (hit !== null && (!hit || hit.id === last.id || !g.cast.some(p => p.id === hit.id) || !whole(hit.k, 0, 3)))) return false;
    return !done || (owner === active(g) && owner.at[last.k] === last.to);
  }

  /* Strenge Prüfung für gespeicherte und empfangene Stände, wirft nie */
  function valid(g) {
    try {
      if (g?.rule === undefined) return check(g);
      return russian(g) && Russian.valid(g);
    } catch { return false; }
  }

  const api = {
    random: () => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296,
    create, active, moves, options, single, auto, strikes, sums, landing, victim, field, roll, go, skip, next, ranking, valid,
    spots, reach, struck, seated
  };
  return api;
})();
