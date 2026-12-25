"use strict";
/* ---------- Effekte ----------
   Teilchen: Orte und Größen in Feldern, Zeiten in Millisekunden. Eine Zeichenfläche statt vieler Elemente, damit auch hunderte flüssig bleiben. Sie läuft nur, solange etwas fliegt. */
const RAINBOW = ["#ff4d4d", "#ff922b", "#ffc91f", "#35c759", "#1fb6dd", "#3d7bff", "#a05bff"], MOST = 600, canvas = $("glitter"), pen = canvas.getContext("2d"), glows = {};
let bits = [], frame = 0, paintedAt = 0, streak = 0; // streak: lange Wörter in Folge
const TWINKLE = new Path2D("M0-1Q.12-.12 1 0 .12.12 0 1-.12.12-1 0-.12-.12 0-1z"), SPLASH = new Path2D("M0-1C.35-.35.75 0 .75.42a.75.75 0 0 1-1.500 0C-.75 0-.35-.35 0-1z"), any = list => list[Math.floor(Math.random() * list.length)], around = (from, to) => from + Math.random() * (to - from);
/* Weicher Lichtschein, je Farbe einmal vorgezeichnet */
function glowOf(color) {
  if (glows[color]) return glows[color]; const c = document.createElement("canvas"), p = c.getContext("2d"), g = p.createRadialGradient(32, 32, 0, 32, 32, 32); c.width = c.height = 64;
  g.addColorStop(0, "#fff"); g.addColorStop(.28, color); g.addColorStop(1, `${color.length < 7 ? color + color.slice(1) : color}00`); p.fillStyle = g; p.fillRect(0, 0, 64, 64); return glows[color] = c;
}
function bit(kind, x, y, color, more = {}) {
  if (calm.matches || bits.length >= MOST) return;
  bits.push({kind, x, y, color, vx: 0, vy: 0, g: 0, drag: 0, size: .1, life: 500, wait: 0, turn: 0, spin: 0, ...more}); if (!frame) { paintedAt = performance.now(); frame = requestAnimationFrame(tick); }
}
/* Ein Schwung Teilchen in alle Richtungen. speed: Felder je Sekunde */
function spray(x, y, n, colors, {speed = 5, wait = 0, size = .1, life = 600, kinds = ["dot", "drop", "twinkle", "strip"]} = {}) {
  for (let i = 0; i < n; i++) { const a = (i + Math.random()) / n * 6.283, v = speed * around(.45, 1.1); bit(any(kinds), x, y, any(colors), {vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * .3, g: 10, drag: 2.200, size: size * around(.7, 1.5), life: life * around(.7, 1.3), wait, turn: a, spin: around(-9, 9)}); }
}
function tick(now) {
  const dt = Math.max(0, Math.min(50, now - paintedAt)), t = dt / 1000, home = $("game").hidden ? $("hill") : $("field"), box = home.getBoundingClientRect(), dots = Math.min(2, devicePixelRatio || 1), w = Math.round(innerWidth * dots), h = Math.round(innerHeight * dots), cell = ($("game").hidden ? 42 : box.width / SIZE) * dots; paintedAt = now;
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } pen.setTransform(1, 0, 0, 1, 0, 0); pen.clearRect(0, 0, w, h);
  bits = bits.filter(b => {
    if (b.wait > 0) { b.wait -= dt; return true; } b.age = (b.age || 0) + dt; const p = b.age / b.life; if (p >= 1) return false;
    const slow = Math.exp(-b.drag * t); b.vx *= slow; b.vy = b.vy * slow + b.g * t; b.x += b.vx * t; b.y += b.vy * t; b.turn += b.spin * t;
    pen.setTransform(cell, 0, 0, cell, box.left * dots + b.x * cell, box.top * dots + b.y * cell); pen.fillStyle = pen.strokeStyle = b.color; pen.globalAlpha = p < .55 ? 1 : (1 - p) / .45;
    const s = b.size * (p < .12 ? .4 + p * 5 : 1 - Math.max(0, p - .5) * .8);
    if (b.kind === "glow") { pen.globalAlpha = (1 - p) * .85; const r = b.size * (.55 + p * .6); pen.drawImage(glowOf(b.color), -r, -r, 2 * r, 2 * r); }
    else if (b.kind === "ring") { const out = 1 - (1 - p) ** 3; pen.globalAlpha = 1 - p; pen.lineWidth = Math.max(.015, .2 * (1 - p)); pen.beginPath(); pen.arc(0, 0, b.size * out, 0, 7); pen.stroke(); }
    else if (b.kind === "dot") { pen.beginPath(); pen.arc(0, 0, s, 0, 7); pen.fill(); }
    else if (b.kind === "drop") { pen.rotate(Math.atan2(b.vy, b.vx) - 1.571 + 3.142); pen.scale(s * 1.4, s * 1.7); pen.fill(SPLASH); } // Die Spitze zeigt nach hinten
    else if (b.kind === "strip") { pen.rotate(b.turn); pen.scale(1, Math.cos(b.age / 70 + b.spin)); pen.fillRect(-s, -s * .55, 2 * s, 1.1 * s); }
    else { pen.rotate(b.turn * .3); const r = s * 2.1 * (.75 + .25 * Math.sin(b.age / 45)); pen.scale(r, r); pen.fill(TWINKLE); }
    return true;
  });
  frame = bits.length ? requestAnimationFrame(tick) : 0;
}
function clearBits() { bits = []; cancelAnimationFrame(frame); frame = 0; pen.setTransform(1, 0, 0, 1, 0, 0); pen.clearRect(0, 0, canvas.width, canvas.height); }
const spotOf = tile => [+tile.style.getPropertyValue("--c") + .5, +tile.style.getPropertyValue("--r") + .5];
/* Ein Stein platzt wie ein Farbtropfen. color: seine Farbe im Regenbogen, few: weniger Teilchen, wenn viele auf einmal platzen */
function burst(tile, delay = 0, color = any(RAINBOW), few = false) {
  if (!tile?.isConnected) return; tile.style.zIndex = 1; if (calm.matches) return tile.remove(); const [x, y] = spotOf(tile), pop = delay + 80;
  tile.firstChild.animate([{transform: "scale(1.1)"}, {transform: "scale(.88,.8)", offset: .25}, {transform: "scale(1.34) rotate(7deg)", opacity: 1, offset: .6}, {transform: "scale(.1) rotate(30deg)", opacity: 0}], {duration: 220, delay, fill: "forwards", easing: "ease-out"}).onfinish = () => tile.remove();
  bit("glow", x, y, color, {size: 1.1, life: 300, wait: pop}); bit("ring", x, y, color, {size: .95, life: 400, wait: pop});
  spray(x, y, few ? 3 : 8, [color], {wait: pop, speed: 5.500, size: .12, life: 700, kinds: ["drop", "drop", "dot"]}); if (!few) spray(x, y, 5, ["#fff", ...RAINBOW], {wait: pop, speed: 4, size: .07, life: 800, kinds: ["twinkle", "dot"]});
}
/* Eis verliert eine Lage oder zerspringt, Unkraut wird ausgerissen */
const DUST = {"#": ["#3b7a34", "#8ccb6b", "#234f22"], ice: ["#c9ecff", "#8fd2f7", "#fff"]};
function crack(tile, gone, delay = 0) {
  if (!tile?.isConnected) return; const weed = tile.kind === WEED, [x, y] = spotOf(tile), i = tile.firstChild, own = round; if (!gone) tile.kind = String(tile.kind - 1);
  setTimeout(() => {
    if (own !== round) return; weed ? sound.weed() : sound.ice(gone); spray(x, y, gone ? 16 : 8, DUST[weed ? WEED : "ice"], {speed: gone ? 6 : 4.500, size: .13, life: 700, kinds: weed ? ["drop", "dot"] : ["strip", "twinkle", "dot"]}); if (gone) { bit("ring", x, y, "#fff", {size: 1, life: 380}); if (calm.matches) return tile.remove(); i.animate([{transform: "none"}, {transform: "scale(1.15) rotate(-6deg)", offset: .4}, {transform: weed ? "translateY(-60%) rotate(30deg) scale(.6)" : "scale(1.25) rotate(6deg)", opacity: 0}], {duration: 240, fill: "forwards"}).onfinish = () => tile.remove(); return; }
    i.innerHTML = THING[tile.kind]; if (!calm.matches) i.animate([0, -9, 8, -6, 4, 0].map(x => ({transform: `translateX(${x}%) rotate(${x / 2}deg)`})), 300);
  }, calm.matches ? 0 : delay);
}
function effect(className, cell) {
  const e = document.createElement("div"); e.className = `effect ${className}`; e.style.left = `${cell % SIZE * 100 / SIZE}%`; e.style.top = `${(cell / SIZE | 0) * 100 / SIZE}%`;
  $("field").append(e); return e;
}
function sparks(cell) { const x = cell % SIZE + .5, y = (cell / SIZE | 0) + .5; bit("glow", x, y, "#ffc91f", {size: 1.7, life: 420}); bit("ring", x, y, any(RAINBOW), {size: 1.6, life: 520}); spray(x, y, 26, RAINBOW, {speed: 7, size: .11, life: 850}); }
function fireworks(n = 9) { for (let i = 0; i < n; i++) { const x = around(.5, SIZE - .5), y = around(.3, SIZE * .7), wait = i * 190, own = [RAINBOW[i % 7], RAINBOW[(i + 3) % 7], "#fff"]; bit("glow", x, y, own[0], {size: 2.200, life: 420, wait}); bit("ring", x, y, own[1], {size: 2, life: 600, wait}); spray(x, y, 34, own, {speed: 9, size: .11, life: 1200, wait}); if (!calm.matches) setTimeout(() => chime(8 + i % 7), wait); } }
/* Lob für lange Wörter: Jeder Buchstabe springt in einer anderen Farbe herein */
function cheer(text, note = "", long = 1150, white = false) {
  if (calm.matches) return; document.querySelector(".cheer")?.remove(); const e = make("div", "cheer"), line = make("span"); e.setAttribute("aria-hidden", "true"); line.style.setProperty("--big", Math.min(17, 128 / text.length));
  [...text].forEach((l, i) => { const s = make("i", "", l === " " ? "\u00a0" : l); s.style.setProperty("--c", white ? "#fff" : RAINBOW[i % 7]); line.append(s); s.animate([{transform: "translateY(60%) scale(0) rotate(-25deg)", opacity: 0}, {transform: "translateY(-14%) scale(1.25) rotate(6deg)", opacity: 1, offset: .6}, {transform: "none", opacity: 1}], {duration: 340, delay: i * 30, easing: "ease-out", fill: "backwards"}); });
  e.append(line); if (note) e.append(make("small", "", note)); $("board").append(e); e.animate([{opacity: 1, transform: "none"}, {opacity: 1, transform: "none", offset: .78}, {opacity: 0, transform: "translateY(-6%) scale(1.15)"}], {duration: long}).onfinish = () => e.remove();
}
/* Ein Regenbogen spannt sich über das Feld */
function arch(long = 1500) {
  if (calm.matches) return; document.querySelector(".arch")?.remove(); const e = document.createElementNS("http://www.w3.org/2000/svg", "svg"); e.setAttribute("class", "arch"); e.setAttribute("viewBox", "0 0 100 100"); e.setAttribute("aria-hidden", "true");
  e.innerHTML = RAINBOW.map((c, i) => `<path style="--c:${c}" pathLength="1" d="M${3 + 3.1 * i} 92a${47 - 3.1 * i} ${62 - 3.1 * i} 0 0 1 ${94 - 6.2 * i} 0"/>`).join(""); $("board").append(e);
  [...e.children].forEach((p, i) => p.animate([{strokeDashoffset: 1}, {strokeDashoffset: 0}], {duration: 520, delay: i * 40, easing: "ease-out", fill: "backwards"})); e.animate([{opacity: 1}, {opacity: 1, offset: .75}, {opacity: 0}], {duration: long}).onfinish = () => e.remove();
}
/* Eine Zahl steigt dort auf, wo sie verdient wurde */
function plus(text, cells) {
  if (calm.matches) return; const e = make("div", "plus", text), at = f => cells.reduce((n, c) => n + f(c), 0) / cells.length; e.style.left = `${Math.min(SIZE - 1, Math.max(1, at(c => c % SIZE) + .5)) * 100 / SIZE}%`; e.style.top = `${Math.max(1, at(c => c / SIZE | 0) + .5) * 100 / SIZE}%`; $("field").append(e);
  e.animate([{transform: "scale(.4)", opacity: 0}, {transform: "scale(1.5) rotate(-5deg)", opacity: 1, offset: .2}, {transform: "none", opacity: 1, offset: .4}, {transform: "none", opacity: 1, offset: .65}, {transform: "translateY(-90%)", opacity: 0}], {duration: 950, easing: "ease-out", fill: "both"}).onfinish = () => e.remove();
}
