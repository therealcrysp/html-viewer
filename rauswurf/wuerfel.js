"use strict";
/* Der eine Würfel als 3D-Körper. Er liegt auf der Matte in der Farbe dessen, der dran ist, und fällt bei jedem Wurf. */
const Dice = (() => {
  const PIPS = [[5], [1, 9], [1, 5, 9], [1, 3, 7, 9], [1, 3, 5, 7, 9], [1, 3, 4, 6, 7, 9]];
  /* Drehung, bei der die Zahl vorne liegt, Index ist Zahl - 1 */
  const FRONT = ["rotateX(0deg)", "rotateY(-90deg)", "rotateX(-90deg)", "rotateX(90deg)", "rotateY(90deg)", "rotateY(180deg)"];
  const FALL = 750;
  let run = null;

  const pips = value => {
    const face = make("span", `side f${value}`);
    face.append(...PIPS[value - 1].map(at => { const dot = make("b"); dot.style.gridArea = `${Math.ceil(at / 3)}/${(at - 1) % 3 + 1}`; return dot; }));
    return face;
  };
  const die = make("div", "die off"), spin = make("span", "spin"), cube = make("span", "cube");
  die.id = "die"; die.setAttribute("role", "img");
  cube.append(...[1, 2, 3, 4, 5, 6].map(pips)); spin.append(cube); die.append(spin); $("mat").append(die);

  /* Liegende Würfel werden flach gezeichnet, so zeigt jeder Browser sicher die gewertete Zahl */
  function show(value, on) {
    die.classList.remove("falling");
    die.classList.toggle("off", !on);
    die.dataset.value = value;
    cube.style.transform = FRONT[value - 1];
    die.setAttribute("aria-label", on ? T.dieLabel(value) : T.dieWaiting);
  }

  function stop() {
    if (!run) return;
    const old = run; run = null;
    old.anims.forEach(a => a.cancel());
  }

  /* Fällt und zeigt am Ende value; vorher steht die Zahl nirgends */
  function fall(value) {
    stop();
    if (calm.matches || document.hidden || !die.offsetWidth) { show(value, true); return Promise.resolve(); }
    const here = run = {anims: []};
    delete die.dataset.value;
    die.setAttribute("aria-label", T.dieRolling);
    die.classList.remove("off");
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
    ], {duration: FALL, fill: "backwards"}));
    const turn = (x, y, z) => `rotateX(${x}deg) rotateY(${y}deg) rotateZ(${z}deg) ${FRONT[value - 1]}`;
    here.anims.push(cube.animate({transform: [turn(-720, 360, -360), turn(0, 0, 0)]}, {duration: FALL * .82, easing: "cubic-bezier(.2,.5,.4,1)", fill: "backwards"}));
    const end = Promise.allSettled(here.anims.map(a => a.finished));
    const limit = new Promise(done => setTimeout(done, FALL + 500));
    return Promise.race([end, limit]).then(() => { if (run !== here) return; run = null; show(value, true); });
  }

  const reset = () => { stop(); show(1, false); };
  return {show, fall, reset};
})();
