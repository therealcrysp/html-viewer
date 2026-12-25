"use strict";
/* ---------- Vorführung ----------
   Kommt in einem Level etwas zum ersten Mal vor, zeigt davor ein kleines Feld von 4 × 4, wie es funktioniert: Ein Finger macht den Zug vor, danach laufen die echten Spielregeln ab. Das wiederholt sich, bis man weitergeht oder überspringt.
   Die Felder und Züge stehen in vorfuehrung.js des Spiels. stageUp(key) baut ein Feld auf und liefert seine Züge, mime(move) spielt einen davon vor. */
const SMALL = 4;
let showing = 0; // Zählt die Vorführungen. Eine beendete bleibt bei ihrer nächsten Pause für immer stehen
/* Auch ohne Bewegungen soll man folgen können: Dann bleiben die Pausen, und nur die Wege dazwischen fallen weg. */
const linger = ms => { const own = showing; return new Promise(go => setTimeout(() => { if (own === showing) go(); }, ms)); };
const HAND = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M13.500 23V7.500a3.500 3.500 0 0 1 7 0V17l9.500 2.200q4.500 1.100 4 5.400l-1.200 8.200q-.8 5.200-6 5.200h-6.300q-4 0-6.300-3.200L7.400 25.600Q5.800 23 8 21.400t5.500 1.600z" fill="#fff" stroke="#14233a" stroke-width="2" stroke-linejoin="round"/><path d="M20.500 17v5M25.300 18.300v4" fill="none" stroke="#14233a" stroke-width="1.600" stroke-linecap="round"/></svg>';
/* Setzt einen Stein oder den Finger auf ein Feld. Reihen über dem Feld sind negativ. */
function putAt(e, cell, ms = 0) { e.style.setProperty("--t", `${ms}ms`); e.style.setProperty("--c", (cell % SMALL + SMALL) % SMALL); e.style.setProperty("--r", Math.floor(cell / SMALL)); }
/* Der Finger drückt auf das erste Feld, zieht über die übrigen und lässt los. step(i) kommt, wenn er sich zum i-ten Feld aufmacht. */
async function guide(cells, step) {
  const hand = $("demo-hand"); putAt(hand, cells[0]); await linger(60); hand.classList.add("near"); await linger(420); hand.classList.add("down"); await linger(160); step(0); await linger(cells.length > 1 ? 160 : 60);
  for (let i = 1; i < cells.length; i++) { putAt(hand, cells[i], 260); step(i); await linger(280); }
  hand.classList.remove("down"); await linger(120); hand.classList.remove("near");
}
/* Ein Stein verschwindet, ein neuer erscheint, ein getroffener wackelt */
function vanish(tile, color, delay = 0) {
  if (!tile) return; if (calm.matches) return tile.remove(); const [x, y] = ["--c", "--r"].map(k => (+tile.style.getPropertyValue(k) + .5) * 100 / SMALL), start = Math.random() * 6;
  for (let i = 0; i < 7; i++) {
    const e = make("i", "speck"), a = start + i * .9, far = 22 + 14 * Math.random(); e.style.cssText = `left:${x}%;top:${y}%;background:${color}`; $("demo-field").append(e);
    e.animate([{transform: "scale(1)", opacity: 1}, {transform: `translate(${Math.cos(a) * far}px,${Math.sin(a) * far}px) scale(.2)`, opacity: 0}], {duration: 420, delay: delay + 90, easing: "cubic-bezier(.1,.7,.4,1)", fill: "both"}).onfinish = () => e.remove();
  }
  tile.firstChild.animate([{transform: "none"}, {transform: "scale(1.2)", offset: .4}, {transform: "scale(0) rotate(25deg)", opacity: 0}], {duration: 260, delay, easing: "ease-out", fill: "forwards"}).onfinish = () => tile.remove();
}
const appear = tile => { if (!calm.matches) tile.firstChild.animate([{transform: "scale(0)"}, {transform: "scale(1.25)", offset: .7}, {transform: "none"}], {duration: 300, easing: "ease-out"}); return tile; };
const jolt = tile => { if (!calm.matches) tile.firstChild.animate([0, -9, 8, -6, 4, 0].map(x => ({transform: `translateX(${x}%) rotate(${x / 2}deg)`})), 320); };
/* Ein Springer hüpft zu Feld to und tauscht mit dem Stein dort den Platz */
function leapTo(tile, other, from, to) { tile.style.zIndex = 3; putAt(tile, to, 460); putAt(other, from, 460); if (!calm.matches) tile.firstChild.animate([{transform: "none"}, {transform: "translateY(-45%) scale(1.3) rotate(-14deg)", offset: .5}, {transform: "none"}], {duration: 460, easing: "ease-out"}); }
/* Eine Rakete räumt ihre Reihe (0) oder ihre Spalte (90) */
function beam(cell, turn) { if (calm.matches) return; const e = make("div", "demo-beam"); putAt(e, cell); e.append(make("i")); e.firstChild.style.rotate = `${turn}deg`; $("demo-field").append(e); e.firstChild.animate([{scale: "0 1", opacity: 1}, {scale: "1 1", opacity: 1, offset: .55}, {scale: "1 .2", opacity: 0}], {duration: 520, easing: "ease-out", fill: "forwards"}).onfinish = () => e.remove(); }
/* „+3“ steigt auf, wenn Züge dazukommen */
function lift(cell, text, art) { const e = make("div", "demo-plus", text); e.insertAdjacentHTML("beforeend", art); putAt(e, cell); $("demo-field").append(e); if (calm.matches) return void setTimeout(() => e.remove(), 1200); e.animate([{translate: "0 0", scale: ".3", opacity: 0}, {translate: "0 -30%", scale: "1.2", opacity: 1, offset: .25}, {translate: "0 -45%", scale: "1", opacity: 1, offset: .75}, {translate: "0 -80%", scale: "1", opacity: 0}], {duration: 1500, easing: "ease-out", fill: "both"}).onfinish = () => e.remove(); }
async function perform(key) {
  showing++; for (const box = $("demo"); ;) {
    const moves = stageUp(key), hand = make("div"); hand.id = "demo-hand"; hand.innerHTML = HAND; $("demo-field").append(hand); box.classList.remove("gone"); await linger(1000);
    for (const move of moves) { await mime(move); await linger(800); }
    await linger(900); box.classList.add("gone"); await linger(280);
  }
}
/* Zeigt der Reihe nach, was in keys steht. after: So geht es danach weiter, auch wenn man überspringt. Ohne after ist es nur zum Nachsehen aus den Regeln geöffnet. */
function explain(keys, after) {
  let page = 0; const box = $("news"), next = $("news-next"), turn = () => {
    const key = keys[page], [title, text] = T.basics[key] || T.hurdles[key];
    $("news-note").textContent = [T.basics[key] || !after ? T.howTo : T.news, keys.length > 1 && T.pageOf(page + 1, keys.length)].filter(Boolean).join("\u00a0· "); $("news-title").textContent = title; $("news-text").textContent = text; next.textContent = page < keys.length - 1 ? T.next : after ? T.gotIt : T.done; box.scrollTop = 0; perform(key);
  };
  $("news-skip").hidden = !after; next.onclick = () => ++page < keys.length ? turn() : shut(box); box.onclose = () => { showing++; $("demo-field").replaceChildren(); after?.(); }; turn(); box.showModal();
}
$("news").onclick = e => { if (e.target === $("news") || e.target.closest("[data-close]")) shut($("news")); };
/* Eine Zeile in den Regeln. Ein Tipp darauf zeigt die Vorführung noch einmal. */
function hurdleRow(key, art) {
  const row = make("div", "gift hurdle"), p = make("p"), [title, text] = T.hurdles[key], play = button("", "play", null); row.innerHTML = `<span>${art}</span>`; p.append(make("b", "", title), make("br"), text);
  play.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z"/></svg>'; play.setAttribute("aria-label", T.showMe(title)); row.append(p, play); row.onclick = () => explain([key]); return row;
}
