"use strict";
/* Die Leitung von Rauswurf: führt auf dem eigenen oder dem Gastgebergerät den Stand, die Bots und die Vertretung. */
const Lead = (() => {
  const KINDS = ["rita", "siggi", "hanne", "kalle"];
  const PACE = {throw: 900, in: 250, step: 190, hit: 600, out: 320};
  const AWAY = 40000, IDLE = 90000, GAP = 5000, PAUSE = 700;
  const ACTS = {
    roll: (g, id) => Rules.roll(g, id),
    go: (g, id, m) => Rules.go(g, id, m.k)
  };
  const human = (t, id) => t.g.cast.find(p => p.id === id && !p.bot);

  /* Dauer der Fahrt zu einem Zug; das Herausziehen zählt als zwei Schritte */
  const span = last => PACE.in + (last.from === -1 ? 2 : last.to - last.from) * PACE.step + (last.hit ? PACE.hit : 0) + PACE.out;

  /* people: [{id, name, pet}], bots: gewünschte Zahl der Gegner */
  function open({people, bots}) {
    const pool = [...KINDS], cast = people.map(p => ({id: p.id, name: p.name, pet: p.pet, bot: "", tint: p.id}));
    const tints = [0, 1, 2, 3].filter(tint => !cast.some(p => p.tint === tint));
    const n = Math.max(0, Math.min(bots, 4 - cast.length, pool.length));
    for (let i = 0; i < n; i++) {
      const [kind] = pool.splice(Math.floor(Rules.random() * pool.length), 1);
      cast.push({id: 10 + KINDS.indexOf(kind), name: "", pet: "", bot: kind, tint: tints[i]});
    }
    return {g: Rules.create(cast), at: Date.now() + PAUSE, off: {}, gone: [], idle: [], wait: null};
  }

  /* Wer untätig vertreten wurde, ist mit seiner nächsten Tat zurück */
  function wake(t, id) {
    if (!t.idle?.includes(id)) return false;
    t.idle = t.idle.filter(other => other !== id);
    if (t.wait) t.wait.since = Date.now();
    const p = human(t, id);
    if (p) p.auto = t.gone.includes(id);
    return true;
  }

  /* Wer am Zug und verbunden ist, aber nichts tut, wird vertreten. Nur wenn mehrere Menschen mitspielen. */
  function watch(t, now, online) {
    const g = t.g, p = Rules.active(g);
    /* Stand das führende Gerät still (Schlaf, Neuladen), zählt die Lücke nicht als Untätigkeit */
    const gap = now - (t.seen ?? now);
    t.seen = now;
    if (t.wait && gap > GAP) t.wait.since += gap;
    if (g.cast.filter(q => !q.bot && !t.gone.includes(q.id)).length < 2) { t.idle = []; t.wait = null; return; }
    t.idle ??= [];
    const asked = g.phase === "roll" || g.phase === "rolled" && Rules.moves(g).length > 0 && !Rules.single(g);
    if (!asked || p.bot || t.gone.includes(p.id) || !online(p.id)) { t.wait = null; return; }
    if (t.wait?.turn !== g.turn) t.wait = {turn: g.turn, since: now};
    else if (now - t.wait.since > IDLE && !t.idle.includes(p.id)) t.idle.push(p.id);
  }

  /* Wann es nach einer Tat weitergeht; die Anzeige ist bis dahin fertig */
  function pace(t, done, turn) {
    const g = t.g, p = Rules.active(g);
    let ms;
    if (done === "roll") ms = PACE.throw + (!Rules.moves(g).length ? 500 : Rules.single(g) && !p.bot && !p.auto ? 1500 : 350);
    else if (done === "go") ms = span(g.last) + 100;
    else ms = g.turn === turn ? 300 : 450;
    t.at = Date.now() + ms;
  }

  /* Eine Tat ausführen; n muss zum jetzigen Stand passen. Auch eine verspätete Tat beendet die Vertretung. */
  function perform(t, id, m) {
    if (!m || typeof m.do !== "string" || !Object.hasOwn(ACTS, m.do)) return false;
    const woke = wake(t, id);
    if (m.n !== t.g.n || !ACTS[m.do](t.g, id, m)) return woke;
    if (t.wait && Rules.active(t.g).id === id) t.wait.since = Date.now();
    pace(t, m.do);
    return true;
  }

  /* Viermal je Sekunde, höchstens ein Schritt; true, wenn sich etwas geändert hat */
  function tick(t, online = () => true) {
    const g = t.g, now = Date.now();
    if (g.phase === "over") return false;
    let changed = false;
    watch(t, now, online);
    for (const p of g.cast) {
      if (p.bot) continue;
      let away = t.gone.includes(p.id);
      if (online(p.id)) delete t.off[p.id];
      else {
        t.off[p.id] ??= now;
        away ||= now - t.off[p.id] > AWAY;
      }
      away ||= !!t.idle?.includes(p.id);
      if (p.auto !== away) { p.auto = away; changed = true; }
    }
    if (now < t.at) return changed;
    const p = Rules.active(g), turn = g.turn, list = Rules.moves(g);
    if (g.phase === "moved" || g.phase === "rolled" && !list.length) {
      Rules.next(g);
      pace(t, "next", turn);
    } else if (g.phase === "rolled" && Rules.single(g)) {
      Rules.go(g, p.id, list[0]);
      pace(t, "go");
    } else if (!p.bot && !p.auto) return changed;
    else if (g.phase === "roll") {
      Rules.roll(g, p.id);
      pace(t, "roll");
    } else {
      Rules.go(g, p.id, Bots.pick(g));
      pace(t, "go");
    }
    return true;
  }

  function leave(t, id) {
    const p = human(t, id);
    if (p) {
      if (!t.gone.includes(id)) t.gone.push(id);
      p.auto = true;
    }
    return true;
  }

  function back(t, id) {
    const p = human(t, id);
    if (p) {
      t.gone = t.gone.filter(other => other !== id);
      delete t.off[id];
      t.idle = (t.idle || []).filter(other => other !== id);
      p.auto = false;
      if (t.wait && Rules.active(t.g).id === id) t.wait.since = Date.now();
    }
    return true;
  }

  const look = t => t.g;
  const known = g => g.cast.every(p => p.bot === "" || KINDS.includes(p.bot));

  /* Empfangenen Stand prüfen und nur Bekanntes übernehmen */
  function readLook(v) {
    if (!Rules.valid(v) || !known(v)) return null;
    const last = v.last;
    return {
      cast: v.cast.map(p => ({id: p.id, name: cleanName(p.name), pet: cleanPet(p.pet), bot: p.bot, auto: p.auto, tint: p.tint, spot: p.spot, at: [...p.at]})),
      turn: v.turn, phase: v.phase, left: v.left, die: v.die, n: v.n, toss: v.toss, runs: v.runs,
      last: last && {id: last.id, k: last.k, from: last.from, to: last.to, hit: last.hit && {id: last.hit.id, k: last.hit.k}}
    };
  }

  /* Prüfung des gespeicherten Stands, wirft nie */
  function valid(t) {
    try {
      const {off, gone} = t;
      return Rules.valid(t.g) && known(t.g) && Number.isFinite(t.at)
        && !!off && typeof off === "object" && !Array.isArray(off) && Object.values(off).every(Number.isFinite)
        && Array.isArray(gone) && gone.every(Number.isInteger)
        && (t.idle === undefined || Array.isArray(t.idle) && t.idle.every(Number.isInteger))
        && (t.wait == null || Number.isInteger(t.wait.turn) && Number.isFinite(t.wait.since));
    } catch { return false; }
  }

  const winners = t => Rules.ranking(t.g).filter(p => p.rank === 1).map(p => p.id);

  return {KINDS, PACE, span, open, perform, tick, leave, back, look, readLook, valid, winners};
})();
