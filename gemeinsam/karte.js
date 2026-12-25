"use strict";
/* ---------- Die Karte ----------
   Der Weg besteht aus Zeilen, eine je Stufe, die erste ganz unten. Man blättert mit dem Finger durch alles, was schon geschafft ist, gezeichnet sind immer nur die Zeilen, die man gerade sieht.
   Boden (#land) und Stehendes (#tops) liegen getrennt, damit nahe Zeilen ferne verdecken. Der Flug darüber steht in flug.js.
   Das Spiel liefert zwei Dinge: GAME.yard(stufe) zeichnet eine Zeile der Höhe chart.h als [Boden, Stehendes], GAME.spot(stufe) sagt, bei wie viel Prozent der Breite ihr Halt liegt. */
const chart = {W: 0, H: 0, h: 0, foot: 0, stage: 1, flight: null, landed: 0}, yards = new Map();
const PLANES = ["land", "tops"];
const tidy = n => +n.toFixed(1);
/* Was steht, als Element der Karte. x, y: sein Fuß in der Zeile, w und tall: seine Maße, art: die Zeichnung mit dem Fuß auf der Null */
const standing = ({x, y, w, tall, art, kind}) => `<svg class="up${kind ? ` ${kind}` : ""}" style="left:${tidy(x - w / 2)}px;top:${tidy(y - tall)}px;width:${tidy(w)}px;height:${tidy(tall + 8)}px;transform-origin:50% ${tidy(tall)}px" viewBox="${tidy(-w / 2)} ${tidy(-tall)} ${tidy(w)} ${tidy(tall + 8)}">${art}</svg>`;
/* Der Weg in der Zeile s, gemessen ab ihrer linken oberen Ecke: vom Halt nach oben (up) und nach unten (down), jeweils ein Stück bis in die Nachbarzeile, damit er am Rand nicht abreißt. out und into: Dort schneidet er den oberen und den unteren Rand. */
function laneOf(s) {
  const {W, h} = chart, spot = GAME.spot(s), stop = W * spot / 100, mid = h / 2, out = W * (spot + GAME.spot(s + 1)) / 200, into = W * (spot + GAME.spot(s - 1)) / 200;
  const leg = (from, to, y, d) => [[from, y], [from, y + d * .275 * h], [from + (to - from) * .5, y + d * .39 * h], [to, y + d * h / 2]], spell = p => `C${p.slice(1).flat().map(tidy).join(" ")}`, part = (p, t) => { const cut = (a, b) => a.map((v, i) => v + (b[i] - v) * t), [a, b, c] = [cut(p[0], p[1]), cut(p[1], p[2]), cut(p[2], p[3])], [e, f] = [cut(a, b), cut(b, c)]; return [p[0], a, e, cut(e, f)]; };
  const half = (x, d) => `M${tidy(stop)} ${tidy(mid)}${spell(leg(stop, x, mid, d))}${spell(part(leg(W * GAME.spot(s - d) / 100, x, mid + d * h, -d).reverse(), .34))}`; return {out, into, up: half(out, -1), down: half(into, 1)};
}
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
