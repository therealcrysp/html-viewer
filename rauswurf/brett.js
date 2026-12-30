"use strict";
/* Das Brett: Boden, Schilder, 16 Kegel und die Kamerafahrt, die dem laufenden Stein folgt. */
const Board = (() => {
  const ZOOM = 2.2, SIZE = 11, REACH = 1.3;
  /* Beim Schlag prügelt erst die Wolke, den Rest von Lead.PACE.hit läuft der Geschlagene heim oder in den Knast; FADE: so lange verzieht sie sich */
  const MARCH = 1400, FADE = 220;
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
  /* side: Breite des Bretts, tall: Höhe des Fensters darum; gezoomt nutzt die Kamera die ganze Höhe */
  let side = 0, tall = 0, shown = null, marks = null, floorKey = "", running = null, flash = 0, mark = null, still = 0;

  const floor = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  floor.setAttribute("viewBox", `${-RIM} ${-RIM} ${SPAN} ${SPAN}`); floor.setAttribute("aria-hidden", "true");
  /* Liegt über den Steinen: Zeichen für Schläge und die Augenzahl der Ziele */
  const above = floor.cloneNode(); above.setAttribute("class", "above");
  const signs = [0, 1, 2, 3].map(() => make("p", "sign"));
  const pawns = [...Array(16).keys()].map(i => {
    const e = button("", "pawn"), hop = make("span", "hop");
    e.onclick = null; e.dataset.i = i; e.append(hop); return e;
  });
  /* Die Prügelwolke: Staub, Sterne und Geschrei. Die Ränder entstehen, indem die Füllung über den Umrissen liegt. */
  const PUFFS = [[0, 0, 30], [-24, -10, 18], [22, -16, 19], [26, 12, 18], [-20, 16, 20], [2, 25, 17], [-2, -24, 18], [37, -2, 11], [-38, 4, 12]];
  const WORDS = [[-22, -37], [25, 9], [-11, 42]];
  const puffs = cls => PUFFS.map(([x, y, r]) => `<circle class="${cls}" cx="${x}" cy="${y}" r="${r}"/>`).join("");
  const star = turn => `<g transform="rotate(${turn}) translate(48 0)"><path class="star" d="M0 -9l2.6 6l6.4 .6l-4.8 4.3l1.4 6.3l-5.6 -3.3l-5.6 3.3l1.4 -6.3l-4.8 -4.3l6.4 -.6z"/></g>`;
  const brawl = make("span", "brawl");
  brawl.innerHTML = `<svg viewBox="-60 -60 120 120" aria-hidden="true"><g class="dust">${puffs("edge")}${puffs("puff")}<path class="swirl" d="M-30 -6q6 -14 18 -8M10 -22q16 -2 18 12M-20 18q8 12 22 6M14 18q10 0 12 -10M-6 -2q10 -10 16 2q-2 10 -12 6"/></g>${[-78, -18, 45, 118, 172, 222].map(star).join("")}${WORDS.map(([x, y], i) => `<g transform="translate(${x} ${y})"><g class="word"><text y="6">${T.brawl[i]}</text></g></g>`).join("")}</svg>`;
  world.append(floor, ...signs, ...pawns, above, brawl);

  /* Eigene Farbe immer unten links */
  const quarter = (g, p) => (p.spot - (g.cast.find(isMe)?.spot ?? 0) + 4) % 4;
  /* Das Gefängnis des Fängers g.cast[h] steht klein neben seinem Haus, immer gleich groß: je Besitzer der Gefangenen ein Fenster,
     mehrere Gefangene desselben Besitzers zählt eine Zahl. Nicht mitgedreht, sonst läge es unter den Schildern. mine: zählt auch ohne Gefangenen. */
  function jail(g, h, mine) {
    const q = quarter(g, g.cast[h]), x = q < 2 ? .34 : SIZE - .34, top = (q === 0 || q === 3 ? 9 : 2) - .9;
    const owners = g.cast.filter(p => p === mine || p.at.includes(-2 - h)), n = owners.length;
    /* Ein großes Fenster, zwei übereinander oder zwei kleine über einem breiten */
    const slot = i => n < 2 ? {x, y: top + 1.1, w: 1.04, h: 1.28}
      : n > 2 && i < 2 ? {x: x + (i ? .27 : -.27), y: top + .77, w: .5, h: .62}
      : {x, y: top + .77 + Math.min(i, 1) * .66, w: 1.04, h: .62};
    return {owners, x, top, bottom: top + 1.8, slot};
  }
  function drawJails(g) {
    floor.querySelector(".jails").innerHTML = g.cast.map((captor, h) => {
      const {owners, x, top, bottom, slot} = jail(g, h), wall = top + .4;
      if (!owners.length) return "";
      const holes = owners.map((p, i) => { const s = slot(i); return `<rect class="hole p${p.tint}" x="${s.x - s.w / 2}" y="${s.y - s.h / 2}" width="${s.w}" height="${s.h}" rx=".1"/>`; });
      return `<g class="jail p${captor.tint}"><rect class="wall" x="${x - .6}" y="${wall}" width="1.2" height="${bottom - wall}" rx=".08"/><path class="roof" d="M${x - .66} ${wall + .06}L${x} ${top}L${x + .66} ${wall + .06}z"/><path class="key" d="M${x - .035} ${top + .26}l-.035 .14h.14l-.035 -.14a.095 .095 0 1 0 -.07 0z"/>${holes.join("")}</g>`;
    }).join("");
  }
  /* Mitte eines Orts in Feldern; k zählt nur im Haus */
  function cell(g, p, pos, k) {
    if (pos < -1) {
      /* Der Punkt unter dem Fenster, denn ein Stein steht .3 Felder über seinem Punkt mittig */
      const {owners, slot} = jail(g, -2 - pos, p), {x, y} = slot(owners.indexOf(p));
      return [x, y + .3];
    }
    const q = quarter(g, p);
    const [x, y] = pos < 0 ? turned(YARD[k], q) : pos < 40 ? PATH[(q * 10 + pos) % 40] : turned(GOAL[pos - 40], q);
    return [x + .5, y + .5];
  }
  const unit = () => side * ZOOM / SPAN;
  const spot = ([x, y], lift = 0) => { const c = unit(); return `translate(${(x + RIM) * c - c * .99 / 2}px,${(y - lift + RIM) * c + c * .3 - c * 1.2}px)`; };
  const overview = () => `translate(0px,0px) scale(${1 / ZOOM})`;
  /* Kamera auf einen Punkt, so begrenzt, dass nie über den Rand hinaus zu sehen ist */
  function camera([x, y], dx = 0, dy = 0) {
    const c = unit(), limit = (v, span) => Math.min(0, Math.max(span - side * ZOOM, v));
    return `translate(${limit(side / 2 - (x + RIM) * c + dx, side)}px,${limit(tall / 2 - (y + RIM) * c + dy, tall)}px) scale(1)`;
  }

  function size() {
    side = field.clientWidth;
    tall = field.clientHeight;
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
    floor.innerHTML = `${out}<g class="jails"></g><g class="marks"></g>`;
    signs.forEach((sign, q) => { sign.hidden = !owner(q); sign.dataset.q = q; });
  }

  const ring = ([x, y], cls, r) => `<circle class="${cls}" cx="${x}" cy="${y}" r="${r}"/>`;
  /* Ring mit Warnzeichen über einem Stein, der geschlagen werden kann; side: Seite des Zeichens */
  const circle = ([x, y], cls) => `<g class="strike${cls}">${ring([x, y], "halo", .6)}${ring([x, y], "ring", .6)}</g>`;
  const alarm = ([x, y], side = 1) => `<g class="alarm" transform="translate(${x + .5 * side} ${y - .62})"><path d="M0 -.34l.1 .15l.18 -.05l-.04 .18l.16 .1l-.16 .1l.04 .18l-.18 -.04l-.1 .15l-.1 -.15l-.18 .04l.04 -.18l-.16 -.1l.16 -.1l-.04 -.18l.18 .05z"/><path class="bang" d="M-.045 -.16h.09l-.02 .2h-.05zM-.04 .09h.08v.08h-.08z"/></g>`;
  const threat = (at, cls) => circle(at, cls) + alarm(at);
  const badge = (x, y, cls, n) => `<g class="eyes ${cls}">${ring([x, y], "", .23)}<text x="${x}" y="${y + .13}">${n}</text></g>`;
  /* Der Spieler am Zug, dessen Stein noch auf dem Zwischenfeld steht, sonst null */
  const waiting = g => g.open === undefined || g.open === null ? null : g.cast[(g.first + g.turn) % g.cast.length];
  /* Wohin jeder erlaubte Zug führt: eine Spur vom Stein und das unterlegte Zielfeld, der gewählte Würfel kräftig, der andere gestrichelt.
     Lässt sich dort schlagen, liegt ein Ring mit Warnzeichen über dem fremden Stein, sonst würde er ihn verdecken. */
  function drawMarks(g, me) {
    let under = "", over = "";
    const list = marks?.list || [], two = new Set(list.map(o => o.d)).size > 1;
    for (const o of list) {
      const from = me.at[o.k], goal = cell(g, me, o.to, o.k), [x, y] = goal, other = o.d === marks.die ? "" : " other";
      const hit = Rules.strikes(g, o), kind = `p${me.tint}${other}${hit ? " hit" : ""}`;
      const way = from < 0 || o.to < 0 ? [cell(g, me, from, o.k), goal] : [...Array(o.to - from + 1).keys()].map(s => cell(g, me, from + s, o.k));
      under += `<polyline class="reach ${kind}${o.to < 0 ? " buy" : ""}" points="${way.join(" ")}"/>${ring(goal, "glow", .47)}${ring(goal, `mark ${kind}`, .47)}`;
      if (hit) over += threat(goal, other);
      if (two) over += badge(x + (o.d ? .38 : -.38), y + .36, `p${me.tint}${other}`, g.dice[o.d]);
    }
    /* Wohin derselbe Stein mit beiden Würfeln käme */
    for (const s of marks?.sums || []) {
      const goal = cell(g, me, s.to, s.k), [x, y] = goal;
      under += `<polyline class="onward p${me.tint}" points="${[...Array(s.to - s.via + 1).keys()].map(n => cell(g, me, s.via + n, s.k)).join(" ")}"/>${ring(goal, `total p${me.tint}`, .47)}`;
      if (Rules.struck(g, me, s.to)) over += threat(goal, "");
      over += badge(x, y + .44, `p${me.tint} sum`, g.dice[0] + g.dice[1]);
    }
    const late = waiting(g);
    if (late && Rules.struck(g, late, late.at[g.open])) {
      /* Offener Schlag: der Ring liegt unter beiden Steinen, sonst sähe man den wartenden nicht */
      const at = cell(g, late, late.at[g.open], g.open);
      under += circle(at, " other");
      over += alarm(at, -1);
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
      const inside = p.at[k] < -1 ? p.at.filter(a => a === p.at[k]).length : 0;
      if (inside) {
        const {owners, slot} = jail(g, -2 - p.at[k]), {w, h} = slot(owners.indexOf(p));
        e.style.setProperty("--wid", w); e.style.setProperty("--win", h);
        e.classList.toggle("narrow", w < 1);
      }
      inside > 1 ? e.firstChild.dataset.n = inside : delete e.firstChild.dataset.n;
      e.setAttribute("aria-label", T.pawnLabel(nameOf(p), whereText(g, p.at[k])));
      const at = cell(g, p, p.at[k], k);
      /* Solange sein Schlag offen ist, steht der Stein versetzt und vor dem getroffenen */
      const late = p === waiting(g) && k === g.open;
      stand(e, late ? [at[0] + .36, at[1] - .42] : at);
      if (late) e.style.zIndex = 300;
    });
    g.cast.forEach((p, i) => {
      const q = quarter(g, p), sign = signs[q], eye = g.eyes?.[i];
      sign.textContent = eye > 0 ? `${eye} · ${nameOf(p)}` : nameOf(p);
      sign.className = `sign q${q} p${p.tint}${p === me && g.phase !== "over" ? " turn" : ""}${p.auto ? " auto" : ""}${eye === -1 ? " out" : ""}`;
    });
    drawJails(g);
    drawMarks(g, me);
  }

  /* Stand ohne Bewegung; allowed: {list: alle Möglichkeiten, die die eigene Person gerade hat, die: gewählter Würfel} */
  function show(g, allowed = null) {
    shown = g;
    /* Je Stein und Summenziel nur einmal, mit dem gewählten Würfel zuerst */
    const sums = allowed ? Rules.sums(g).sort((a, b) => (b.d === allowed.die) - (a.d === allowed.die)) : [];
    marks = allowed && {...allowed, sums: sums.filter((s, i) => sums.findIndex(t => t.k === s.k && t.to === s.to) === i)};
    const key = JSON.stringify([g.cast.map(p => [p.id, p.spot, p.tint]), g.cast.find(isMe)?.spot ?? 0]);
    if (key !== floorKey) { floorKey = key; drawFloor(g); }
    if (!side || side !== field.clientWidth || tall !== field.clientHeight) size();
    place();
  }

  function stop() {
    if (!running) return;
    const run = running; running = null;
    run.timers.forEach(clearTimeout);
    run.anims.forEach(a => a.cancel());
    place();
  }

  const unflash = () => { clearTimeout(flash); clearTimeout(still); brawl.classList.remove("still"); mark = null; };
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

  /* Wolke über das Schlagfeld legen, ganz auf dem Brett. In der Gesamtansicht braucht sie mehr Felder, um zu wirken. */
  function cloudAt([x, y], close) {
    const wide = close ? 2.8 : 4.4, c = unit(), fit = v => Math.min(SIZE + RIM - wide / 2, Math.max(wide / 2 - RIM, v));
    brawl.style.width = brawl.style.height = `${wide * c}px`;
    brawl.style.transform = `translate(${(fit(x) - wide / 2 + RIM) * c}px,${(fit(y - .2) - wide / 2 + RIM) * c}px)`;
  }

  /* Die Wolke entsteht nach delay, wackelt und verzieht sich nach long; dazwischen Sterne und Wörter */
  function fight(here, delay, long) {
    const play = (e, frames, options) => { here.anims.push(e.animate(frames, {delay, duration: long + FADE, ...options})); };
    const parts = cls => [...brawl.querySelectorAll(`.${cls}`)], late = ms => ({delay: delay + ms});
    play(brawl, [{visibility: "visible"}, {visibility: "visible"}]);
    const rock = (turn, size, offset) => ({transform: `scale(${size}) rotate(${turn}deg)`, opacity: 1, offset});
    play(brawl.firstChild, [rock(0, .2, 0), rock(0, 1.12, .1), rock(-6, .96, .25), rock(6, 1.04, .4), rock(-6, .97, .55), rock(5, 1.05, .68), rock(0, 1, long / (long + FADE)), {transform: "scale(1.35) rotate(0deg)", opacity: 0, offset: 1}]);
    play(parts("dust")[0], [{transform: "rotate(-9deg)"}, {transform: "rotate(9deg)"}], {duration: long / 6, iterations: 6, direction: "alternate"});
    parts("star").forEach((e, i) => play(e, [{transform: "translate(-30px,0px) rotate(0deg)", opacity: 1}, {transform: "translate(6px,0px) rotate(220deg)", opacity: 0}], {...late(80 + i * 120), duration: long * .42, easing: "ease-out"}));
    parts("word").forEach((e, i) => {
      const [x, y] = WORDS[i];
      play(e, [{transform: `translate(${-x * .7}px,${-y * .7}px) scale(.3)`, opacity: 1}, {transform: "translate(0px,0px) scale(1.25)", opacity: 1, offset: .3},
        {transform: "translate(0px,0px) scale(1)", opacity: 1, offset: .8}, {transform: "translate(0px,0px) scale(1.1)", opacity: 0}], {...late(60 + i * long * .26), duration: long * .48});
    });
  }

  /* Fußweg eines Geschlagenen: vom Schlagfeld (Nummer from auf dem Rundweg) den kürzeren Weg Feld für Feld bis zum Feld,
     das dem Ziel am nächsten liegt, von dort hinein */
  function trudge(from, goal, back) {
    const far = ([x, y]) => Math.hypot(x + .5 - back[0], y + .5 - back[1]);
    const door = PATH.reduce((best, at, i) => far(at) < far(PATH[best]) ? i : best, 0);
    let steps = (door - from + 40) % 40;
    if (steps > 20) steps -= 40;
    return [goal, ...[...Array(Math.abs(steps)).keys()].map(s => PATH[(from + Math.sign(steps) * (s + 1) + 40) % 40].map(v => v + .5)), back];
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
      if (last.hit && !document.hidden && side) {
        cloudAt(goal, false); brawl.classList.add("still"); sound.brawl();
        still = setTimeout(() => brawl.classList.remove("still"), 900);
      }
      return Promise.resolve();
    }
    if (last.from < -1) return release(pawnOf(i, last.k), cell(g, p, last.from, last.k), goal);
    const home = cell(g, p, -1, last.k);
    const points = last.from < 0 ? [home, [(home[0] + goal[0]) / 2, (home[1] + goal[1]) / 2], goal]
      : [...Array(last.to - last.from + 1).keys()].map(s => cell(g, p, last.from + s, last.k));
    /* Fremde Züge sieht man in der Gesamtansicht, außer sie schlagen einen eigenen Stein */
    const follow = isMe(p) || last.hit?.id === myId();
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
      const brawling = PACE.hit - MARCH, leave = arrive + brawling;
      [[40, 9, -7], [90, -9, 6], [140, 6, -3], [200, 0, 0], [480, -6, 4], [540, 5, -3], [620, 0, 0]].forEach(([ms, x, y]) => cam.push({transform: camera(goal, x, y), offset: off(arrive + ms)}));
      cam.push({transform: camera(goal), offset: off(leave)});
      const v = g.cast.findIndex(q => q.id === last.hit.id), victim = pawnOf(v, last.hit.k), pos = g.cast[v].at[last.hit.k], back = cell(g, g.cast[v], pos, last.hit.k);
      /* Das Gitter kommt erst, wenn er drin ist */
      if (pos < -1) { victim.classList.remove("held"); later(arrive + PACE.hit, () => victim.classList.add("held")); }
      victim.style.zIndex = 400;
      const route = trudge((quarter(g, p) * 10 + last.to) % 40, goal, back);
      const done = [0]; for (let n = 1; n < route.length; n++) done.push(done[n - 1] + Math.hypot(route[n][0] - route[n - 1][0], route[n][1] - route[n - 1][1]));
      const when = n => off(leave + MARCH * done[n] / done.at(-1));
      play(victim, [{transform: spot(goal), offset: 0}, ...route.map((at, n) => ({transform: spot(at), offset: when(n)})), {transform: spot(back), offset: 1}]);
      /* Die Kamera bleibt bis zur Ankunft bei ihm */
      route.forEach((at, n) => { if (n) cam.push({transform: camera(at), offset: when(n)}); });
      /* Er hüpft und wackelt beim Laufen, mindestens sechsmal, auch auf kurzem Weg */
      const paces = Math.max(6, Math.min(route.length - 1, 10)), trot = [{transform: "none", offset: 0}, {transform: "none", offset: off(leave)}];
      for (let n = 0; n < paces; n++) {
        trot.push({transform: `translateY(${-unit() * .35}px) rotate(${n % 2 ? 12 : -12}deg)`, offset: off(leave + MARCH * (n + .5) / paces)}, {transform: "none", offset: off(leave + MARCH * (n + 1) / paces)});
        later(leave + MARCH * (n + 1) / paces, () => sound.hop(n + 1));
      }
      play(victim.firstChild, [...trot, {transform: "none", offset: 1}]);
      cloudAt(goal, follow);
      fight(here, arrive, brawling);
      later(arrive, sound.brawl);
    } else cam.push({transform: camera(goal), offset: off(arrive)});
    cam.at(-1).easing = "ease-in-out";
    cam.push({transform: overview(), offset: 1});
    play(mover, walk); play(mover.firstChild, hops);
    if (follow) play(world, cam);
    return finish(here, long);
  }

  /* Ein Tipp zählt der Reihe nach: für den eigenen Stein genau unter dem Finger, auch wenn er nur mit dem anderen Würfel ziehen kann,
     dann für das markierte Zielfeld, zuletzt für den nächsten Stein des gewählten Würfels, die Felder sind auf Handys klein */
  field.onclick = e => {
    if (!marks || running) return;
    const me = Rules.active(shown), first = shown.cast.indexOf(me) * 4, one = field.clientWidth / SPAN;
    const away = (x, y) => Math.hypot(e.clientX - x, e.clientY - y);
    const off = r => away(r.left + r.width / 2, r.top + r.height / 2);
    /* Der nächste Treffer; chosen: Möglichkeiten des gewählten Würfels gehen vor */
    const best = (list, far, chosen) => list.map(o => [o, far(o)]).filter(([, d]) => d < Infinity)
      .sort(([a, x], [b, y]) => (chosen && (b.d === marks.die) - (a.d === marks.die)) || x - y)[0]?.[0];
    const take = o => api.onPick(o.k, o.d);
    /* Von der Tastatur: nur der bediente Stein */
    if (e.detail === 0) {
      const own = e.target.closest?.(".pawn");
      if (own && !own.disabled) api.onPick(own.dataset.i & 3, marks.die);
      return;
    }
    const origin = field.getBoundingClientRect(), screen = (x, y) => [origin.left + (x + RIM) * one, origin.top + (y + RIM) * one];
    /* Bei Gefangenen zählt das ganze Häuschen */
    const spotOf = k => {
      const r = pawns[first + k].getBoundingClientRect(), at = me.at[k];
      if (at >= -1) return {r, box: r};
      const j = jail(shown, -2 - at), [left, top] = screen(j.x - .66, j.top), [right, bottom] = screen(j.x + .66, j.bottom);
      return {r, box: {left, top, right, bottom}};
    };
    const under = best(marks.list, o => {
      const {r, box} = spotOf(o.k);
      return e.clientX >= box.left && e.clientX <= box.right && e.clientY >= box.top && e.clientY <= box.bottom ? off(r) : Infinity;
    });
    if (under) return take(marks.list.find(o => o.k === under.k && o.d === marks.die) || under);
    const onGoal = o => { const d = away(...screen(...cell(shown, me, o.to, o.k))); return d <= one / 2 ? d : Infinity; };
    const goal = best(marks.list, onGoal, true);
    if (goal) return take(goal);
    const total = best(marks.sums, onGoal, true);
    if (total) return api.onPick(total.k, total.d, true);
    const near = best(marks.list.filter(o => o.d === marks.die), o => {
      const d = off(pawns[first + o.k].getBoundingClientRect());
      return d <= REACH * one ? d : Infinity;
    });
    if (near) take(near);
  };

  new ResizeObserver(() => {
    if (!field.clientWidth || field.clientWidth === side && field.clientHeight === tall) return;
    size();
    if (running) stop(); else place();
  }).observe(field);

  const api = {show, run, reset, onPick: () => {}};
  return api;
})();
