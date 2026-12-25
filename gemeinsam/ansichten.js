"use strict";
/* Wechsel zwischen den Bildschirmen und alle Wischgesten außerhalb des Spielfelds */
/* Wechselt der Bildschirm, fliegt der neue herein und der alte zur anderen Seite hinaus. Der alte bleibt dafür kurz sichtbar an seiner Stelle stehen. */
let landed = null, gliding = [];
let pulled = 0; // So weit hat der Finger die Ansicht schon zur Seite gezogen
function slide(from, to, back, change, fade) {
  landed?.(); const ahead = back ? pulled : 0; pulled = 0; if (from) from.style.translate = ""; if (!from || from === to || calm.matches) return change();
  const box = from.getBoundingClientRect(), now = getComputedStyle(from), style = from.style.cssText, alone = ["solo", "level"].filter(c => document.body.classList.contains(c)), moves = [];
  const keep = {display: now.display, position: "fixed", margin: "0", left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px`};
  for (const k of ["--size", "--lane", "--hw", "--lanes"]) keep[k] = now.getPropertyValue(k);
  change(); gliding = [from, to]; document.body.classList.add("glide"); from.inert = true; document.querySelector(".logo").classList.add("still");
  for (const k in keep) from.style.setProperty(k, keep[k], "important");
  if (from.id === "game") from.classList.add(...alone);
  const end = landed = () => { landed = null; gliding = []; document.body.classList.remove("glide"); moves.forEach(m => m.cancel()); from.style.cssText = style; from.inert = false; if (from.id === "game") from.classList.remove("solo", "level"); };
  queueMicrotask(() => { // Erst nach focus(), sonst scrollt der Browser zum Feld außerhalb des Bildes
    if (landed !== end) return;
    const out = `translateX(${back ? 100 : -100}vw)`, start = `translateX(calc(${back ? -100 : 100}vw + ${ahead}px))`, how = {duration: ahead ? 260 : 340, easing: "cubic-bezier(.3,.7,.2,1)", fill: "both"};
    if (fade && !ahead) { // Überblenden: Der alte Bildschirm verschwindet, der neue liegt schon darunter. "in" geht dabei in die Karte hinein, "out" wieder heraus
      const [big, small] = fade === "in" ? [from, to] : [to, from], zoom = [{transform: "none"}, {transform: "scale(1.5)"}], step = {duration: 440, easing: "cubic-bezier(.3,.1,.2,1)", fill: "both"}; if (typeof fade === "string") { if (fade === "out") zoom.reverse(); big.style.transformOrigin = `50% ${chart.foot}px`; moves.push(big.animate(zoom, step)); }
      moves.push(to.animate({opacity: fade === "in" ? [0, 1] : [1, 1]}, step), from.animate({opacity: [1, 0]}, {...step, duration: fade === "in" ? 400 : 420, easing: "ease-out"})); moves.at(-1).onfinish = end; return;
    }
    moves.push(from.animate({transform: [`translateX(${ahead}px)`, out]}, how), to.animate({transform: [start, "none"]}, how)); moves[1].onfinish = end;
  });
}
/* fade: true blendet über, "in" zoomt vom Weg ins Level, "out" zurück */
const VIEWS = ["setup", "home", "path", "lobby", "game"].filter($);
function view(name, fade) {
  const old = VIEWS.find(id => !$(id).hidden);
  slide($(old), $(name), VIEWS.indexOf(name) < VIEWS.indexOf(old), () => { for (const id of VIEWS) $(id).hidden = id !== name; document.body.classList.toggle("racing", name === "game"); document.body.classList.toggle("solo", solo); GAME.shows(name); }, fade);
}
/* Schließt ein Menü: Es fährt nach unten hinaus. */
async function shut(d) {
  if (!d.open || d.classList.contains("shut")) return;
  d.classList.remove("drag"); d.classList.add("shut"); d.style.transform = "translateY(100%)"; await pause(220);
  if (d.open) d.close(); d.classList.remove("shut"); d.style.transform = "";
}
/* Tempo des Fingers in Pixeln je Millisekunde, gemessen über den letzten Moment. Hält er vor dem Loslassen an, ist es 0. */
function trace() { let list = []; return {add: (at, v) => { list = [...list.filter(p => at - p.at < 100), {at, v}]; }, speed: at => { const now = list.filter(p => at - p.at < 100); return now.length < 2 ? 0 : (now.at(-1).v - now[0].v) / Math.max(1, now.at(-1).at - now[0].at); }}; }
/* Wischen nach unten schließt jedes Menü außer dem Ergebnis: am Kopf immer, im Inhalt nur, wenn ganz nach oben gescrollt ist. Ein kurzer Schwung genügt: Entscheidend ist, wie weit die Bewegung noch auslaufen würde. Am unteren Bildschirmrand geht es nicht weiter, da reicht weniger. */
for (const d of document.querySelectorAll("dialog:not(#result)")) {
  let from = null, y = 0, edge = false, way;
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
/* Wischen nach rechts geht eine Ansicht zurück, wie der Pfeil oben links. Nicht auf dem Spielfeld, dort gehört jede Bewegung den Steinen, und nicht in Lobby und Rennen, sonst ist man aus Versehen draußen. */
{
  const exit = () => !$("path").hidden ? ["path", "path-back"] : !$("game").hidden ? solo && ["game", "menu"] : !$("home").hidden && !$("back").hidden && ["home", "back"]; let from = null, way;
  addEventListener("touchstart", e => { const t = e.touches[0], out = e.touches.length === 1 && !gliding.length && !document.querySelector("dialog[open]") && !e.target.closest?.("#board,input") && exit(); if (from?.on) return; from = out ? {x: t.clientX, y: t.clientY, view: $(out[0]), button: $(out[1]), on: false} : null; way = trace(); way.add(e.timeStamp, 0); }, {passive: true});
  addEventListener("touchmove", e => {
    if (!from) return; const t = e.touches[0], dx = t.clientX - from.x, dy = t.clientY - from.y;
    if (!from.on) { if (!e.cancelable || dx <= 0 || dx < Math.abs(dy) * 1.3) { if (dx || dy) from = null; return; } from.on = true; document.body.classList.add("glide"); }
    if (e.cancelable) e.preventDefault(); pulled = Math.max(0, dx); way.add(e.timeStamp, pulled); if (!calm.matches) from.view.style.translate = `${pulled}px`;
  }, {passive: false});
  const drop = e => {
    if (!from?.on) return void (from = null); const {view, button} = from; from = null; if (e.type === "touchend" && !view.hidden && (pulled > 24 && pulled + 250 * way.speed(e.timeStamp) > 110)) button.click();
    const rest = pulled, tidy = () => { if (!gliding.length) document.body.classList.remove("glide"); }; pulled = 0; view.style.translate = ""; if (rest && !view.hidden && !calm.matches && !gliding.includes(view)) view.animate([{translate: `${rest}px`}, {translate: "0px"}], {duration: 200, easing: "ease-out"}).onfinish = tidy; else tidy(); // Zu kurz gewischt: Die Ansicht springt zurück
  };
  addEventListener("touchend", drop); addEventListener("touchcancel", drop);
}
