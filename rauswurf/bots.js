"use strict";
/* Die Bots von Rauswurf: wählen den besten der erlaubten Steine. */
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

  return {pick};
})();
