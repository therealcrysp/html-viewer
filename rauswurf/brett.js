"use strict";
/* Das Brett: Boden, Schilder, 16 Kegel und die Kamerafahrt, die dem laufenden Stein folgt. */
const Board = (() => {
  const ZOOM = 2.2, SIZE = 11, REACH = 1.3;
  /* Rand rundum, sonst werden die Kegel der obersten Reihe abgeschnitten */
  const RIM = .4, SPAN = SIZE + 2 * RIM;
  /* Viertel 0 liegt unten links, jedes weitere entsteht durch Drehen im Uhrzeigersinn */
  const turned = ([x, y], q) => { for (let i = 0; i < q; i++) [x, y] = [10 - y, x]; return [x, y]; };
  const WAY = [[4, 10], [4, 9], [4, 8], [4, 7], [4, 6], [3, 6], [2, 6], [1, 6], [0, 6], [0, 5]];
  const PATH = [0, 1, 2, 3].flatMap(q => WAY.map(c => turned(c, q)));
  const GOAL = [[5, 9], [5, 8], [5, 7], [5, 6]], YARD = [[.9, 7.9], [2.1, 7.9], [.9, 9.1], [2.1, 9.1]];
  const field = $("field"), world = $("world");
  let side = 0, shown = null, marks = null, floorKey = "", running = null, flash = 0, mark = null;

  const floor = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  floor.setAttribute("viewBox", `${-RIM} ${-RIM} ${SPAN} ${SPAN}`); floor.setAttribute("aria-hidden", "true");
  const signs = [0, 1, 2, 3].map(() => make("p", "sign"));
  const pawns = [...Array(16).keys()].map(i => {
    const e = button("", "pawn"), hop = make("span", "hop");
    e.onclick = null; e.dataset.i = i; e.append(hop); return e;
  });
  const boom = make("span", "boom");
  boom.innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 2l10 30 32-14-20 28 27 14-32 4 8 32-25-23-25 23 8-32-32-4 27-14L8 18l32 14z" fill="#ffd23f" stroke="#16343a" stroke-width="4" stroke-linejoin="round"/></svg>';
  world.append(floor, ...signs, ...pawns, boom);

  /* Eigene Farbe immer unten links */
  const quarter = (g, p) => (p.spot - (g.cast.find(isMe)?.spot ?? 0) + 4) % 4;
  /* Mitte eines Orts in Feldern; k zählt nur im Haus */
  function cell(g, p, pos, k) {
    const q = quarter(g, p);
    const [x, y] = pos < 0 ? turned(YARD[k], q) : pos < 40 ? PATH[(q * 10 + pos) % 40] : turned(GOAL[pos - 40], q);
    return [x + .5, y + .5];
  }
  const unit = () => side * ZOOM / SPAN;
  const spot = ([x, y], lift = 0) => { const c = unit(); return `translate(${(x + RIM) * c - c * .99 / 2}px,${(y - lift + RIM) * c + c * .3 - c * 1.2}px)`; };
  const overview = () => `translate(0px,0px) scale(${1 / ZOOM})`;
  /* Kamera auf einen Punkt, so begrenzt, dass nie über den Rand hinaus zu sehen ist */
  function camera([x, y], dx = 0, dy = 0) {
    const c = unit(), limit = v => Math.min(0, Math.max(side - side * ZOOM, v));
    return `translate(${limit(side / 2 - (x + RIM) * c + dx)}px,${limit(side / 2 - (y + RIM) * c + dy)}px) scale(1)`;
  }

  function size() {
    side = field.clientWidth;
    world.style.width = world.style.height = `${side * ZOOM}px`;
    world.style.setProperty("--cell", `${unit()}px`);
    world.style.transform = overview();
  }

  function drawFloor(g) {
    const owner = q => g.cast.find(p => quarter(g, p) === q), tone = q => owner(q) ? `p${owner(q).tint}` : "free";
    const dot = ([x, y], cls, r = .43) => `<circle class="${cls}" cx="${x + .5}" cy="${y + .5}" r="${r}"/>`;
    let out = `<rect class="base" x="-.36" y="-.36" width="11.72" height="11.72" rx=".6"/><path class="trail" d="M${PATH.map(([x, y]) => `${x + .5} ${y + .5}`).join("L")}z"/>`;
    for (const q of [0, 1, 2, 3]) {
      const [x, y] = turned([1.5, 8.5], q);
      out += `<rect class="home ${tone(q)}" x="${x - .7}" y="${y - .7}" width="2.4" height="2.4" rx=".6"/>`;
      out += YARD.map(c => dot(turned(c, q), `yard ${tone(q)}`)).join("") + GOAL.map(c => dot(turned(c, q), `goal ${tone(q)}`, .4)).join("");
      out += WAY.map((c, i) => dot(turned(c, q), `way${i ? "" : ` start ${tone(q)}`}`)).join("");
    }
    floor.innerHTML = `${out}<g class="marks"></g>`;
    signs.forEach((sign, q) => { sign.hidden = !owner(q); sign.dataset.q = q; });
  }

  const drawMarks = list => { floor.querySelector(".marks").innerHTML = list.map(([x, y]) => `<circle class="mark" cx="${x}" cy="${y}" r=".47"/>`).join(""); };

  const whereText = pos => pos < 0 ? T.atHome : pos < 40 ? T.onWay(pos + 1) : T.atGoalField(pos - 39);
  const pawnOf = (i, k) => pawns[i * 4 + k];
  const stand = (e, at) => { e.style.transform = spot(at); e.style.zIndex = Math.round(at[1] * 10); };

  function place() {
    const g = shown;
    if (!g || !side) return;
    const me = Rules.active(g);
    pawns.forEach((e, n) => {
      const p = g.cast[n >> 2], k = n & 3;
      e.hidden = !p; if (!p) return;
      const can = !!marks && p === me && marks.includes(k);
      if (e.dataset.tint !== String(p.tint) || e.dataset.kind !== `${p.bot}${p.pet}`) {
        e.dataset.tint = p.tint; e.dataset.kind = `${p.bot}${p.pet}`;
        e.firstChild.replaceChildren(faceOf(p));
      }
      e.className = `pawn p${p.tint}${can ? " can" : ""}`;
      e.disabled = !can;
      e.dataset.at = p.at[k];
      e.setAttribute("aria-label", T.pawnLabel(nameOf(p), whereText(p.at[k])));
      stand(e, cell(g, p, p.at[k], k));
    });
    for (const p of g.cast) {
      const q = quarter(g, p), sign = signs[q];
      sign.textContent = nameOf(p);
      sign.className = `sign q${q} p${p.tint}${p === me && g.phase !== "over" ? " turn" : ""}${p.auto ? " auto" : ""}`;
    }
    const targets = marks ? marks.map(k => cell(g, me, Rules.landing(g, k), k)) : [];
    drawMarks(mark ? [...targets, mark] : targets);
  }

  /* Stand ohne Bewegung; allowed: Steine, die man antippen darf */
  function show(g, allowed = null) {
    shown = g; marks = allowed;
    const key = JSON.stringify([g.cast.map(p => [p.id, p.spot, p.tint]), g.cast.find(isMe)?.spot ?? 0]);
    if (key !== floorKey) { floorKey = key; drawFloor(g); }
    if (!side || side !== field.clientWidth) size();
    place();
  }

  function stop() {
    if (!running) return;
    const run = running; running = null;
    run.timers.forEach(clearTimeout);
    run.anims.forEach(a => a.cancel());
    place();
  }

  const unflash = () => { clearTimeout(flash); mark = null; };
  function reset() { stop(); unflash(); shown = marks = null; floorKey = ""; }

  /* Zug g.last zeigen. Stein und Kamera laufen auf derselben Zeitleiste. */
  function run(g) {
    stop();
    unflash();
    show(g);
    const last = g.last, i = g.cast.findIndex(p => p.id === last.id), p = g.cast[i];
    const goal = cell(g, p, last.to, last.k);
    if (calm.matches || document.hidden || !side) {
      /* Als Zustand gemerkt, sonst löscht das nächste Zeichnen die Markierung sofort */
      mark = goal; place(); flash = setTimeout(() => { mark = null; place(); }, 900);
      return Promise.resolve();
    }
    const home = cell(g, p, -1, last.k);
    const points = last.from < 0 ? [home, [(home[0] + goal[0]) / 2, (home[1] + goal[1]) / 2], goal]
      : [...Array(last.to - last.from + 1).keys()].map(s => cell(g, p, last.from + s, last.k));
    const PACE = Lead.PACE, long = Lead.span(last), count = points.length - 1, arrive = PACE.in + count * PACE.step;
    const off = ms => Math.min(1, ms / long), mover = pawnOf(i, last.k), here = running = {timers: [], anims: []};
    const play = (e, frames) => { here.anims.push(e.animate(frames, {duration: long, fill: "backwards"})); };
    const later = (ms, work) => here.timers.push(setTimeout(work, ms));
    mover.style.zIndex = 500;

    const walk = [{transform: spot(points[0]), offset: 0}, {transform: spot(points[0]), offset: off(PACE.in)}];
    const hops = [{transform: "none", offset: 0}, {transform: "none", offset: off(PACE.in)}];
    const cam = [{transform: overview(), offset: 0, easing: "ease-in-out"}, {transform: camera(points[0]), offset: off(PACE.in)}];
    points.slice(1).forEach((at, n) => {
      const s = n + 1, when = PACE.in + s * PACE.step, next = points[s + 1];
      walk.push({transform: spot(at), offset: off(when)});
      hops.push({transform: `translateY(${-unit() * .45}px)`, offset: off(when - PACE.step / 2), easing: "ease-in"}, {transform: "none", offset: off(when), easing: "ease-out"});
      /* Mittel aus vorigem, jetzigem und nächstem Feld, das macht die Ecken weich */
      const mid = next ? [0, 1].map(a => (points[s - 1][a] + at[a] + next[a]) / 3) : at;
      cam.push({transform: camera(mid), offset: off(when)});
      later(when, () => sound.hop(s));
    });
    walk.push({transform: spot(goal), offset: 1});
    hops.push({transform: "none", offset: 1});
    if (last.from < 0) later(PACE.in, sound.out);
    if (last.to >= 40) later(arrive, sound.home);
    if (last.hit) {
      [[40, 9, -7], [90, -9, 6], [140, 6, -3], [200, 0, 0]].forEach(([ms, x, y]) => cam.push({transform: camera(goal, x, y), offset: off(arrive + ms)}));
      cam.push({transform: camera(goal), offset: off(arrive + PACE.hit)});
      const v = g.cast.findIndex(q => q.id === last.hit.id), victim = pawnOf(v, last.hit.k), back = cell(g, g.cast[v], -1, last.hit.k);
      const flyFrom = off(arrive + 150), flyTo = off(arrive + PACE.hit), middle = [(goal[0] + back[0]) / 2, (goal[1] + back[1]) / 2];
      play(victim, [{transform: spot(goal), offset: 0}, {transform: spot(goal), offset: flyFrom, easing: "ease-out"},
        {transform: spot(middle, 2.2), offset: (flyFrom + flyTo) / 2, easing: "ease-in"}, {transform: spot(back), offset: flyTo}, {transform: spot(back), offset: 1}]);
      play(victim.firstChild, [{transform: "rotate(0deg)", offset: 0}, {transform: "rotate(0deg)", offset: flyFrom}, {transform: "rotate(720deg)", offset: flyTo}, {transform: "rotate(720deg)", offset: 1}]);
      boom.style.transform = `translate(${(goal[0] - .9 + RIM) * unit()}px,${(goal[1] - 1.2 + RIM) * unit()}px) scale(0)`;
      play(boom, [{transform: boom.style.transform, offset: 0}, {transform: boom.style.transform, offset: off(arrive)},
        {transform: boom.style.transform.replace("scale(0)", "scale(1)"), offset: off(arrive + 120)},
        {transform: boom.style.transform.replace("scale(0)", "scale(1.15) rotate(20deg)"), offset: off(arrive + 360)}, {transform: boom.style.transform, offset: off(arrive + 520)}, {transform: boom.style.transform, offset: 1}]);
      later(arrive, sound.kick);
    } else cam.push({transform: camera(goal), offset: off(arrive)});
    cam.at(-1).easing = "ease-in-out";
    cam.push({transform: overview(), offset: 1});
    play(mover, walk); play(mover.firstChild, hops); play(world, cam);

    const end = Promise.allSettled(here.anims.map(a => a.finished));
    const limit = new Promise(done => setTimeout(done, long + 500));
    return Promise.race([end, limit]).then(() => { if (running === here) stop(); });
  }

  /* Ein Tipp irgendwo zählt für den nächsten erlaubten Stein in der Nähe, die Felder sind auf Handys klein */
  field.onclick = e => {
    if (!marks || running) return;
    const own = e.target.closest?.(".pawn");
    let best = null, near = REACH * field.clientWidth / SPAN;
    if (e.detail === 0) best = own && !own.disabled ? own : null;
    else for (const pawn of pawns) {
      if (pawn.hidden || pawn.disabled) continue;
      const r = pawn.getBoundingClientRect(), d = Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2);
      if (d <= near) [best, near] = [pawn, d];
    }
    if (best) api.onPick(best.dataset.i & 3);
  };

  new ResizeObserver(() => {
    if (!field.clientWidth || field.clientWidth === side) return;
    size();
    if (running) stop(); else place();
  }).observe(field);

  const api = {show, run, reset, onPick: () => {}};
  return api;
})();
