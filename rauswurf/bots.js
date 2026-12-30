"use strict";
/* Die Bots von Rauswurf: wählen die beste der erlaubten Möglichkeiten. */
const Bots = (() => {
  /* Abstand auf dem Rundweg, von a nach vorn bis b */
  const gap = (a, b) => (b - a + 40) % 40;
  const onTrack = pos => pos >= 0 && pos < 40;

  /* Wie bedroht ist ein eigener Stein auf pos, 0..1; gone ist der gerade geschlagene Stein */
  function danger(g, p, pos, gone) {
    if (!onTrack(pos)) return 0;
    const spot = Rules.field(p, pos);
    let count = 0;
    for (const q of g.cast) {
      if (q === p) continue;
      q.at.forEach((a, k) => {
        if (!onTrack(a) || (gone && gone.id === q.id && gone.k === k)) return;
        const d = gap(Rules.field(q, a), spot);
        if (d >= 1 && d <= 6 && a + d < 40) count++;
      });
      if (spot === Rules.field(q, 0) && q.at.includes(-1)) count++;
    }
    return Math.min(1, count / 6);
  }

  function value(g, k) {
    const p = Rules.active(g), a = p.at[k], b = Rules.landing(g, k), hit = Rules.victim(g, k);
    let v = b;
    if (hit) v += 30 + g.cast.find(q => q.id === hit.id).at[hit.k];
    if (a >= 40) v -= 5;
    else if (a >= 0 && b >= 40) v += 20;
    v += danger(g, p, a) * (4 * a + 10) - danger(g, p, b, hit) * (4 * b + 10);
    if (onTrack(b)) {
      for (const q of g.cast) {
        if (q === p) continue;
        q.at.forEach((pos, i) => {
          if (!onTrack(pos) || (hit && hit.id === q.id && hit.k === i)) return;
          const d = gap(Rules.field(p, b), Rules.field(q, pos));
          if (d >= 1 && d <= 6 && b + d < 40) v += 3 * (pos + 10) / 40;
        });
      }
    }
    return v + Rules.random();
  }

  function pick(g) {
    let best = null, top = -Infinity;
    for (const k of Rules.moves(g)) {
      const v = value(g, k);
      if (v > top) [best, top] = [k, v];
    }
    return best;
  }

  /* Russisch: Wert eines Steins je nach Lage */
  const worth = a => a < -1 ? -30 : a < 0 ? 0 : a < 40 ? 20 + a : 35 + a;

  /* Trefferchance mit zwei Würfeln */
  function threat(g, p, pos) {
    const spot = Rules.field(p, pos);
    let sum = 0;
    for (const q of g.cast) {
      if (q === p) continue;
      for (const a of q.at) {
        if (!onTrack(a)) continue;
        const d = gap(Rules.field(q, a), spot);
        if (d >= 1 && d <= 12 && a + d < 40) sum += (d <= 6 ? 10 + d : 13 - d) / 36;
      }
      if (spot === Rules.field(q, 0) && q.at.includes(-1)) sum += 11 / 36;
    }
    return Math.min(1, sum);
  }

  /* Die Lage aus Sicht von Platz seat; before ist die Lage davor, für frisch Gefangene */
  function rate(g, seat, before) {
    const me = g.cast[seat];
    let v = me.at.every(a => a >= 40) ? 1000 : 0;
    g.cast.forEach((p, i) => p.at.forEach((a, k) => {
      if (p === me) v += worth(a) - (onTrack(a) ? threat(g, p, a) * (50 + a) : 0);
      else {
        v -= worth(a) / (g.cast.length - 1);
        if (a === -2 - seat && before.cast[i].at[k] !== a) v += 20;
      }
    }));
    return v;
  }

  function after(g, o) {
    const copy = Russian.clone(g);
    Rules.go(copy, Rules.active(g).id, o.k, o.d);
    /* Galt zuerst ein offener Schlag, folgt die gewählte Tat */
    if (copy.then) Rules.next(copy);
    return copy;
  }

  /* Die Lage, wenn der Stein mit offenem Schlag stehen bleibt */
  function stay(g) {
    const copy = Russian.clone(g);
    if ((copy.open ?? null) !== null) Russian.strike(copy);
    return copy;
  }

  /* Was gewinnt der Fänger mit seiner besten 6? Nur seine Züge zählen */
  function reply(g, seat) {
    const start = rate(g, seat, g);
    let top = 0;
    for (const k of Russian.steps(g.cast[seat].at, 6)) {
      const copy = Russian.clone(g), p = copy.cast[seat], to = p.at[k] < 0 ? 0 : p.at[k] + 6, hit = Rules.struck(copy, p, to);
      p.at[k] = to;
      if (hit) copy.cast.find(q => q.id === hit.id).at[hit.k] = -2 - seat;
      top = Math.max(top, rate(copy, seat, g) - start);
    }
    return top;
  }

  /* Wert einer Möglichkeit samt der besten eigenen Fortsetzung mit dem Restwürfel */
  function weigh(g, o) {
    const seat = g.cast.indexOf(Rules.active(g)), from = g.cast[seat].at[o.k], first = after(g, o);
    const cost = from < -1 ? reply(first, -2 - from) : 0;
    let v = rate(stay(first), seat, g);
    if (!g.gift && first.used.includes(false) && !first.cast[seat].at.every(a => a >= 40)) {
      first.phase = "rolled";
      const rest = Rules.options(first);
      if (rest.length) {
        const values = rest.map(next => rate(after(first, next), seat, g));
        /* Ein bloßer Freikauf ist keine Pflicht */
        if (rest.every(next => next.to < 0)) values.push(v);
        v = Math.max(...values);
      }
    }
    return v - cost;
  }

  /* {k, d} der besten Möglichkeit oder null: nichts zu tun oder verzichten */
  function choose(g) {
    if (g.rule !== "russian") {
      const k = pick(g);
      return k === null ? null : {d: 0, k};
    }
    const list = Rules.options(g);
    let best = null, top = -Infinity, raw = 0;
    for (const o of list) {
      const value = weigh(g, o), v = value + Rules.random();
      if (v > top) [best, top, raw] = [o, v, value];
    }
    if (!best) return null;
    if (list.every(o => o.to < 0) && raw <= rate(stay(g), g.cast.indexOf(Rules.active(g)), g)) return null;
    return {k: best.k, d: best.d};
  }

  return {pick, choose};
})();
