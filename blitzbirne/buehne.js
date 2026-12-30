"use strict";
/* ---------- Bühne ----------
   Jedes Minispiel spielt auf einer Fläche von 100 × 120 Einheiten, egal wie groß der Bildschirm ist. Eine Einheit ist ein Hundertstel der Breite (1cqw), gemessen wird bis zur Mitte eines Dings.
   Ist ein Minispiel vorbei, räumt close() alles ab. Was danach noch käme, kommt nicht mehr: Wartende Schritte laufen einfach nicht weiter. */
const WIDE = 100, HIGH = 120, spotted = (x, y) => `calc(${+x.toFixed(2)}cqw - 50%) calc(${+y.toFixed(2)}cqw - 50%)`;
function openStage(box, {won, lost}) {
  let on = true, open = true; const timers = new Set();
  /* Dieselbe Stelle in Bildpunkten, für Bewegungen */
  const spot = (x, y) => { const u = box.clientWidth / WIDE; return `calc(${(x * u).toFixed(1)}px - 50%) calc(${(y * u).toFixed(1)}px - 50%)`; };
  const place = (e, x, y) => { e.at = {x, y}; e.style.translate = spotted(x, y); };
  const stage = {
    box, spot, get on() { return on; }, get open() { return on && open; },
    /* Wartet. Ist das Minispiel inzwischen vorbei, geht es danach nicht weiter. */
    wait: ms => new Promise(done => { const t = setTimeout(() => { timers.delete(t); done(); }, ms); timers.add(t); }),
    /* Läuft in jedem Bild, bis work false ergibt. dt: vergangene Millisekunden */
    every(work) { let last = 0; const step = now => { if (!on) return; const dt = last ? Math.min(60, now - last) : 16; last = now; if (work(dt, now) !== false) requestAnimationFrame(step); }; requestAnimationFrame(step); },
    /* Der Hintergrund: eine Zeichnung über die ganze Bühne */
    paint(art, name = "scenery") { const e = make("div", name); e.innerHTML = `<svg viewBox="0 0 ${WIDE} ${HIGH}" preserveAspectRatio="none" aria-hidden="true">${art}</svg>`; box.append(e); return e; },
    /* Stellt etwas auf. art: Zeichnung als Quelltext oder Text, w: Breite. tap macht einen Knopf daraus, label liest das Handy vor */
    put(art, x, y, w, {name = "", turn = 0, z, label, tap, text} = {}) {
      const e = make(tap ? "button" : "div", `thing ${name}`); if (text) e.textContent = text; else e.innerHTML = art; if (tap) { e.type = "button"; stage.tap(e, tap); } if (label) e.setAttribute("aria-label", label); else if (!text) e.setAttribute("aria-hidden", "true");
      e.style.width = `${w}cqw`; if (turn) e.style.rotate = `${turn}deg`; if (z !== undefined) e.style.zIndex = z; place(e, x, y); box.append(e); return e;
    },
    write: (text, x, y, size, more = {}) => { const e = stage.put("", x, y, more.w || 90, {...more, text, name: `words ${more.name || ""}`}); stage.fit(e, size, more.w || 90); return e; },
    /* Setzt die Schriftgröße: size, oder kleiner, damit der Text höchstens so breit wird wie wide */
    fit(e, size, wide) { const {width} = e.style; e.style.fontSize = `${size}cqw`; e.style.width = "max-content"; const now = e.offsetWidth / box.clientWidth * WIDE; e.style.width = width; if (now > wide) e.style.fontSize = `${size * wide / now}cqw`; },
    /* Sofort beim Berühren, nicht erst beim Loslassen. Mit Tastatur oder Vorlesefunktion über den Klick */
    tap(e, work) { e.onpointerdown = ev => { ev.preventDefault(); if (stage.open) work(e, ev); }; e.onclick = ev => { if (!ev.detail && stage.open) work(e, ev); }; },
    /* Bewegt etwas an eine neue Stelle, mit high im Bogen. Das Versprechen löst sich bei der Ankunft ein.
       Gerechnet wird in ganzen Bildpunkten ohne Prozent, das läuft überall gleichmäßig. Ist es noch unterwegs, geht es von dort weiter, wo man es gerade sieht. */
    glide(e, x, y, ms = 300, {ease = "ease-in-out", high = 0} = {}) {
      const u = box.clientWidth / WIDE, dx = e.offsetWidth / 2, dy = e.offsetHeight / 2; let {x: fx, y: fy} = e.at;
      if (e.move?.playState === "running") { const [px, py = 0] = getComputedStyle(e).translate.split(" ").map(parseFloat); if (Number.isFinite(px)) { fx = (px + dx) / u; fy = (py + dy) / u; } }
      const n = high ? 24 : 1, how = t => ({translate: `${((fx + (x - fx) * t) * u - dx).toFixed(2)}px ${((fy + (y - fy) * t - high * 4 * t * (1 - t)) * u - dy).toFixed(2)}px`}); place(e, x, y);
      const move = e.move = e.animate(range(n + 1).map(i => how(i / n)), {duration: ms, easing: ease}); return new Promise(done => { move.onfinish = () => { if (on) done(); }; });
    },
    place, beat: (e, frames, ms = 260, more = {}) => e.animate(frames, {duration: ms, easing: "ease-out", ...more}),
    /* Ein kurzes Hüpfen, Wackeln oder Erscheinen */
    hop(e) { const up = e.offsetHeight * .26; return stage.beat(e, [{transform: "none", easing: "ease-out"}, {transform: "scale(1.12, .88)", offset: .18, easing: "cubic-bezier(.2, .7, .4, 1)"}, {transform: `translateY(${-up}px) scale(.95, 1.07)`, offset: .48, easing: "cubic-bezier(.6, 0, .8, .3)"}, {transform: "scale(1.1, .9)", offset: .78, easing: "ease-out"}, {transform: "scale(.98, 1.03)", offset: .9, easing: "ease-in-out"}, {transform: "none"}], 460, {easing: "linear"}); },
    shake(e) { const wide = e.offsetWidth / 100; return stage.beat(e, [0, -9, 8, -6, 4, -1.5, 0].map((x, i) => ({transform: `translateX(${x * wide}px) rotate(${x * .35}deg)`, easing: "ease-in-out"})), 360, {easing: "linear"}); },
    show: (e, wait = 0) => stage.beat(e, [{transform: "scale(0)", easing: "cubic-bezier(.2, .7, .4, 1)"}, {transform: "scale(1.14)", offset: .6, easing: "ease-in-out"}, {transform: "scale(.97)", offset: .82, easing: "ease-in-out"}, {transform: "none"}], 320, {delay: wait, fill: "backwards", easing: "linear"}),
    /* Ein kurzer Zuruf, zum Beispiel wenn man nach dem Zuschauen selbst dran ist */
    cue(text) { const e = stage.write(text, 50, 52, 11, {name: "shout cue"}); e.animate([{transform: "scale(0) rotate(-8deg)"}, {transform: "scale(1.15) rotate(-4deg)", offset: .18}, {transform: "scale(1) rotate(-4deg)", offset: .28}, {transform: "scale(1) rotate(-4deg)", opacity: 1, offset: .8}, {transform: "scale(.8) rotate(-4deg)", opacity: 0}], {duration: 900, easing: "ease-out"}).onfinish = () => e.remove(); },
    /* Wo ein Finger auf der Bühne liegt, auch wenn ein Streich sie dreht oder schrumpft */
    at(ev) {
      const b = box.parentNode.getBoundingClientRect(), p = new DOMMatrix(getComputedStyle(box).transform).inverse().transformPoint(new DOMPoint(ev.clientX - b.left - b.width / 2, ev.clientY - b.top - b.height / 2));
      return {x: (p.x / b.width + .5) * WIDE, y: (p.y / b.height + .5) * HIGH};
    },
    /* Ziehen: down, move und up bekommen die Stelle auf der Bühne. Ergibt down false, zählt die Berührung nicht. */
    drag(e, {down = () => {}, move = () => {}, up = () => {}}) {
      let id = null; const end = ev => { if (ev.pointerId !== id) return; id = null; if (stage.open) up(stage.at(ev), ev); };
      e.onpointerdown = ev => { if (id !== null || !stage.open) return; ev.preventDefault(); if (down(stage.at(ev), ev) === false) return; id = ev.pointerId; try { e.setPointerCapture(id); } catch (x) {} };
      e.onpointermove = ev => { if (ev.pointerId !== id || !stage.open) return; const all = ev.getCoalescedEvents?.(); for (const step of all?.length ? all : [ev]) move(stage.at(step.clientX || step.clientY ? step : ev), ev); }; e.onpointerup = e.onpointercancel = end;
    },
    /* Bunte Schnipsel fliegen auseinander */
    burst(x, y, colors = ["#ff5c9a", "#ffd21f", "#2fd1c0", "#fffaf0"], n = 9, far = 16) {
      if (calm.matches) return; const turn = Math.random() * 6; const u = box.clientWidth / WIDE, half = 1.7, fly = (x, y) => `${((x - half) * u).toFixed(1)}px ${((y - half) * u).toFixed(1)}px`;
      for (let i = 0; i < n; i++) { const e = make("i", "bit"), a = turn + i * 2 * Math.PI / n, d = far * (.6 + Math.random() * .6); e.style.background = colors[i % colors.length]; box.append(e); e.animate([{translate: fly(x, y), scale: 1.2}, {translate: fly(x + Math.cos(a) * d, y + Math.sin(a) * d - 3), scale: 1, offset: .55}, {translate: fly(x + Math.cos(a) * d * 1.25, y + Math.sin(a) * d * 1.25 + 6), scale: 0}], {duration: 520 + Math.random() * 200, easing: "cubic-bezier(.1,.7,.4,1)"}).onfinish = () => e.remove(); }
    },
    /* Antworten zum Antippen in einer Reihe unten. face macht aus einem Wert das Bild oder den Text, hit läuft bei der richtigen */
    choose(values, right, {face, y = 105, w = Math.min(21, 94 / values.length - 3), name = "", hit = () => {}} = {}) {
      return values.map((v, i) => { const e = stage.put(face ? face(v) : "", 50 + (i - (values.length - 1) / 2) * (w + 2.6), y, w, {name: `option ${name}`, label: face ? T.option(i + 1) : undefined, text: face ? undefined : String(v), tap: () => { e.classList.add(v === right ? "yes" : "no"); if (v !== right) return stage.lose(e); hit(e); stage.win(e); }}); stage.show(e, i * 45); return e; });
    },
    win(e) { if (!stage.open) return; open = false; if (e) { stage.burst(e.at.x, e.at.y); stage.hop(e); } won(); },
    lose(e) { if (!stage.open) return; open = false; if (e) stage.shake(e); lost(); },
    close() { on = false; for (const t of timers) clearTimeout(t); box.replaceChildren(); box.removeAttribute("style"); box.className = ""; }
  };
  return stage;
}
