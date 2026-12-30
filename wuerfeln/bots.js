"use strict";
/* Die Gegner von Würfeln: welche Würfel behalten und wo eintragen. Rechnet genau, ohne Simulation. */
const Bots = (() => {
  /* Üblicher Durchschnitt je Feld */
  const PAR = [2.1, 5.3, 8.6, 12.2, 15.7, 19.2, 21.7, 13.1, 22.6, 29.5, 32.7, 16.9, 22];
  /* Ein Vorrat an Würfeln als Zahl: je Augenzahl eine Stelle zur Basis 6 */
  const POW = [1, 6, 36, 216, 1296, 7776];
  const worth = (dice, f) => {
    const points = Rules.score(dice, f);
    return points - PAR[f] + (f < 6 ? (points - 3 * (f + 1)) * 0.5 : 0);
  };
  const free = card => [...card.keys()].filter(f => card[f] === null);
  const noise = () => Rules.random() * 3;

  /* Die 32 Auswahlen aus fünf Würfeln */
  const picks = dice => [...Array(32).keys()].map(mask => {
    const hold = dice.map((d, i) => !!(mask & 1 << i)), sub = dice.filter((d, i) => hold[i]);
    return {hold, sub, key: sub.reduce((k, d) => k + POW[d - 1], 0)};
  });

  /* Erwartungswert einer Auswahl, wenn am Ende jeder volle Wurf den Wert full(dice, key) hat */
  function expect(full) {
    const seen = new Map();
    const value = (sub, key) => {
      let v = seen.get(key);
      if (v !== undefined) return v;
      if (sub.length === 5) v = full(sub, key);
      else {
        v = 0;
        for (let d = 1; d <= 6; d++) v += value([...sub, d], key + POW[d - 1]) / 6;
      }
      seen.set(key, v);
      return v;
    };
    return value;
  }

  /* 5 × true/false: true wird behalten, alle true heißt aufhören. left: verbleibende Würfe 1 oder 2 */
  function hold(card, dice, left) {
    const open = free(card), done = dice => Math.max(...open.map(f => worth(dice, f)));
    let value = expect(done);
    if (left > 1) {
      const once = value, seen = new Map();
      value = expect((roll, key) => {
        if (!seen.has(key)) seen.set(key, Math.max(...picks(roll).map(p => once(p.sub, p.key))));
        return seen.get(key);
      });
    }
    let best = null, top = -Infinity;
    const tried = new Set();
    for (const p of picks(dice)) {
      if (tried.has(p.key)) continue;
      tried.add(p.key);
      const v = value(p.sub, p.key) + noise();
      if (v > top) { top = v; best = p.hold; }
    }
    return best;
  }

  function field(card, dice) {
    let best = -1, top = -Infinity;
    for (const f of free(card)) {
      const v = worth(dice, f) + noise();
      if (v > top) { top = v; best = f; }
    }
    return best;
  }

  return {hold, field};
})();
