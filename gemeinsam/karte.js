"use strict";
/* ---------- Die Karte ----------
   Der Weg besteht aus Zeilen, eine je Stufe, die erste ganz unten. Man blättert mit dem Finger durch alles, was schon geschafft ist, gezeichnet sind immer nur die Zeilen, die man gerade sieht.
   Boden (#land) und Stehendes (#tops) liegen getrennt, damit nahe Zeilen ferne verdecken. Der Flug darüber steht in flug.js.
   Das Spiel liefert zwei Dinge: GAME.yard(stufe) zeichnet eine Zeile der Höhe chart.h als [Boden, Stehendes], GAME.spot(stufe) sagt, bei wie viel Prozent der Breite ihr Halt liegt. */
const chart = {W: 0, H: 0, h: 0, foot: 0, stage: 1, flight: null, landed: 0}, yards = new Map();
const PLANES = ["land", "tops"];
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
