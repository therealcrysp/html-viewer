"use strict";
/* Die Leitung von Rauswurf: führt auf dem eigenen oder dem Gastgebergerät den Stand, die Bots und die Vertretung. */
const Lead = (() => {
  const KINDS = ["rita", "siggi", "hanne", "kalle"], ANIMALS = ["papagei", "krabbe", "schildkroete"];
  const PACE = {throw: 900, in: 250, step: 190, hit: 2400, out: 320, buy: 900};
  const AWAY = 40000, IDLE = 90000, GAP = 5000, PAUSE = 700;
  const ACTS = {
    roll: (g, id) => Rules.roll(g, id),
    go: (g, id, m) => Rules.go(g, id, m.k, m.d),
    skip: (g, id) => Rules.skip(g, id)
  };
  const human = (t, id) => t.g.cast.find(p => p.id === id && !p.bot);

  /* Dauer der Fahrt zu einem Zug; das Herausziehen zählt als zwei Schritte */
  const span = last => last.from <= -2 ? PACE.buy : PACE.in + (last.from === -1 ? 2 : last.to - last.from) * PACE.step + (last.hit ? PACE.hit : 0) + PACE.out;

  /* Farben vergeben: Der Wunsch steht am Ende der Figur („krabbe2“). Wer in der Reihe zuerst kommt, bekommt ihn, die anderen die nächste freie. */
  function paint(people) {
    const want = people.map(p => +(/[0-3]$/.exec(p.pet)?.[0] ?? p.id) % 4);
    const tints = want.map((w, i) => want.indexOf(w) === i ? w : -1);
    return tints.map((tint, i) => {
      for (let step = 1; tint < 0; step++) if (!tints.includes((want[i] + step) % 4)) tint = (want[i] + step) % 4;
      return tints[i] = tint;
    });
  }

  /* people: [{id, name, pet}], bots: gewünschte Zahl der Gegner, rule: "russian" oder klassisch */
  function open({people, bots, rule}) {
    const tints = paint(people), pool = [...KINDS];
    const cast = people.map((p, i) => ({id: p.id, name: p.name, pet: String(p.pet ?? "").replace(/[0-3]$/, ""), bot: "", tint: tints[i]}));
    const free = [0, 1, 2, 3].filter(tint => !tints.includes(tint));
    /* Bots bekommen reihum die Tiere, die niemand gewählt hat */
    const left = ANIMALS.filter(a => !cast.some(p => p.pet === a)), animals = left.length ? left : ANIMALS;
    const n = Math.max(0, Math.min(bots, 4 - cast.length, pool.length));
    for (let i = 0; i < n; i++) {
      const [kind] = pool.splice(Math.floor(Rules.random() * pool.length), 1);
      cast.push({id: 10 + KINDS.indexOf(kind), name: "", pet: animals[i % animals.length], bot: kind, tint: free[i]});
    }
    /* Die Farben liegen im Uhrzeigersinn auf den Ecken, in dieser Folge wird auch gezogen */
    cast.sort((a, b) => a.tint - b.tint);
    return {g: Rules.create(cast, rule), at: Date.now() + PAUSE, off: {}, gone: [], idle: [], wait: null};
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
    const asked = g.phase === "roll" || g.phase === "rolled" && Rules.options(g).length > 0 && !Rules.auto(g);
    if (!asked || p.bot || t.gone.includes(p.id) || !online(p.id)) { t.wait = null; return; }
    /* Die Frist gilt je Zug und Handelndem; alten Ständen fehlt die id */
    if (t.wait?.turn !== g.turn || (t.wait.id ?? p.id) !== p.id) t.wait = {turn: g.turn, id: p.id, since: now};
    else if (now - t.wait.since > IDLE && !t.idle.includes(p.id)) t.idle.push(p.id);
  }

  /* Wann es nach einer Tat weitergeht; die Anzeige ist bis dahin fertig */
  function pace(t, done, turn) {
    const g = t.g, p = Rules.active(g);
    let ms;
    const only = () => !p.bot && !p.auto && !!Rules.auto(g);
    /* Im Anfangswurf bleibt das Ergebnis der Runde etwas länger stehen */
    if (done === "roll" && g.eyes) ms = PACE.throw + (g.eyes.includes(0) ? 700 : 1500);
    else if (done === "roll") ms = PACE.throw + (!Rules.options(g).length ? 500 : only() ? 1500 : 350);
    else if (g.phase === "moved") ms = span(g.last) + 100;
    else if (done === "skip") ms = 300;
    else if (g.phase === "rolled") ms = !Rules.options(g).length ? 1000 : only() ? 1500 : 600;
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
    const p = Rules.active(g), turn = g.turn, list = Rules.options(g), own = !p.bot && !p.auto;
    /* Bei Menschen läuft nur, was nichts zu entscheiden lässt; Bots und Vertretung brauchen dafür nicht zu überlegen */
    const forced = g.phase !== "rolled" ? null : own ? Rules.auto(g) : Rules.single(g) ? list[0] : null;
    if (g.phase === "moved" || g.phase === "rolled" && !list.length) {
      Rules.next(g);
      pace(t, "next", turn);
    } else if (forced) {
      Rules.go(g, p.id, forced.k, forced.d);
      pace(t, "go");
    } else if (own) return changed;
    else if (g.phase === "roll") {
      Rules.roll(g, p.id);
      pace(t, "roll");
    } else {
      const choice = Bots.choose(g);
      if (choice) Rules.go(g, p.id, choice.k, choice.d);
      else Rules.skip(g, p.id);
      pace(t, choice ? "go" : "skip");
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
    const last = v.last, hit = last?.hit && {id: last.hit.id, k: last.hit.k};
    const cast = v.cast.map(p => ({id: p.id, name: cleanName(p.name), pet: cleanPet(p.pet), bot: p.bot, auto: p.auto, tint: p.tint, spot: p.spot, at: [...p.at]}));
    if (v.rule === "russian") return {
      rule: v.rule, cast, turn: v.turn, first: v.first, phase: v.phase, dice: [...v.dice], used: [...v.used],
      eyes: v.eyes && [...v.eyes], gift: v.gift && {id: v.gift.id, d: v.gift.d}, open: v.open ?? null, then: v.then ? {k: v.then.k, d: v.then.d} : null, n: v.n, toss: v.toss, runs: v.runs,
      last: last && {id: last.id, k: last.k, d: last.d, from: last.from, to: last.to, hit}
    };
    return {
      cast,
      turn: v.turn, phase: v.phase, left: v.left, die: v.die, n: v.n, toss: v.toss, runs: v.runs,
      last: last && {id: last.id, k: last.k, from: last.from, to: last.to, hit}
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

  return {KINDS, PACE, span, paint, open, perform, tick, leave, back, look, readLook, valid, winners};
})();
