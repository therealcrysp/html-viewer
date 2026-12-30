"use strict";
/* Die Leitung von Würfeln: führt auf dem eigenen oder dem Gastgebergerät den Stand, die Bots und die Vertretung. */
const Lead = (() => {
  const KINDS = ["oma", "paul", "kapitaen", "zoe", "opa"];
  const AWAY = 40000, IDLE = 90000, GAP = 5000, SHOWN = 1600, PAUSE = 700, PICK = 1000, THROW = 2300, THROW_MIN = 2000;
  const ACTS = {
    place: (g, id, m) => Rules.place(g, id, m.place),
    roll: (g, id, m) => Rules.roll(g, id, m.place),
    keep: (g, id) => Rules.keep(g, id),
    write: (g, id, m) => Rules.write(g, id, m.f)
  };
  const human = (t, id) => t.g.cast.find(p => p.id === id && !p.bot);

  /* people: [{id, name, pet}], bots: gewünschte Zahl der Gegner */
  function open({people, bots}) {
    const pool = [...KINDS], cast = people.map(p => ({id: p.id, name: p.name, pet: p.pet, bot: ""}));
    const n = Math.max(0, Math.min(bots, 6 - cast.length, pool.length));
    for (let i = 0; i < n; i++) {
      const [kind] = pool.splice(Math.floor(Rules.random() * pool.length), 1);
      cast.push({id: 10 + KINDS.indexOf(kind), name: "", pet: "", bot: kind});
    }
    return {g: Rules.create(cast), at: Date.now() + PAUSE, want: null, fast: n <= 2 ? 1 : 0.75, off: {}, gone: [], idle: [], wait: null};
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
    if (g.phase !== "roll" || p.bot || t.gone.includes(p.id) || !online(p.id)) { t.wait = null; return; }
    if (t.wait?.turn !== g.turn) t.wait = {turn: g.turn, since: now};
    else if (now - t.wait.since > IDLE && !t.idle.includes(p.id)) t.idle.push(p.id);
  }

  /* Eine Tat ausführen; r und n müssen zum jetzigen Stand passen. Auch eine verspätete Tat beendet die Vertretung. */
  function perform(t, id, m) {
    if (!m || typeof m.do !== "string" || !Object.hasOwn(ACTS, m.do)) return false;
    const woke = wake(t, id);
    if (m.r !== t.g.turn || m.n !== t.g.toss || !ACTS[m.do](t.g, id, m)) return woke;
    if (t.wait && Rules.active(t.g).id === id) t.wait.since = Date.now();
    if (m.do === "write") t.at = Date.now() + SHOWN;
    return true;
  }

  /* Ein einzelner Schritt für einen Bot oder eine vertretene Person */
  function step(t, now) {
    const g = t.g, p = Rules.active(g);
    const wait = ms => { t.at = now + ms * t.fast; };
    const throwDice = places => {
      Rules.roll(g, p.id, places);
      t.at = now + Math.max(THROW_MIN, THROW * t.fast);
    };
    const stop = () => { Rules.keep(g, p.id); wait(PAUSE); };
    if (g.rolls === 0) return throwDice();
    if (g.kept) {
      Rules.write(g, p.id, Bots.field(p.card, g.dice));
      t.at = now + SHOWN;
      return;
    }
    if (g.rolls >= Rules.ROLLS) return stop();
    if (!t.want || t.want.toss !== g.toss) t.want = {toss: g.toss, hold: Bots.hold(p.card, g.dice, Rules.ROLLS - g.rolls)};
    const {hold} = t.want;
    if (hold.every(Boolean)) return stop();
    const places = g.place.map((spot, i) => hold[i] ? "kept" : spot === "kept" ? "cup" : spot);
    if (places.some((spot, i) => spot !== g.place[i])) {
      Rules.place(g, p.id, places);
      return wait(PICK);
    }
    throwDice(places);
  }

  /* Viermal je Sekunde; true, wenn sich etwas geändert hat */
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
    if (g.phase === "wrote") {
      Rules.next(g);
      t.at = now + PAUSE;
      return true;
    }
    const p = Rules.active(g);
    if (!p.bot && !p.auto) return changed;
    step(t, now);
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
    return {
      cast: v.cast.map(p => ({id: p.id, name: cleanName(p.name), pet: cleanPet(p.pet), bot: p.bot, auto: p.auto, card: [...p.card]})),
      turn: v.turn, phase: v.phase, rolls: v.rolls, kept: v.kept, toss: v.toss, dice: [...v.dice], place: [...v.place],
      last: v.last && {id: v.last.id, field: v.last.field, points: v.last.points}
    };
  }

  /* Prüfung des gespeicherten Stands, wirft nie */
  function valid(t) {
    try {
      const {want, off, gone} = t;
      return Rules.valid(t.g) && known(t.g) && Number.isFinite(t.at) && Number.isFinite(t.fast) && t.fast > 0
        && (want === null || Number.isInteger(want.toss) && Array.isArray(want.hold) && want.hold.length === 5
          && want.hold.every(h => typeof h === "boolean"))
        && !!off && typeof off === "object" && !Array.isArray(off) && Object.values(off).every(Number.isFinite)
        && Array.isArray(gone) && gone.every(Number.isInteger)
        && (t.idle === undefined || Array.isArray(t.idle) && t.idle.every(Number.isInteger))
        && (t.wait == null || Number.isInteger(t.wait.turn) && Number.isFinite(t.wait.since));
    } catch { return false; }
  }

  const winners = t => Rules.ranking(t.g).filter(p => p.rank === 1).map(p => p.id);

  return {KINDS, open, perform, tick, leave, back, look, readLook, valid, winners};
})();
