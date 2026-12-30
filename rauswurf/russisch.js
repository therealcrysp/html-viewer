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
      eyes: seats.map(() => 0), gift: null, open: null, then: null, n: 0, toss: 0, runs: 0, last: null};
  }

  /* Wer am Zug ist, auch während ein anderer die erhaltene 6 nutzt */
  const turner = g => g.cast[(g.first + g.turn) % g.cast.length];
  const clone = g => ({...g, cast: g.cast.map(p => ({...p, at: [...p.at]})), dice: [...g.dice], used: [...g.used]});

  /* Wer gerade handeln muss: Empfänger der 6, Werfer im Anfangswurf, sonst wer am Zug ist */
  function active(g) {
    if (g.gift) return g.cast.find(p => p.id === g.gift.id);
    if (g.eyes) return g.cast[g.phase === "roll" ? g.eyes.indexOf(0) : g.eyes.findLastIndex(v => v > 0)];
    return turner(g);
  }

  /* Eigene Steine, die mit dieser Zahl ziehen dürfen; Gefangene nie. rest: die danach noch freien Zahlen.
     Auf einen eigenen Stein darf nur, wer mit dem Rest gleich weiterzieht, wie mit der Summe. */
  function steps(at, value, rest = []) {
    const all = [0, 1, 2, 3].filter(k => at[k] >= -1 && Rules.reach(at, value, k));
    /* Solange Steine im Haus sind, wird das Startfeld geräumt */
    const clear = at.includes(-1) ? all.filter(k => at[k] === 0) : [];
    if (clear.length) return clear;
    const through = [0, 1, 2, 3].filter(k => doubled(at, k, value) && rest.some(v => steps(after(at, k, value), v).includes(k)));
    return [...all, ...through].sort();
  }

  /* Käme der Stein auf dem Rundweg auf einen eigenen? Aus dem Haus geht es weiterhin nur auf ein freies Startfeld. */
  const doubled = (at, k, value) => at[k] >= 0 && target(at, k, value) < TRACK && at.some((a, i) => i !== k && a === target(at, k, value));

  const target = (at, k, value) => at[k] < 0 ? 0 : at[k] + value;
  const after = (at, k, value) => at.map((a, i) => i === k ? target(at, k, value) : a);
  const held = at => [0, 1, 2, 3].filter(k => at[k] < -1);

  /* Wie viele der freien Würfel lassen sich höchstens durch Züge nutzen? */
  const best = (at, values) => Math.max(0, ...values.flatMap((value, i) => {
    const rest = values.filter((v, j) => j !== i);
    return steps(at, value, rest).map(k => 1 + best(after(at, k, value), rest));
  }));

  function options(g) {
    if (g.phase !== "rolled" || g.eyes) return [];
    const at = active(g).at;
    const move = (d, value) => k => ({d, k, to: target(at, k, value)});
    const buy = d => k => ({d, k, to: -1});
    if (g.gift) return [...steps(at, 6).map(move(g.gift.d, 6)), ...held(at).map(buy(g.gift.d))];
    const free = [0, 1].filter(d => !g.used[d]), most = best(at, free.map(d => g.dice[d]));
    /* Steht der Stein noch auf einem eigenen, muss er weiter */
    const open = g.open ?? null, stuck = open !== null && at.filter(a => a === at[open]).length > 1;
    const same = free.length === 2 && g.dice[0] === g.dice[1];
    return (same ? [0] : free).flatMap(d => {
      const value = g.dice[d], rest = free.filter(other => other !== d).map(other => g.dice[other]);
      if (stuck) return steps(at, value).includes(open) ? [move(d, value)(open)] : [];
      const list = steps(at, value, rest).filter(k => 1 + best(after(at, k, value), rest) === most).map(move(d, value));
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

  /* Der getroffene Stein wird Gefangener des Schlagenden */
  const capture = (g, p, hit) => { if (hit) g.cast.find(q => q.id === hit.id).at[hit.k] = -2 - g.cast.indexOf(p); };

  /* Der offene Schlag gilt jetzt, als eigener Schritt, damit man ihn sieht */
  function strike(g) {
    const p = turner(g), k = g.open, at = p.at[k], hit = Rules.struck(g, p, at);
    g.open = null;
    if (!hit) return false;
    capture(g, p, hit);
    g.last = {id: p.id, k, d: g.used.indexOf(true), from: at, to: at, hit};
    g.phase = "moved";
    g.runs++;
    return true;
  }

  function go(g, id, k, d) {
    if (!turnOf(g, id, "rolled")) return false;
    const choice = options(g).find(o => o.k === k && o.d === d);
    if (!choice) return false;
    const p = active(g), from = p.at[k], to = choice.to, open = g.open ?? null;
    /* Zieht nicht der Stein mit dem offenen Schlag weiter, gilt dieser zuerst, dann erst die gewählte Tat */
    if (open !== null && k !== open && strike(g)) {
      g.then = {k, d};
      g.n++;
      return true;
    }
    g.open = null;
    if (!g.gift) g.used[d] = true;
    p.at[k] = to;
    let hit = to < 0 ? null : Rules.struck(g, p, to);
    /* Nach dem ersten Würfel ist offen, ob der Stein hier bleibt: Zieht er weiter, wird hier nicht geschlagen */
    /* Auch mit der zurückgekommenen 6 zieht, wer am Zug ist, noch weiter */
    const further = (!g.gift || p === turner(g)) && to >= 0 && to < TRACK && [0, 1].some(i => !g.used[i] && steps(p.at, g.dice[i]).includes(k));
    if (further && (hit || p.at.filter(a => a === to).length > 1)) {
      g.open = k;
      hit = null;
    }
    capture(g, p, hit);
    g.last = {id, k, d, from, to, hit};
    g.phase = "moved";
    g.runs++;
    g.n++;
    return true;
  }

  function pass(g) {
    g.gift = g.open = g.then = null;
    g.turn++;
    g.phase = "roll";
    g.used = [false, false];
  }

  /* Der zweite Würfel verfällt: Ein offener Schlag gilt, sonst Zugende */
  function finish(g) {
    if ((g.open ?? null) !== null && strike(g)) g.used = [true, true];
    else pass(g);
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
    if (g.phase === "moved" && g.then) {
      const {k, d} = g.then;
      g.then = null;
      g.phase = "rolled";
      if (go(g, turner(g).id, k, d)) return true;
    } else if (g.phase === "moved") {
      const last = g.last;
      if (finished(g.cast.find(p => p.id === last.id))) g.phase = "over";
      else if (last.from < -1) {
        g.gift = {id: g.cast[-2 - last.from].id, d: last.d};
        g.phase = "rolled";
      } else onward(g);
    } else if (g.phase === "rolled" && !options(g).length) {
      if (g.eyes) opening(g);
      else if (g.gift) onward(g);
      else finish(g);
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
    else finish(g);
    g.n++;
    return true;
  }

  /* Würde diese Wahl wirklich schlagen? Mit dem ersten Würfel nur, wenn der Stein dort auch bleiben darf */
  function strikes(g, o) {
    const p = active(g);
    if (o.to < 0 || !Rules.struck(g, p, o.to)) return false;
    const copy = clone(g);
    if (!go(copy, p.id, o.k, o.d) || (copy.open ?? null) === null) return true;
    copy.gift = null;
    copy.phase = "rolled";
    const rest = options(copy);
    return !rest.length || rest.some(x => x.k !== o.k);
  }

  /* Wohin ein Stein mit beiden Würfeln käme; d ist der zuerst genutzte, via das Feld dazwischen */
  function sums(g) {
    if (g.gift || g.used.includes(true)) return [];
    const id = active(g).id;
    return options(g).filter(o => o.to >= 0).flatMap(o => {
      const copy = clone(g);
      go(copy, id, o.k, o.d);
      copy.phase = "rolled";
      const on = options(copy).find(x => x.k === o.k && x.to >= 0);
      return on ? [{k: o.k, d: o.d, to: on.to, via: o.to}] : [];
    });
  }

  /* Von selbst läuft ein Zug nur, wenn es nichts zu entscheiden gibt: kein Freikauf; sind noch beide Würfel frei,
     müssen sich beide ziehen lassen und jede Reihenfolge, auch eine verbotene, muss zum selben Stand führen. */
  function auto(g) {
    const list = options(g);
    if (!list.length || list.some(o => o.to < 0)) return null;
    if (g.gift || g.used.includes(true)) return Rules.single(g) ? list[0] : null;
    const seat = g.cast.indexOf(active(g)), ends = new Set();
    for (const [a, b] of [[g.dice[0], g.dice[1]], [g.dice[1], g.dice[0]]]) {
      for (const k of steps(g.cast[seat].at, a, [b])) {
        const one = clone(g), p = one.cast[seat];
        p.at[k] = target(p.at, k, a);
        const way = p.at[k], stuck = p.at.filter(x => x === way).length > 1 && way < TRACK;
        const on = finished(p) ? [] : steps(p.at, b).filter(j => !stuck || j === k);
        if (!on.length) ends.add(finished(p) ? "won" : `lost ${a}`);
        for (const j of on) {
          const two = clone(one), q = two.cast[seat];
          if (j !== k) capture(two, q, Rules.struck(two, q, way));
          q.at[j] = target(q.at, j, b);
          capture(two, q, Rules.struck(two, q, q.at[j]));
          ends.add(JSON.stringify(two.cast.map(c => [...c.at].sort())));
        }
      }
    }
    return ends.size === 1 && !/^lost/.test([...ends][0]) ? list[0] : null;
  }

  function valid(g) {
    const list = (a, n, ok) => Array.isArray(a) && a.length === n && [...a].every(ok);
    if (!g || !Array.isArray(g.cast) || !whole(g.cast.length, 2, 4)) return false;
    const n = g.cast.length, open = g.open ?? null, then = g.then ?? null;
    if (!PHASES.includes(g.phase) || !whole(g.turn, 0, 1e6) || !whole(g.first, 0, n - 1)) return false;
    if (!list(g.dice, 2, v => whole(v, 1, 6)) || !list(g.used, 2, v => typeof v === "boolean")) return false;
    if (open !== null && !whole(open, 0, 3)) return false;
    /* Nur der Stein mit offenem Schlag darf sein Feld teilen */
    if (!Rules.seated(g, -5, open === null ? null : [(g.first + g.turn) % n, open])) return false;
    /* Gefangen nur bei einem anderen, vorhandenen Platz */
    const captor = (a, seat) => a >= -1 || (-2 - a < n && -2 - a !== seat);
    if (!g.cast.every((p, seat) => p.at.every(a => captor(a, seat)))) return false;
    if (!whole(g.n, 0, 1e7) || !whole(g.toss, 0, g.n) || !whole(g.runs, 0, g.n)) return false;
    if (open !== null) {
      const at = turner(g).at, value = g.dice[g.used.indexOf(false)];
      if (g.eyes !== null || then !== null || (g.phase !== "rolled" && g.phase !== "moved")) return false;
      /* Eine erhaltene 6 läuft dabei höchstens noch als eigener Zug des Werfers */
      if (g.gift !== null && (g.phase !== "moved" || g.gift?.id !== turner(g).id)) return false;
      if (g.used[0] === g.used[1] || at[open] < 0 || at[open] >= TRACK) return false;
      if (at.filter(a => a === at[open]).length > 1 && !steps(at, value).includes(open)) return false;
    }
    if (then !== null && (g.phase !== "moved" || g.gift !== null || !then || !whole(then.k, 0, 3) || !whole(then.d, 0, 1)
      || g.used[then.d] || !g.last?.hit || g.last.from !== g.last.to)) return false;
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
    } else if (last.from === -1 ? last.to !== 0 : last.from === last.to ? hit === null || last.to >= TRACK : !whole(last.to - last.from, 1, 6)) return false;
    if (hit !== null && (!hit || hit.id === last.id || !g.cast.some(p => p.id === hit.id) || !whole(hit.k, 0, 3))) return false;
    return !done || (g.cast[seat] === active(g) && g.cast[seat].at[last.k] === last.to);
  }

  return {create, active, steps, options, roll, go, next, skip, strike, strikes, sums, auto, clone, valid};
})();
