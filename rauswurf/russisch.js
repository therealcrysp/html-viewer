"use strict";
/* Das Regelwerk „Russisch“: zwei Würfel, Anfangswurf, Gefangene und Freikaufen. Ohne Seite, Speicher und Texte. */
const Russian = (() => {
  const PHASES = ["roll", "rolled", "moved", "over"], TRACK = 40, LAST = 43;
  const whole = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;
  const finished = p => p.at.every(a => a >= TRACK);
  const die = () => 1 + Math.floor(Rules.random() * 6);

  function create(cast) {
    const at = Rules.spots(cast.length);
    const seats = cast.map((p, i) => ({id: p.id, name: p.name, pet: p.pet, bot: p.bot || "", auto: false, tint: p.tint, spot: at[i], at: [-1, -1, -1, -1]}));
    return {rule: "russian", cast: seats, turn: 0, first: 0, phase: "roll", dice: [1, 1], used: [false, false],
      eyes: seats.map(() => 0), gift: null, n: 0, toss: 0, runs: 0, last: null};
  }

  /* Wer gerade handeln muss: Empfänger der 6, Werfer im Anfangswurf, sonst wer am Zug ist */
  function active(g) {
    if (g.gift) return g.cast.find(p => p.id === g.gift.id);
    if (g.eyes) return g.cast[g.phase === "roll" ? g.eyes.indexOf(0) : g.eyes.findLastIndex(v => v > 0)];
    return g.cast[(g.first + g.turn) % g.cast.length];
  }

  /* Eigene Steine, die mit dieser Zahl ziehen dürfen; Gefangene nie */
  function steps(at, value) {
    const all = [0, 1, 2, 3].filter(k => at[k] >= -1 && Rules.reach(at, value, k));
    /* Solange Steine im Haus sind, wird das Startfeld geräumt */
    const clear = at.includes(-1) ? all.filter(k => at[k] === 0) : [];
    return clear.length ? clear : all;
  }

  const target = (at, k, value) => at[k] < 0 ? 0 : at[k] + value;
  const after = (at, k, value) => at.map((a, i) => i === k ? target(at, k, value) : a);
  const held = at => [0, 1, 2, 3].filter(k => at[k] < -1);

  /* Wie viele der freien Würfel lassen sich höchstens durch Züge nutzen? */
  const best = (at, values) => Math.max(0, ...values.flatMap((value, i) =>
    steps(at, value).map(k => 1 + best(after(at, k, value), values.filter((v, j) => j !== i)))));

  function options(g) {
    if (g.phase !== "rolled" || g.eyes) return [];
    const at = active(g).at;
    const move = (d, value) => k => ({d, k, to: target(at, k, value)});
    const buy = d => k => ({d, k, to: -1});
    if (g.gift) return [...steps(at, 6).map(move(g.gift.d, 6)), ...held(at).map(buy(g.gift.d))];
    const free = [0, 1].filter(d => !g.used[d]), most = best(at, free.map(d => g.dice[d]));
    const same = free.length === 2 && g.dice[0] === g.dice[1];
    return (same ? [0] : free).flatMap(d => {
      const value = g.dice[d], rest = free.filter(other => other !== d).map(other => g.dice[other]);
      const list = steps(at, value).filter(k => 1 + best(after(at, k, value), rest) === most).map(move(d, value));
      return value === 6 ? [...list, ...held(at).map(buy(d))] : list;
    });
  }

  const turnOf = (g, id, phase) => g.phase === phase && active(g).id === id;

  function roll(g, id) {
    if (!turnOf(g, id, "roll")) return false;
    if (g.eyes) {
      const seat = g.cast.indexOf(active(g));
      g.dice[0] = die();
      g.eyes[seat] = g.dice[0];
    } else {
      g.dice = [die(), die()];
      g.used = [false, false];
    }
    g.phase = "rolled";
    g.toss++;
    g.n++;
    return true;
  }

  function go(g, id, k, d) {
    if (!turnOf(g, id, "rolled")) return false;
    const choice = options(g).find(o => o.k === k && o.d === d);
    if (!choice) return false;
    const p = active(g), from = p.at[k], to = choice.to, hit = to < 0 ? null : Rules.struck(g, p, to);
    p.at[k] = to;
    /* Der getroffene Stein wird Gefangener des Schlagenden */
    if (hit) g.cast.find(q => q.id === hit.id).at[hit.k] = -2 - g.cast.indexOf(p);
    if (!g.gift) g.used[d] = true;
    g.last = {id, k, d, from, to, hit};
    g.phase = "moved";
    g.runs++;
    g.n++;
    return true;
  }

  function pass(g) {
    g.gift = null;
    g.turn++;
    g.phase = "roll";
    g.used = [false, false];
  }

  /* Die erhaltene 6 ist erledigt: mit dem Restwürfel weiter, sonst Zugende */
  function onward(g) {
    g.gift = null;
    if (g.used.includes(false)) g.phase = "rolled";
    else pass(g);
  }

  /* Anfangswurf auswerten: Bei Gleichstand werfen nur die Höchsten erneut */
  function opening(g) {
    g.phase = "roll";
    if (g.eyes.includes(0)) return;
    const top = Math.max(...g.eyes);
    if (g.eyes.indexOf(top) === g.eyes.lastIndexOf(top)) {
      g.first = g.eyes.indexOf(top);
      g.eyes = null;
    } else g.eyes = g.eyes.map(v => v === top ? 0 : -1);
  }

  function next(g) {
    if (g.phase === "moved") {
      const last = g.last;
      if (finished(g.cast.find(p => p.id === last.id))) g.phase = "over";
      else if (last.from < -1) {
        g.gift = {id: g.cast[-2 - last.from].id, d: last.d};
        g.phase = "rolled";
      } else onward(g);
    } else if (g.phase === "rolled" && !options(g).length) {
      if (g.eyes) opening(g);
      else if (g.gift) onward(g);
      else pass(g);
    } else return false;
    g.n++;
    return true;
  }

  /* Verzichten geht nur, wenn allein das Freikaufen möglich ist */
  function skip(g, id) {
    if (!turnOf(g, id, "rolled")) return false;
    const list = options(g);
    if (!list.length || list.some(o => o.to >= 0)) return false;
    if (g.gift) onward(g);
    else pass(g);
    g.n++;
    return true;
  }

  function valid(g) {
    const list = (a, n, ok) => Array.isArray(a) && a.length === n && [...a].every(ok);
    if (!Rules.seated(g, -5)) return false;
    const n = g.cast.length;
    /* Gefangen nur bei einem anderen, vorhandenen Platz */
    const captor = (a, seat) => a >= -1 || (-2 - a < n && -2 - a !== seat);
    if (!g.cast.every((p, seat) => p.at.every(a => captor(a, seat)))) return false;
    if (!PHASES.includes(g.phase) || !whole(g.turn, 0, 1e6) || !whole(g.first, 0, n - 1)) return false;
    if (!list(g.dice, 2, v => whole(v, 1, 6)) || !list(g.used, 2, v => typeof v === "boolean")) return false;
    if (!whole(g.n, 0, 1e7) || !whole(g.toss, 0, g.n) || !whole(g.runs, 0, g.n)) return false;
    const done = g.phase === "moved" || g.phase === "over", eyes = g.eyes, gift = g.gift, last = g.last;
    if (eyes !== null) {
      if (!list(eyes, n, v => whole(v, -1, 6)) || g.turn !== 0 || g.runs !== 0 || last !== null || gift !== null) return false;
      if (!g.cast.every(p => p.at.every(a => a === -1)) || eyes.filter(v => v !== -1).length < 2) return false;
      if (g.phase === "roll" ? !eyes.includes(0) : g.phase !== "rolled" || !eyes.some(v => v > 0)) return false;
    }
    if (gift !== null && (!gift || !g.cast.some(p => p.id === gift.id) || !whole(gift.d, 0, 1)
      || g.dice[gift.d] !== 6 || !g.used[gift.d] || g.phase === "roll")) return false;
    if (g.phase === "roll" && g.used.includes(true)) return false;
    if (g.phase === "rolled" && !gift && !eyes && !g.used.includes(false)) return false;
    if (g.cast.some(p => finished(p) && (!done || p.id !== last?.id))) return false;
    if (g.phase === "over" && !finished(active(g))) return false;
    if (last === null) return !done && g.runs === 0;
    if (!last || g.runs < 1 || !whole(last.k, 0, 3) || !whole(last.d, 0, 1) || !whole(last.from, -5, LAST) || !whole(last.to, -1, LAST)) return false;
    const seat = g.cast.findIndex(p => p.id === last.id), hit = last.hit;
    if (seat < 0) return false;
    if (last.from < -1) {
      if (!captor(last.from, seat) || last.to !== -1 || hit !== null) return false;
    } else if (last.from === -1 ? last.to !== 0 : !whole(last.to - last.from, 1, 6)) return false;
    if (hit !== null && (!hit || hit.id === last.id || !g.cast.some(p => p.id === hit.id) || !whole(hit.k, 0, 3))) return false;
    return !done || (g.cast[seat] === active(g) && g.cast[seat].at[last.k] === last.to);
  }

  return {create, active, steps, options, roll, go, next, skip, valid};
})();
