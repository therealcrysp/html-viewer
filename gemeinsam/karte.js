"use strict";
/* ---------- Die Karte ----------
   Der Weg besteht aus Zeilen, eine je Stufe, die erste ganz unten. Man blättert mit dem Finger durch alles, was schon geschafft ist, gezeichnet sind immer nur die Zeilen, die man gerade sieht.
   Im Flug kippt die Ebene nach hinten, und was steht (.up), klappt auf wie in einem Aufklappbuch. Bewegt werden dabei nur fertig gezeichnete Ebenen, so bleibt es flüssig.
   Boden (#land) und Stehendes (#tops) sind zwei Ebenen, die sich gleich bewegen. So muss kein Browser sortieren, was sich durchdringt.
   Das Spiel liefert zwei Dinge: GAME.yard(stufe) zeichnet eine Zeile der Höhe chart.h als [Boden, Stehendes], GAME.spot(stufe) sagt, bei wie viel Prozent der Breite ihr Halt liegt. */
const chart = {W: 0, H: 0, h: 0, foot: 0, stage: 1, flight: null, landed: 0}, yards = new Map();
const PITCH = 60, DEEP = 420, SKYLINE = .235, BEHIND = 1.7, PLANES = ["land", "tops"]; // Neigung im Flug in Grad, Abstand des Auges in Punkten, Höhe des Horizonts als Teil des Bildschirms
const middleOf = s => chart.foot - (s - chart.stage) * chart.h; // Mitte der Zeile s ab dem oberen Rand der Karte
/* Zwischen Leiste und Tafel passen das aktuelle Level und die beiden nächsten. Der aktuelle Halt liegt immer an derselben Stelle, darunter kommt nur, was geschafft ist. */
function chartSize() {
  const road = $("road"), box = road.getBoundingClientRect(), head = $("path").querySelector(".bar").getBoundingClientRect().bottom - box.top, foot = $("plan").getBoundingClientRect().top - box.top;
  chart.W = road.clientWidth; chart.H = road.clientHeight; chart.h = Math.round(Math.max(118, Math.min(232, (foot - head - 44) / 2.56))); chart.foot = Math.round(Math.max(head + 60, foot - chart.h * .56));
}
function layYard(s) {
  if (yards.has(s)) return; const pair = GAME.yard(s), next = Math.max(...[...yards.keys()].filter(k => k < s)); // Obere Zeilen stehen vorn im Dokument, damit Nahes Fernes verdeckt
  pair.forEach((e, i) => { e.style.top = `${Math.round(middleOf(s) - chart.h / 2)}px`; e.style.height = `${chart.h}px`; $(PLANES[i]).insertBefore(e, yards.get(next)?.[i] ?? null); }); yards.set(s, pair);
}
const eachYard = act => yards.forEach((pair, s) => pair.forEach(e => act(e, s)));
/* Zeichnet, was zu sehen ist, und räumt weg, was weit außerhalb liegt */
function fillChart(low, high) {
  const y = $("road").scrollTop, top = chart.stage + Math.ceil((chart.foot - y) / chart.h + .5), end = chart.stage - Math.ceil((chart.H + y - chart.foot) / chart.h + .5); low ??= end; high ??= top;
  for (const [s, pair] of yards) if (s < low - 2 || s > high + 2) { pair.forEach(e => e.remove()); yards.delete(s); }
  for (let s = high; s >= low; s--) layYard(s);
}
/* Baut die Karte um die Stufe stage neu auf */
function drawChart(stage) {
  chart.stage = stage; chartSize(); eachYard(e => e.remove()); yards.clear(); $("road").scrollTop = 0; $("onward").hidden = true; $("hill").style.height = `${chart.H + Math.max(0, stage) * chart.h}px`; fillChart();
}
/* Wer zurückgeblättert hat, kommt mit einem Tipp wieder nach oben. Über weite Strecken wird überblendet. */
const farBack = () => $("road").scrollTop > chart.h * 1.2;
$("road").addEventListener("scroll", () => { if (chart.flight || $("path").hidden) return; fillChart(); $("onward").hidden = !farBack(); }, {passive: true});
$("onward").onclick = async () => {
  const road = $("road"), far = road.scrollTop > chart.h * 7; if (!far) return road.scrollTo({top: 0, behavior: calm.matches ? "auto" : "smooth"});
  if (!calm.matches) await road.animate({opacity: [1, 0]}, {duration: 170, fill: "forwards"}).finished; road.scrollTop = 0; fillChart(); road.getAnimations().forEach(a => a.cancel()); if (!calm.matches) road.animate({opacity: [0, 1]}, 240);
};
/* Wo der Weg zwischen zwei Halten gerade verläuft: links, Mitte am Tor, rechts */
const wayAt = s => { const a = Math.floor(s), t = s - a, u = t * t * (3 - 2 * t); return chart.W * (GAME.spot(a) + (GAME.spot(a + 1) - GAME.spot(a)) * u) / 100; };
const soft = t => t < .5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2, coast = t => t < .1 ? t * t / .145 : t < .55 ? (t - .05) / .725 : 1 - (1 - t) ** 2 / .6525, blend = (a, b, t) => a + (b - a) * t; // Weich anfahren und ankommen
/* Der Flug. from: Stufe, über der er beginnt. stops: {at, ms, stay, act}: bis dorthin in ms Millisekunden, dann stay Millisekunden verweilen, act läuft bei der Ankunft.
   Danach landet er in der Karte bei der Stufe home. Antippen beendet ihn sofort. pass(stufe) meldet jeden Halt, über den es geht. Gibt zurück, ob bis zum Ende geflogen wurde. */
