"use strict";
/* Die Würfelseite: fünf Würfel als 3D-Körper. Sie liegen auf dem Filz, in der Ablage oder am Becher und fallen bei jedem neuen Wurf. */
const Dice = (() => {
  const PIPS = [[5], [1, 9], [1, 5, 9], [1, 3, 7, 9], [1, 3, 5, 7, 9], [1, 3, 4, 6, 7, 9]];
  /* Drehung, bei der die Zahl vorne liegt, Index ist Zahl - 1 */
  const FRONT = ["rotateX(0deg)", "rotateY(-90deg)", "rotateX(-90deg)", "rotateX(90deg)", "rotateY(90deg)", "rotateY(180deg)"];
  const TILT = [-9, 7, -4, 11, -7], SHAKE = 350, STAGGER = 70, FALL = 750, CARRY = 80;
  let shown = null, rolling = null;
  let line = []; // Behaltene Würfel in der Reihenfolge, in der sie in die Ablage kamen

  const pips = (tag, className, value) => {
    const side = make(tag, className);
    side.append(...PIPS[value - 1].map(spot => { const dot = make("b"); dot.style.gridArea = `${Math.ceil(spot / 3)}/${(spot - 1) % 3 + 1}`; return dot; }));
    return side;
  };
  const dice = [0, 1, 2, 3, 4].map(i => {
    const die = button("", "die", () => tap(i)), spin = make("span", "spin"), cube = make("span", "cube");
    cube.append(...[1, 2, 3, 4, 5, 6].map(v => pips("span", `side f${v}`, v)));
    spin.append(cube); die.append(spin); die.dataset.i = i; $("board").append(die); return die;
  });

  function tap(i) {
    if (!seen || rolling || !canTap(seen)) return;
    const place = Rules.move(shownPlace(seen), i);
    (place[i] === "kept" ? sound.keep : sound.back)();
    draft = {turn: seen.turn, toss: seen.toss, place};
    render(seen);
    act({do: "place", place});
  }
  const canTap = g => mine(g) && !g.kept && g.rolls > 0 && g.rolls < Rules.ROLLS && !locked();

  /* Wohin der Würfel gehört, gemessen im Brett */
  function spot(g, i, where) {
    const list = where === "table" ? "#felt > i" : where === "kept" ? "#tray i" : g.rolls > 0 ? "#rim > i" : "#cup";
    const target = document.querySelectorAll(list)[where === "cup" && !g.rolls ? 0 : where === "kept" ? line.indexOf(i) : i];
    const box = $("board").getBoundingClientRect(), to = target.getBoundingClientRect(), die = dice[i];
    return {x: to.left + to.width / 2 - box.left - die.offsetWidth / 2, y: to.top + to.height / 2 - box.top - die.offsetHeight / 2,
      turn: where === "table" ? TILT[(i + g.toss) % 5] : 0};
  }
  const at = ({x, y, turn}, lift = 0) => `translate(${x}px,${y - lift}px) rotate(${turn}deg)`;

  function layout(g) {
    if (!$("board").offsetWidth) return;
    const place = shownPlace(g);
    /* Die Ablage füllt sich von links, ohne Lücken */
    line = line.filter(i => place[i] === "kept");
    place.forEach((spot, i) => { if (spot === "kept" && !line.includes(i)) line.push(i); });
    /* Beim Zuschauen wandern die behaltenen Würfel nacheinander in die Ablage, so sieht man die Entscheidung */
    let carried = 0;
    dice.forEach((die, i) => {
      die.style.transitionDelay = !mine(g) && place[i] === "kept" && die.dataset.place !== "kept" ? `${carried++ * CARRY}ms` : "";
      die.dataset.place = place[i];
    });
    dice.forEach((die, i) => { die.style.transform = at(spot(g, i, place[i])); });
  }

  function render(g) {
    const place = shownPlace(g), my = mine(g), free = !rolling && !locked(), left = Rules.ROLLS - g.rolls;
    const fresh = shown !== null && g.toss > shown;
    if (rolling && (rolling.toss !== g.toss || rolling.turn !== g.turn)) stop();
    const visible = !$("board").hidden && !!$("board").offsetWidth;
    if (shown === null) { $("board").classList.add("still"); requestAnimationFrame(() => requestAnimationFrame(() => $("board").classList.remove("still"))); }
    shown = g.toss;
    dice.forEach((die, i) => {
      die.dataset.value = g.dice[i];
      die.firstChild.firstChild.style.transform = FRONT[g.dice[i] - 1];
      die.setAttribute("aria-label", T.dieLabel(g.dice[i], T.spots[place[i]]));
      die.classList.toggle("gone", g.rolls === 0);
      die.disabled = !canTap(g) || !!rolling;
    });
    /* Während des Falls wird nicht umgelegt, sonst springen die Würfel. Am Ende wird neu gezeichnet. */
    if (!rolling) layout(g);
    if (fresh && g.rolls > 0) throwDice(g, visible);
    const busyNow = !!rolling || !free;
    $("board").classList.toggle("mine", my);
    $("roll").hidden = !my || g.kept || left <= 0;
    $("roll").textContent = T.roll(Math.max(0, left));
    $("roll").disabled = busyNow || (g.rolls > 0 && place.every(p => p === "kept"));
    $("keep").hidden = !my || g.kept || g.rolls === 0;
    $("keep").classList.toggle("big", left <= 0);
    $("keep").disabled = busyNow;
    $("hint").textContent = g.phase !== "roll" ? "" : !my ? watching(g, place) : g.kept ? T.tapField : g.rolls === 0 ? T.firstRoll
      : left <= 0 ? T.lastRoll : place.every(p => p === "kept") ? T.allKept : T.tapDice;
    Coach.render(g);
  }

  /* Was die Person am Becher gerade tut */
  function watching(g, place) {
    const name = nameOf(Rules.active(g)), held = place.filter(p => p === "kept").length;
    if (g.kept) return T.seeking(name);
    if (rolling) return T.watching(name);
    if (!g.rolls) return T.shaking(name);
    return held ? T.holding(g.rolls, Rules.ROLLS, name, held) : T.thinking(g.rolls, Rules.ROLLS, name);
  }

  /* Der Becher schüttelt und kippt, dann fallen die geworfenen Würfel. Die Zahl steht schon fest. */
  function throwDice(g, visible) {
    const thrown = dice.filter((die, i) => g.place[i] === "table");
    /* Zusammen klingt es nur bei der Person, die würfelt, sonst scheppern im selben Raum alle Handys */
    const loudHere = solo || mine(g);
    if (calm.matches || !visible) { if (visible && loudHere) sound.hit(); return; }
    if (loudHere) sound.shake();
    for (const die of thrown) die.classList.add("falling");
    $("cup").animate({transform: ["rotate(0deg)", "rotate(-16deg)", "rotate(14deg)", "rotate(-14deg)", "rotate(12deg)", "rotate(105deg)", "rotate(0deg)"]},
      {duration: SHAKE + 250, easing: "ease-in-out"});
    const height = $("felt").offsetHeight + 60, runs = [];
    thrown.forEach((die, n) => {
      const i = +die.dataset.i, end = spot(g, i, "table"), delay = SHAKE + n * STAGGER, cube = die.firstChild.firstChild;
      const from = {x: end.x + (i - 2) * 14, y: end.y, turn: end.turn - 40};
      runs.push(die.animate([
        {transform: at(from, height), opacity: 0, offset: 0, easing: "linear"},
        {transform: at(from, height - 2), opacity: 1, offset: .02, easing: "cubic-bezier(.5,0,1,.6)"},
        {transform: at(end), offset: .55, easing: "ease-out"},
        {transform: at(end, 26), offset: .7, easing: "ease-in"},
        {transform: at(end), offset: .82, easing: "ease-out"},
        {transform: at(end, 9), offset: .91, easing: "ease-in"},
        {transform: at(end), opacity: 1, offset: 1}
      ], {duration: FALL, delay, fill: "backwards"}));
      const turn = (x, y, z) => `rotateX(${x}deg) rotateY(${y}deg) rotateZ(${z}deg) ${FRONT[g.dice[i] - 1]}`;
      cube.animate({transform: [turn(-720 - 360 * (i % 2), 360 * (i % 3 - 1), -360), turn(0, 0, 0)]},
        {duration: FALL * .82, delay, easing: "cubic-bezier(.2,.5,.4,1)", fill: "backwards"});
      if (loudHere) sound.hit((delay + FALL * .55) / 1000);
    });
    const run = rolling = {toss: g.toss, turn: g.turn};
    dice.forEach(die => { die.disabled = true; });
    $("roll").disabled = $("keep").disabled = true;
    Promise.all(runs.map(a => a.finished)).then(() => { if (rolling !== run) return; rolling = null; land(); if (seen) showGame(seen); }, () => {});
  }

  /* Liegende Würfel werden flach gezeichnet, so zeigt jeder Browser sicher die gewertete Zahl */
  const land = () => { for (const die of dice) die.classList.remove("falling"); };

  function stop() {
    rolling = null;
    land();
    for (const die of dice) for (const a of die.getAnimations({subtree: true})) a.cancel();
  }
  function reset() { stop(); shown = null; line = []; }

  $("roll").onclick = () => { if (seen && !rolling) act({do: "roll", place: shownPlace(seen)}); };
  $("keep").onclick = () => { if (seen && !rolling) act({do: "keep"}); };
  const relayout = () => { if (!rolling) layout(seen); };
  return {render, reset, pips, relayout, rolling: () => !!rolling};
})();
