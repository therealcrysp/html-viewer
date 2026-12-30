"use strict";
/* Nini, die Beraterin: Schalter, Rat beim Würfeln und empfohlenes Feld. Gerechnet wird in berater.js, nichts davon geht ins Netz. */
const COACH_KEY = `${GAME.id}-berater`;
const Coach = (() => {
  const SHOWN = 3, LEAST = 0.01, ALSO = 2;
  const switches = document.querySelectorAll("[data-coach]");
  const PACE = 900, HOLD = 2000;
  let on = false, ok = null, known = null, advice = null, playing = null, endless = false; // playing: dieser Zug läuft von selbst, endless: jeder eigene Zug
  const stop = () => { playing = null; endless = false; };
  try { on = localStorage.getItem(COACH_KEY) === "an"; } catch (e) {}

  const load = () => Advice.ready().then(done => { ok = done; if (seen) showGame(seen); });
  const press = () => { for (const b of switches) b.setAttribute("aria-pressed", on); };
  function toggle() {
    on = !on;
    try { localStorage.setItem(COACH_KEY, on ? "an" : "aus"); } catch (e) {}
    press();
    if (on) load();
    if (seen) showGame(seen);
  }
  function start() {
    $("coach-switch").querySelector(".prof").append(profFace());
    for (const b of switches) b.onclick = toggle;
    holdable($("auto"));
    setInterval(follow, PACE);
    press();
    if (on) load();
  }

  /* Der Rat je Lage wird nur einmal gerechnet */
  function think(card, dice, left) {
    const key = JSON.stringify([card, dice, left]);
    if (known !== key) { known = key; advice = Advice.advise(card, dice, left); }
    return advice;
  }

  const comma = v => v.toFixed(1).replace(".", ",");
  const small = hold => {
    const values = hold.flatMap((n, d) => Array(n).fill(d + 1)), box = make("span", "held");
    box.setAttribute("role", "img"); box.setAttribute("aria-label", values.join(", "));
    box.append(...values.map(v => Dice.pips("span", "mini", v)));
    return box;
  };
  const head = (...parts) => { const p = make("p", "head"); p.append(...parts); return p; };
  const row = (label, ...values) => { const p = make("p", "way"); p.append(make("span", "", label), ...values.map(v => make("span", "", v))); return p; };

  /* Antippen spielt diesen Zug, zwei Sekunden halten spielt weiter, bis man noch einmal drückt */
  function holdable(b) {
    let timer = 0, held = false;
    const release = () => { clearTimeout(timer); b.classList.remove("holding"); };
    b.addEventListener("pointerdown", () => {
      held = false;
      if (endless || !seen || playing === seen.turn) return;
      b.classList.add("holding");
      timer = setTimeout(() => { release(); held = true; endless = true; if (seen) showGame(seen); }, HOLD);
    });
    for (const type of ["pointerup", "pointerleave", "pointercancel"]) b.addEventListener(type, release);
    b.addEventListener("contextmenu", e => e.preventDefault());
    b.onclick = () => {
      if (held) { held = false; return; }
      if (!seen) return;
      if (endless || playing === seen.turn) stop(); else playing = seen.turn;
      showGame(seen);
    };
  }

  /* Würfel, die gerade behalten sind und laut Rat zurück in den Becher sollen */
  function back(a, g) {
    const place = shownPlace(g), want = Advice.pick(a.hold, g.dice, place);
    return place.map((spot, i) => spot === "kept" && !want[i]);
  }

  /* Ein Schritt nach Ninis Rat: würfeln, umlegen, behalten oder eintragen */
  function follow() {
    const g = seen;
    if (!g) return;
    if (!on || g.phase === "over") return stop();
    if (playing !== null && (!mine(g) || g.turn !== playing)) playing = null;
    if (!ok || !mine(g) || !endless && playing === null) return;
    if (Dice.rolling() || locked() || $("game").hidden || document.hidden || document.querySelector("dialog[open]")) return;
    const card = Rules.active(g).card, left = Rules.ROLLS - g.rolls, place = shownPlace(g);
    if (g.kept) return act({do: "write", f: Advice.fields(card, g.dice)[0].field});
    if (!g.rolls) return act({do: "roll", place});
    const a = left > 0 ? think(card, g.dice, left) : null;
    if (!a || a.stop) return act({do: "keep"});
    const want = Advice.pick(a.hold, g.dice, place), next = place.map((spot, i) => want[i] ? "kept" : spot === "kept" ? "cup" : spot);
    if (next.every((spot, i) => spot === place[i])) return act({do: "roll", place});
    draft = {turn: g.turn, toss: g.toss, place: next};
    act({do: "place", place: next});
    showGame(seen);
  }

  /* Die Möglichkeiten beim Eintragen, das Beste zuerst */
  const entries = list => list.slice(0, SHOWN).map((e, i) => row(T.fields[e.field], T.points(e.points), i ? T.coachMinus(comma(e.loss)) : ""));
  function take(card, dice, stop) {
    const list = Advice.fields(card, dice), best = list[0], name = T.fields[best.field];
    return [head(!best.points ? T.coachStrike(name) : (stop ? T.coachStop : T.coachTake)(name, best.points)), ...entries(list)];
  }
  function go(a, g) {
    const gone = back(a, g), returns = gone.includes(true);
    const held = a.hold.some(n => n > 0), out = [held ? head(T.coachHold, small(a.hold)) : head(T.coachNone)];
    if (returns) {
      const undo = make("span", "undo");
      undo.append(T.coachBack, small(g.dice.filter((d, i) => gone[i]).reduce((n, d) => (n[d - 1]++, n), [0, 0, 0, 0, 0, 0])));
      out[0].append(undo);
    } else if (held) out[0].append(T.coachOn);
    out.push(...a.chances.filter(c => c.chance >= LEAST).slice(0, SHOWN).map(c => row(c.field === null ? T.coachCross : T.fields[c.field],
      T.coachPercent(Math.round(c.chance * 100)), T.coachAverage(Math.round(c.points)))));
    if (!returns && a.other && a.other.loss < ALSO) {
      const p = make("p", "way also");
      p.append(make("span", "", T.coachElse), a.other.hold.some(n => n > 0) ? small(a.other.hold) : make("span", "", T.coachElseNone),
        make("span", "", T.coachMinus(comma(a.other.loss))));
      out.push(p);
    }
    return out;
  }

  function render(g) {
    const mineNow = on && mine(g), dice = [...document.querySelectorAll("#board .die")];
    $("coach").classList.toggle("on", mineNow);
    $("coach").classList.toggle("stays", on); // Eingeschaltet behält Ninis Platz immer dieselbe Größe
    $("tip").hidden = !mineNow; $("hint").hidden = mineNow;
    for (const e of [...dice, $("roll"), $("keep")]) e.classList.remove("tip", "undo");
    const running = on && (endless || mineNow && playing === g.turn);
    $("auto").hidden = !mineNow && !(on && endless); $("auto").disabled = !ok;
    $("auto").setAttribute("aria-pressed", running);
    $("auto").textContent = running ? T.autoStop : T.autoPlay;
    if (!mineNow) return;
    const card = Rules.active(g).card, left = Rules.ROLLS - g.rolls, falling = Dice.rolling();
    const wait = ok === null ? T.coachLoading : !ok ? T.coachStuck : falling ? T.coachWait : "";
    redraw("tip", [wait, card, g.dice, g.rolls, g.kept, shownPlace(g)], () => {
      if (wait) return [head(wait)];
      if (!g.rolls) return [head(T.coachStart), make("p", "", T.coachGoal(Math.round(Advice.goal(card))))];
      if (g.kept || left <= 0) return take(card, g.dice, false);
      const a = think(card, g.dice, left);
      return a.stop ? take(card, g.dice, true) : go(a, g);
    });
    if (wait || !g.rolls || g.kept) return;
    const a = left > 0 ? think(card, g.dice, left) : null;
    if (!a || a.stop) { $("keep").classList.add("tip"); return; }
    $("roll").classList.add("tip");
    Advice.pick(a.hold, g.dice, shownPlace(g)).forEach((yes, i) => dice[i].classList.toggle("tip", yes));
    back(a, g).forEach((yes, i) => dice[i].classList.toggle("undo", yes));
  }

  /* Das empfohlene Feld, sobald eingetragen wird */
  const field = g => on && ok && mine(g) && g.kept ? Advice.fields(Rules.active(g).card, g.dice)[0].field : null;

  return {start, render, field, stop};
})();