async function fly({from, stops, home = chart.stage, pass = () => {}, land = 950}) {
  chart.flight?.skip(); const road = $("road"), hill = $("hill"), planes = PLANES.map($), rover = $("rover"), {foot, H, W, h} = chart, eye = H * SKYLINE + DEEP / Math.tan(PITCH * Math.PI / 180), films = []; let over = false, wake; const cut = new Promise(done => { wake = done; });
  const flight = chart.flight = {skip: () => { if (!over) { over = true; wake(); } }}, wait = ms => Promise.race([pause(ms), cut]), last = Math.max(...stops.map(s => s.at), home), rest = (chart.stage - home) * h; // rest: So weit ist die Karte nach der Landung verschoben
  fillChart(Math.floor(from) - 1, last + 7); hill.style.perspective = `${DEEP}px`; hill.style.perspectiveOrigin = `50% ${eye}px`; $("path").classList.add("aloft"); $("onward").hidden = true; road.scrollTop = 0; $("path").addEventListener("pointerdown", flight.skip, {once: true});
  /* s: Stufe unter dem Auge als Kommazahl, tilt: 1 im Flug, 0 flach. Die Kamera folgt dem Weg ein Stück zur Seite, die Figur ganz. */
  const swing = s => (wayAt(s) - W / 2) * .55, view = (s, tilt) => `translate3d(0px,${foot}px,0px) rotateX(${(PITCH * tilt).toFixed(2)}deg) translate3d(${(-swing(s) * tilt).toFixed(2)}px,${(-middleOf(s)).toFixed(2)}px,0px)`, seat = GAME.spot(chart.stage) * W / 100, air = H * -.012;
  const ride = (s, tilt, t) => { const x = blend(rest ? seat : wayAt(s), wayAt(s) - swing(s), tilt) - seat, lean = (wayAt(s + .06) - wayAt(s - .06)) * .35; return `translate3d(${x.toFixed(2)}px,${(blend(-rest, air, tilt) + Math.sin(t / 260) * 4 * tilt).toFixed(2)}px,0px) scale(${blend(1, 1.32, tilt).toFixed(3)}) rotate(${(lean * tilt).toFixed(2)}deg)`; };
  let clock = 0; const run = (a, b, ms, ease, tilt = () => 1) => {
    const n = Math.max(2, Math.round(ms / 40)), at = Array.from({length: n + 1}, (_, i) => ({offset: i / n, s: blend(a, b, ease(i / n)), t: i / n})), how = {duration: ms, fill: "forwards"}, start = clock; clock += ms;
    const frames = at.map(p => ({offset: p.offset, transform: view(p.s, tilt(p.t))})), shots = planes.map(e => e.animate(frames, how)); films.push(...shots, rover.animate(at.map(p => ({offset: p.offset, transform: ride(p.s, tilt(p.t), start + p.t * ms)})), how)); return {at, done: Promise.race([shots[0].finished.catch(() => {}), cut])};
  };
  eachYard((e, s) => { e.hidden = s < from - BEHIND; }); for (const e of planes) e.style.transform = view(from, 1); rover.style.transform = ride(from, 1, 0); await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))); let now = from;
  for (const stop of stops) {
    if (over) break; const leg = run(now, stop.at, stop.ms, coast), when = (s, act) => { const p = leg.at.find(p => p.s >= s); if (p) setTimeout(() => over || act(), p.offset * stop.ms); };
    for (let s = Math.ceil(now + .01); s < stop.at; s++) when(s, () => pass(s)); eachYard((e, s) => when(s + BEHIND, () => { e.hidden = true; })); // Was hinter dem Auge liegt, muss nicht mehr gezeichnet werden
    await leg.done; now = stop.at; if (over) break; if (stop.act) await Promise.race([stop.act(), cut]); if (stop.stay) await wait(stop.stay);
  }
  const whole = !over;
  if (!over) {
    eachYard(e => { e.hidden = false; }); const flat = run(now, home, land, soft, t => 1 - soft(Math.min(1, t * 1.06))), folds = flat.at.map(p => ({offset: p.offset, transform: `rotateX(${(-PITCH * (1 - soft(Math.min(1, p.t * 1.06)))).toFixed(2)}deg)`}));
    for (const e of $("tops").querySelectorAll(".up")) films.push(e.animate(folds, {duration: land, fill: "forwards"})); $("path").classList.add("landing"); await flat.done;
  }
  over = true; films.forEach(f => f.cancel()); eachYard(e => { e.hidden = false; }); for (const e of [...planes, rover]) e.style.transform = ""; hill.style.perspective = hill.style.perspectiveOrigin = ""; $("path").classList.remove("aloft", "landing"); $("path").removeEventListener("pointerdown", flight.skip); if (chart.flight === flight) chart.flight = null; road.scrollTop = rest; chart.landed = performance.now(); fillChart(); return whole;
}
