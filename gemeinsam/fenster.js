"use strict";
/* ---------- Fenster ----------
   Dialoge, die von unten hereinfahren. Zu gehen sie mit [data-close], einem Tipp daneben, der Taste Zurück oder einem Wisch nach unten. Der Launcher und alle Spiele nutzen sie. */
/* Schließt ein Fenster: Es fährt nach unten hinaus. */
async function shut(d) {
  if (!d.open || d.classList.contains("shut")) return;
  d.classList.remove("drag"); d.classList.add("shut"); d.style.transform = "translateY(100%)"; await new Promise(done => setTimeout(done, matchMedia("(prefers-reduced-motion:reduce)").matches ? 0 : 220));
  if (d.open) d.close(); d.classList.remove("shut"); d.style.transform = "";
}
/* Tempo des Fingers in Pixeln je Millisekunde, gemessen über den letzten Moment. Hält er vor dem Loslassen an, ist es 0. */
function trace() { let list = []; return {add: (at, v) => { list = [...list.filter(p => at - p.at < 100), {at, v}]; }, speed: at => { const now = list.filter(p => at - p.at < 100); return now.length < 2 ? 0 : (now.at(-1).v - now[0].v) / Math.max(1, now.at(-1).at - now[0].at); }}; }
/* Der Wisch schließt am Kopf immer, im Inhalt nur, wenn ganz nach oben gescrollt ist. Ein kurzer Schwung genügt: Entscheidend ist, wie weit die Bewegung noch auslaufen würde. Am unteren Bildschirmrand geht es nicht weiter, da reicht weniger. */
function sheet(d) {
  let from = null, y = 0, edge = false, way;
  d.addEventListener("click", e => { const r = d.getBoundingClientRect(); if (e.target.closest("[data-close]") || e.target === d && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) shut(d); });
  d.addEventListener("touchstart", e => { const t = e.touches[0]; from = e.touches.length === 1 && !d.classList.contains("shut") ? {x: t.clientX, y: t.clientY, free: d.scrollTop <= 0 || !!e.target.closest(".top"), on: false} : from?.on ? from : null; if (!from?.on) { y = 0; way = trace(); way.add(e.timeStamp, 0); } }, {passive: true});
  d.addEventListener("touchmove", e => {
    if (!from) return;
    const t = e.touches[0], dy = t.clientY - from.y;
    if (!from.on) { if (!from.free || !e.cancelable || dy <= 0 || dy < Math.abs(t.clientX - from.x)) { if (dy || t.clientX !== from.x) from = null; return; } from.on = true; d.classList.add("drag"); }
    if (e.cancelable) e.preventDefault(); y = Math.max(0, dy); edge = t.clientY > innerHeight - 24; way.add(e.timeStamp, y); d.style.transform = `translateY(${y}px)`; d.style.setProperty("--fade", Math.max(.15, 1 - y / d.clientHeight));
  }, {passive: false});
  d.ontouchend = d.ontouchcancel = e => {
    if (!from?.on) return; from = null; d.classList.remove("drag"); d.style.removeProperty("--fade");
    if (e.type === "touchend" && (y > 14 && (edge && y > 40 || y + 250 * way.speed(e.timeStamp) > Math.min(110, d.clientHeight * .3)))) shut(d); else d.style.transform = "";
  };
  d.oncancel = e => { e.preventDefault(); shut(d); };
}
