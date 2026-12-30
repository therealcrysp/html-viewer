"use strict";
/* Professor Pasch, der Berater: Schalter, Rat beim Würfeln und empfohlenes Feld. Gerechnet wird in berater.js, nichts davon geht ins Netz. */
const COACH_KEY = `${GAME.id}-berater`;
const Coach = (() => {
  const SHOWN = 3, LEAST = 0.01, ALSO = 2;
  const switches = document.querySelectorAll("[data-coach]");
  let on = false, ok = null, known = null, advice = null;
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

  /* Die Möglichkeiten beim Eintragen, das Beste zuerst */
  const entries = list => list.slice(0, SHOWN).map((e, i) => row(T.fields[e.field], T.points(e.points), i ? T.coachMinus(comma(e.loss)) : ""));
  function take(card, dice, stop) {
    const list = Advice.fields(card, dice), best = list[0], name = T.fields[best.field];
    return [head(!best.points ? T.coachStrike(name) : (stop ? T.coachStop : T.coachTake)(name, best.points)), ...entries(list)];
  }
  function go(a) {
    const held = a.hold.some(n => n > 0), out = [held ? head(T.coachHold, small(a.hold), T.coachOn) : head(T.coachNone)];
    out.push(...a.chances.filter(c => c.chance >= LEAST).slice(0, SHOWN).map(c => row(c.field === null ? T.coachCross : T.fields[c.field],
      T.coachPercent(Math.round(c.chance * 100)), T.coachAverage(Math.round(c.points)))));
    if (a.other && a.other.loss < ALSO) {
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
    $("tip").hidden = !mineNow; $("hint").hidden = mineNow;
    for (const e of [...dice, $("roll"), $("keep")]) e.classList.remove("tip");
    if (!mineNow) return;
    const card = Rules.active(g).card, left = Rules.ROLLS - g.rolls, falling = Dice.rolling();
    const wait = ok === null ? T.coachLoading : !ok ? T.coachStuck : falling ? T.coachWait : "";
    redraw("tip", [wait, card, g.dice, g.rolls, g.kept], () => {
      if (wait) return [head(wait)];
      if (!g.rolls) return [head(T.coachStart), make("p", "", T.coachGoal(Math.round(Advice.goal(card))))];
      if (g.kept || left <= 0) return take(card, g.dice, false);
      const a = think(card, g.dice, left);
      return a.stop ? take(card, g.dice, true) : go(a);
    });
    if (wait || !g.rolls || g.kept) return;
    const a = left > 0 ? think(card, g.dice, left) : null;
    if (!a || a.stop) { $("keep").classList.add("tip"); return; }
    $("roll").classList.add("tip");
    Advice.pick(a.hold, g.dice, shownPlace(g)).forEach((yes, i) => dice[i].classList.toggle("tip", yes));
  }

  /* Das empfohlene Feld, sobald eingetragen wird */
  const field = g => on && ok && mine(g) && g.kept ? Advice.fields(Rules.active(g).card, g.dice)[0].field : null;

  return {start, render, field};
})();
