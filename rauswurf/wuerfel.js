"use strict";
/* Die Würfel als 3D-Körper, klassisch einer, russisch zwei. Sie liegen auf der Matte in der Farbe dessen, der dran ist, und fallen bei jedem Wurf. */
const Dice = (() => {
  const PIPS = [[5], [1, 9], [1, 5, 9], [1, 3, 7, 9], [1, 3, 5, 7, 9], [1, 3, 4, 6, 7, 9]];
  /* Drehung, bei der die Zahl vorne liegt, Index ist Zahl - 1 */
  const FRONT = ["rotateX(0deg)", "rotateY(-90deg)", "rotateX(-90deg)", "rotateX(90deg)", "rotateY(90deg)", "rotateY(180deg)"];
  const FALL = 750, LAG = 80, STATES = ["off", "used", "picked", "can"];
  let run = null;

  const pips = value => {
    const face = make("span", `side f${value}`);
    face.append(...PIPS[value - 1].map(at => { const dot = make("b"); dot.style.gridArea = `${Math.ceil(at / 3)}/${(at - 1) % 3 + 1}`; return dot; }));
    return face;
  };
  const dice = ["die", "die2"].map((id, d) => {
    const die = make("div", "die off"), spin = make("span", "spin"), cube = make("span", "cube");
    die.id = id; die.setAttribute("role", "img"); die.hidden = d > 0;
    cube.append(...[1, 2, 3, 4, 5, 6].map(pips)); spin.append(cube); die.append(spin); $("mat").append(die);
    die.onclick = () => { if (die.classList.contains("can")) api.onPick(d); };
    die.onkeydown = e => { if (e.key !== "Enter" && e.key !== " ") return; e.preventDefault(); die.onclick(); };
    return {die, cube};
  });

  /* Wählbare Würfel sind Knöpfe, alle anderen nur Bilder */
  function role(die, can, picked) {
    die.setAttribute("role", can ? "button" : "img");
    for (const [name, value] of [["tabindex", "0"], ["aria-pressed", String(picked)]]) can ? die.setAttribute(name, value) : die.removeAttribute(name);
  }

  /* list: je sichtbarem Würfel {value, off, used, picked, can}. Liegende Würfel werden flach gezeichnet, so zeigt jeder Browser sicher die gewertete Zahl */
  function show(list) {
    dice.forEach(({die, cube}, d) => {
      const s = list[d];
      die.hidden = !s; if (!s) return;
      die.classList.remove("falling");
      for (const name of STATES) die.classList.toggle(name, !!s[name]);
      die.dataset.value = s.value;
      cube.style.transform = FRONT[s.value - 1];
      role(die, !!s.can, !!s.picked);
      die.setAttribute("aria-label", s.off ? T.dieWaiting : s.used ? T.dieUsed(s.value) : T.dieLabel(s.value));
    });
  }

  function stop() {
    if (!run) return;
    const old = run; run = null;
    old.anims.forEach(a => a.cancel());
  }

  /* Fällt und zeigt am Ende die Zahlen; vorher stehen sie nirgends. Der zweite Würfel fällt kurz nach dem ersten. */
  function fall(values) {
    stop();
    const list = values.map(value => ({value}));
    if (calm.matches || document.hidden || !dice[0].die.offsetWidth) { show(list); return Promise.resolve(); }
    const here = run = {anims: []};
    dice.forEach(({die, cube}, d) => {
      die.hidden = d >= values.length; if (die.hidden) return;
      const value = values[d], delay = d * LAG;
      delete die.dataset.value;
      die.setAttribute("aria-label", T.dieRolling);
      role(die, false, false);
      die.classList.remove(...STATES);
      die.classList.add("falling");
      cube.style.transform = FRONT[value - 1];
      here.anims.push(die.animate([
        {transform: "translate(-30px,-90px)", opacity: 0, offset: 0},
        {transform: "translate(-28px,-86px)", opacity: 1, offset: .04, easing: "cubic-bezier(.5,0,1,.6)"},
        {transform: "none", offset: .55, easing: "ease-out"},
        {transform: "translate(0,-22px)", offset: .7, easing: "ease-in"},
        {transform: "none", offset: .82, easing: "ease-out"},
        {transform: "translate(0,-8px)", offset: .91, easing: "ease-in"},
        {transform: "none", opacity: 1, offset: 1}
      ], {duration: FALL, delay, fill: "backwards"}));
      const turn = (x, y, z) => `rotateX(${x}deg) rotateY(${y}deg) rotateZ(${z}deg) ${FRONT[value - 1]}`;
      here.anims.push(cube.animate({transform: [turn(-720, 360, -360), turn(0, 0, 0)]}, {duration: FALL * .82, delay, easing: "cubic-bezier(.2,.5,.4,1)", fill: "backwards"}));
    });
    const end = Promise.allSettled(here.anims.map(a => a.finished));
    const limit = new Promise(done => setTimeout(done, FALL + 500));
    return Promise.race([end, limit]).then(() => { if (run !== here) return; run = null; show(list); });
  }

  const reset = () => { stop(); show([{value: 1, off: true}]); };
  const api = {show, fall, reset, onPick: () => {}};
  return api;
})();
