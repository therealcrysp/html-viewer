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
  /* Kompassstern in der Mitte und Wellen auf der Schatzkarte */
  const STAR = "M5.5 5.06l.11 .33l.33 .11l-.33 .11l-.11 .33l-.11 -.33l-.33 -.11l.33 -.11z";
  const WAVES = [...Array(22).keys()].map(i => `M${i * 397 % 1040 / 100} ${i * 233 % 1060 / 100}q.2 -.16 .4 0t.4 0`).join("");
  const field = $("field"), world = $("world");
  let side = 0, shown = null, marks = null, floorKey = "", running = null, flash = 0, mark = null;

  const floor = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  floor.setAttribute("viewBox", `${-RIM} ${-RIM} ${SPAN} ${SPAN}`); floor.setAttribute("aria-hidden", "true");
  /* Liegt über den Steinen: Zeichen für Schläge und die Augenzahl der Ziele */
  const above = floor.cloneNode(); above.setAttribute("class", "above");
  const signs = [0, 1, 2, 3].map(() => make("p", "sign"));
  const pawns = [...Array(16).keys()].map(i => {
    const e = button("", "pawn"), hop = make("span", "hop");
    e.onclick = null; e.dataset.i = i; e.append(hop); return e;
  });
  const boom = make("span", "boom");
  boom.innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 2l10 30 32-14-20 28 27 14-32 4 8 32-25-23-25 23 8-32-32-4 27-14L8 18l32 14z" fill="#ffd23f" stroke="#16343a" stroke-width="4" stroke-linejoin="round"/></svg>';
  world.append(floor, ...signs, ...pawns, above, boom);

  /* Eigene Farbe immer unten links */
  const quarter = (g, p) => (p.spot - (g.cast.find(isMe)?.spot ?? 0) + 4) % 4;
  /* Gefangene stehen neben dem Haus des Fängers: erst die äußere, dann die innere Spalte. Nicht mitgedreht, sonst lägen sie unter den Schildern. */
  function prison(g, p, h, k) {
    const n = g.cast.length, q = quarter(g, g.cast[h]), s = ((g.cast.indexOf(p) - h + n) % n - 1) * 4 + k, x = s < 6 ? .4 : 3.6;
    return [q >= 2 ? 11 - x : x, (q === 0 || q === 3 ? 7.7 : 1.1) + .42 * (s % 6)];
  }
  /* Mitte eines Orts in Feldern; k zählt nur im Haus und in Gefangenschaft */
  function cell(g, p, pos, k) {
    if (pos < -1) return prison(g, p, -2 - pos, k);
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
    const dot = ([x, y], cls, r = .41) => `<circle class="${cls}" cx="${x + .5}" cy="${y + .5}" r="${r}"/>`;
    let out = `<rect class="base" x="-.36" y="-.36" width="11.72" height="11.72" rx=".3"/><path class="waves" d="${WAVES}"/><path class="star" d="${STAR}"/><path class="trail" d="M${PATH.map(([x, y]) => `${x + .5} ${y + .5}`).join("L")}z"/>`;
    for (const q of [0, 1, 2, 3]) {
      const [x, y] = turned([1.5, 8.5], q).map(v => v + .5);
      out += `<path class="home ${tone(q)}" d="M${x - 1} ${y - .1}q-.1 -.9 .9 -.92q1.1 -.1 1.08 .8q.22 .9 -.84 1.2q-1.16 .14 -1.14 -1.08z"/><path class="cross ${tone(q)}" d="M${x - .3} ${y - .3}l.6 .6m0 -.6l-.6 .6"/>`;
      out += YARD.map(c => dot(turned(c, q), `yard ${tone(q)}`)).join("") + GOAL.map(c => dot(turned(c, q), `goal ${tone(q)}`, .4)).join("");
      out += WAY.map((c, i) => dot(turned(c, q), `way${i ? "" : ` start ${tone(q)}`}`)).join("");
    }
    floor.innerHTML = `${out}<g class="marks"></g>`;
    signs.forEach((sign, q) => { sign.hidden = !owner(q); sign.dataset.q = q; });
  }

  const ring = ([x, y], cls, r) => `<circle class="${cls}" cx="${x}" cy="${y}" r="${r}"/>`;
  /* Wohin jeder erlaubte Zug führt: eine Spur vom Stein und das unterlegte Zielfeld, der gewählte Würfel kräftig, der andere gestrichelt.
     Lässt sich dort schlagen, liegt ein Ring mit Warnzeichen über dem fremden Stein, sonst würde er ihn verdecken. */
  function drawMarks(g, me) {
    let under = "", over = "";
    const list = marks?.list || [], two = new Set(list.map(o => o.d)).size > 1;
    for (const o of list) {
      const from = me.at[o.k], goal = cell(g, me, o.to, o.k), [x, y] = goal, other = o.d === marks.die ? "" : " other";
      const hit = o.to >= 0 && !!Rules.struck(g, me, o.to), kind = `p${me.tint}${other}${hit ? " hit" : ""}`;
      const way = from < 0 || o.to < 0 ? [cell(g, me, from, o.k), goal] : [...Array(o.to - from + 1).keys()].map(s => cell(g, me, from + s, o.k));
      under += `<polyline class="reach ${kind}${o.to < 0 ? " buy" : ""}" points="${way.join(" ")}"/>${ring(goal, "glow", .47)}${ring(goal, `mark ${kind}`, .47)}`;
      if (hit) over += `<g class="strike${other}">${ring(goal, "halo", .6)}${ring(goal, "ring", .6)}</g><g class="alarm" transform="translate(${x + .5} ${y - .62})"><path d="M0 -.34l.1 .15l.18 -.05l-.04 .18l.16 .1l-.16 .1l.04 .18l-.18 -.04l-.1 .15l-.1 -.15l-.18 .04l.04 -.18l-.16 -.1l.16 -.1l-.04 -.18l.18 .05z"/><path class="bang" d="M-.045 -.16h.09l-.02 .2h-.05zM-.04 .09h.08v.08h-.08z"/></g>`;
      if (two) { const px = x + (o.d ? .38 : -.38); over += `<g class="eyes p${me.tint}${other}">${ring([px, y + .36], "", .23)}<text x="${px}" y="${y + .49}">${g.dice[o.d]}</text></g>`; }
    }
    floor.querySelector(".marks").innerHTML = under + (mark ? ring(mark, "mark", .47) : "");
    above.innerHTML = over;
  }

  const whereText = (g, pos) => pos < -1 ? T.heldBy(nameOf(g.cast[-2 - pos])) : pos < 0 ? T.atHome : pos < 40 ? T.onWay(pos + 1) : T.atGoalField(pos - 39);
  const pawnOf = (i, k) => pawns[i * 4 + k];
  const stand = (e, at) => { e.style.transform = spot(at); e.style.zIndex = Math.round(at[1] * 10); };

  function place() {
    const g = shown;
    if (!g || !side) return;
    const me = Rules.active(g);
    pawns.forEach((e, n) => {
      const p = g.cast[n >> 2], k = n & 3;
      e.hidden = !p; if (!p) return;
      const can = !!marks && p === me && marks.list.some(o => o.k === k && o.d === marks.die);
      if (e.dataset.tint !== String(p.tint) || e.dataset.kind !== `${p.bot}${p.pet}`) {
        e.dataset.tint = p.tint; e.dataset.kind = `${p.bot}${p.pet}`;
        e.firstChild.replaceChildren(faceOf(p));
      }
      e.className = `pawn p${p.tint}${can ? " can" : ""}${p.at[k] < -1 ? " held" : ""}`;
      e.disabled = !can;
      e.dataset.at = p.at[k];
      e.setAttribute("aria-label", T.pawnLabel(nameOf(p), whereText(g, p.at[k])));
      stand(e, cell(g, p, p.at[k], k));
    });
    g.cast.forEach((p, i) => {
      const q = quarter(g, p), sign = signs[q], eye = g.eyes?.[i];
      sign.textContent = eye > 0 ? `${eye} · ${nameOf(p)}` : nameOf(p);
      sign.className = `sign q${q} p${p.tint}${p === me && g.phase !== "over" ? " turn" : ""}${p.auto ? " auto" : ""}${eye === -1 ? " out" : ""}`;
    });
    drawMarks(g, me);
  }

  /* Stand ohne Bewegung; allowed: {list: alle Möglichkeiten, die die eigene Person gerade hat, die: gewählter Würfel} */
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
  function reset() { stop(); unflash(); shown = marks = null; floorKey = ""; above.innerHTML = ""; }

  /* Fertig, wenn alle Animationen durch sind, spätestens kurz danach */
  function finish(here, long) {
    const end = Promise.allSettled(here.anims.map(a => a.finished));
    const limit = new Promise(done => setTimeout(done, long + 500));
    return Promise.race([end, limit]).then(() => { if (running === here) stop(); });
  }

  /* Freikauf: in der Gesamtansicht fliegt der Stein im Bogen vom Fänger ins eigene Haus */
  function release(mover, from, goal) {
    const long = Lead.PACE.buy, here = running = {timers: [], anims: []}, timing = {duration: long, easing: "ease-in-out", fill: "backwards"};
    mover.style.zIndex = 500;
    sound.out();
    here.anims.push(mover.animate([{transform: spot(from)}, {transform: spot([(from[0] + goal[0]) / 2, (from[1] + goal[1]) / 2], 2.2)}, {transform: spot(goal)}], timing));
    here.anims.push(mover.firstChild.animate([{scale: .7}, {scale: 1}], timing));
    return finish(here, long);
  }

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
    if (last.from < -1) return release(pawnOf(i, last.k), cell(g, p, last.from, last.k), goal);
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
      const v = g.cast.findIndex(q => q.id === last.hit.id), victim = pawnOf(v, last.hit.k), pos = g.cast[v].at[last.hit.k], back = cell(g, g.cast[v], pos, last.hit.k);
      /* Das Gitter kommt erst bei der Landung */
      if (pos < -1) { victim.classList.remove("held"); later(arrive + PACE.hit, () => victim.classList.add("held")); }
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
    return finish(here, long);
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
