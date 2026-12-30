"use strict";
/* Die Regeln von Würfeln: Wertung, Würfellage und Zugfolge. Ohne Seite, Speicher und Texte. */
const Rules = (() => {
  const FIELDS = 13, ROLLS = 3, PLACES = ["table", "kept", "cup"], PHASES = ["roll", "wrote", "over"];
  const five = value => Array(5).fill(value);
  const sum = list => list.reduce((a, b) => a + (b || 0), 0);
  const whole = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;

  /* Punkte, die ein Wurf in einem Feld bringt */
  function score(dice, f) {
    const count = [0, 0, 0, 0, 0, 0];
    for (const d of dice) count[d - 1]++;
    const most = Math.max(...count), has = run => run.every(d => count[d - 1] > 0);
    if (f < 6) return count[f] * (f + 1);
    if (f === 6) return most >= 3 ? sum(dice) : 0;
    if (f === 7) return most >= 4 ? sum(dice) : 0;
    if (f === 8) return count.includes(3) && count.includes(2) ? 25 : 0;
    if (f === 9) return has([1, 2, 3, 4]) || has([2, 3, 4, 5]) || has([3, 4, 5, 6]) ? 30 : 0;
    if (f === 10) return has([1, 2, 3, 4, 5]) || has([2, 3, 4, 5, 6]) ? 40 : 0;
    if (f === 11) return most === 5 ? 50 : 0;
    return sum(dice);
  }

  /* Zwischensummen einer Karte; leere Felder zählen 0 */
  function sums(card) {
    const upper = sum(card.slice(0, 6)), bonus = upper >= 63 ? 35 : 0, lower = sum(card.slice(6, FIELDS));
    return {upper, bonus, top: upper + bonus, lower, total: upper + bonus + lower};
  }

  /* cast: [{id, name, pet, bot}]. Die Reihenfolge bleibt, nur wer beginnt, ist ausgelost. */
  function create(cast) {
    const start = Math.floor(api.random() * cast.length);
    const seats = cast.map(p => ({id: p.id, name: p.name, pet: p.pet, bot: p.bot || "", auto: false, card: Array(FIELDS).fill(null)}));
    return {cast: [...seats.slice(start), ...seats.slice(0, start)], turn: 0, phase: "roll", rolls: 0, kept: false, toss: 0,
      dice: five(1), place: five("cup"), last: null};
  }

  const active = g => g.cast[g.turn % g.cast.length];

  /* Neue Lage nach einem Tipp auf Würfel i */
  const move = (place, i) => place.map((p, k) => k !== i ? p : p === "kept" ? "cup" : "kept");

  const turnOf = (g, id) => g.phase === "roll" && active(g).id === id;

  /* Auf dem Filz kann nur liegen bleiben, was dort schon liegt */
  const fits = (g, places) => Array.isArray(places) && places.length === 5
    && [...places].every((p, i) => PLACES.includes(p) && (p !== "table" || g.place[i] === "table"));

  function place(g, id, places) {
    if (!turnOf(g, id) || g.kept || g.rolls < 1 || g.rolls >= ROLLS || !fits(g, places)) return false;
    g.place = [...places];
    return true;
  }

  function roll(g, id, places) {
    if (!turnOf(g, id) || g.kept || g.rolls >= ROLLS) return false;
    if (g.rolls > 0 && (!fits(g, places) || places.every(p => p === "kept"))) return false;
    const before = g.rolls > 0 ? places : five("cup");
    g.dice = g.dice.map((d, i) => before[i] === "kept" ? d : 1 + Math.floor(api.random() * 6));
    g.place = [...before].map(p => p === "kept" ? "kept" : "table");
    g.rolls++;
    g.toss++;
    return true;
  }

  function keep(g, id) {
    if (!turnOf(g, id) || g.kept || g.rolls < 1) return false;
    g.kept = true;
    return true;
  }

  function write(g, id, f) {
    if (!turnOf(g, id) || !g.kept || !whole(f, 0, FIELDS - 1) || active(g).card[f] !== null) return false;
    const points = score(g.dice, f);
    active(g).card[f] = points;
    g.last = {id, field: f, points};
    g.phase = "wrote";
    return true;
  }

  function next(g) {
    if (g.phase !== "wrote") return false;
    if (g.cast.every(p => p.card.every(v => v !== null))) g.phase = "over";
    else Object.assign(g, {turn: g.turn + 1, phase: "roll", rolls: 0, kept: false, place: five("cup")});
    return true;
  }

  function ranking(g) {
    const list = g.cast.map(p => ({id: p.id, total: sums(p.card).total})).sort((a, b) => b.total - a.total);
    return list.map(p => ({id: p.id, total: p.total, rank: 1 + list.filter(q => q.total > p.total).length}));
  }

  /* Kann dieser Wert in diesem Feld stehen? */
  function possible(v, f) {
    if (v === 0) return true;
    if (f < 6) return whole(v, 1, 5 * (f + 1)) && v % (f + 1) === 0;
    if (f >= 8 && f <= 11) return v === [25, 30, 40, 50][f - 8];
    return whole(v, 5, 30);
  }

  function check(g) {
    const list = (a, n, ok) => Array.isArray(a) && a.length === n && [...a].every(ok);
    if (!g || !Array.isArray(g.cast) || !whole(g.cast.length, 1, 6)) return false;
    const n = g.cast.length;
    const seat = p => !!p && typeof p.name === "string" && typeof p.pet === "string" && typeof p.bot === "string"
      && (p.bot ? whole(p.id, 10, 99) : whole(p.id, 0, 5)) && typeof p.auto === "boolean"
      && list(p.card, FIELDS, (v, f) => v === null || possible(v, f));
    if (![...g.cast].every(seat) || new Set(g.cast.map(p => p.id)).size !== n) return false;
    if (!PHASES.includes(g.phase) || !whole(g.turn, 0, FIELDS * n - 1) || !whole(g.rolls, 0, ROLLS)) return false;
    if (typeof g.kept !== "boolean" || (g.kept && g.rolls < 1) || !whole(g.toss, g.rolls, 1e6)) return false;
    if (!list(g.dice, 5, d => whole(d, 1, 6)) || !list(g.place, 5, p => PLACES.includes(p))) return false;
    if (g.rolls === 0 && g.place.some(p => p !== "cup")) return false;
    /* Jeder beendete Zug hat genau einen Eintrag hinterlassen */
    const done = g.turn + (g.phase === "roll" ? 0 : 1);
    if (g.cast.some((p, i) => p.card.filter(v => v !== null).length !== Math.floor((done + n - 1 - i) / n))) return false;
    if (g.phase === "over" && done !== FIELDS * n) return false;
    if (g.phase !== "roll" && (!g.kept || !g.last || g.last.id !== active(g).id)) return false;
    const last = g.last;
    if (last === null) return done === 0;
    const owner = g.cast.find(p => p.id === last?.id);
    return !!owner && whole(last.field, 0, FIELDS - 1) && whole(last.points, 0, 50) && owner.card[last.field] === last.points;
  }

  /* Strenge Prüfung für gespeicherte und empfangene Stände, wirft nie */
  function valid(g) {
    try { return check(g); } catch { return false; }
  }

  const api = {
    random: () => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296,
    FIELDS, ROLLS, score, sums, create, active, move, place, roll, keep, write, next, ranking, valid
  };
  return api;
})();
