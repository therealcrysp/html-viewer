"use strict";
/* ---------- Effekte ----------
   Teilchen: Orte und Größen in Feldern, Zeiten in Millisekunden. Eine Zeichenfläche statt vieler Elemente, damit auch hunderte flüssig bleiben. Sie läuft nur, solange etwas fliegt. */
const RAINBOW = ["#ff4d4d", "#ff922b", "#ffc91f", "#35c759", "#1fb6dd", "#3d7bff", "#a05bff"], MOST = 600, canvas = $("glitter"), pen = canvas.getContext("2d"), glows = {};
let bits = [], frame = 0, paintedAt = 0, streak = 0; // streak: lange Wörter in Folge
const TWINKLE = new Path2D("M0-1Q.12-.12 1 0 .12.12 0 1-.12.12-1 0-.12-.12 0-1z"), SPLASH = new Path2D("M0-1C.35-.35.75 0 .75.42a.75.75 0 0 1-1.500 0C-.75 0-.35-.35 0-1z"), FLOWER = new Path2D([0, 1, 2, 3, 4].map(i => { const a = i * 1.2566, x = Math.sin(a), y = -Math.cos(a); return `M${(x * .16).toFixed(3)} ${(y * .16).toFixed(3)}C${(x * .7 - y * .75).toFixed(3)} ${(y * .7 + x * .75).toFixed(3)} ${(x * 1.3 - y * .35).toFixed(3)} ${(y * 1.3 + x * .35).toFixed(3)} ${(x * .92).toFixed(3)} ${(y * .92).toFixed(3)}C${(x * 1.3 + y * .35).toFixed(3)} ${(y * 1.3 - x * .35).toFixed(3)} ${(x * .7 + y * .75).toFixed(3)} ${(y * .7 - x * .75).toFixed(3)} ${(x * .16).toFixed(3)} ${(y * .16).toFixed(3)}z`; }).join("")),
  LEAF = new Path2D("M0 1.250V.7L-.62 .86-.5 .5-1 .22-.78 .08-.95-.42-.58-.3-.42-.5-.3-.06-.34-.72-.14-.6 0-1.050 .14-.6 .34-.72 .3-.06 .42-.5 .58-.3 .95-.42 .78 .08 1 .22 .5 .5 .62 .86 0 .7"), FLAKE = new Path2D([0, 60, 120, 180, 240, 300].map(d => { const at = (r, t = 0) => { const a = (d + t) * Math.PI / 180; return `${(Math.sin(a) * r).toFixed(3)} ${(-Math.cos(a) * r).toFixed(3)}`; }; return `M0 0L${at(1)}M${at(.92, 24)}L${at(.55)}L${at(.92, -24)}`; }).join("")), WING = new Path2D("M.06-.1C.3-.95 1.050-.9 1-.35 .97-.02 .5 .08 .1 .06 .55 .1 .85 .4 .62 .75 .4 1.020 .1 .6 .06 .2z"), any = list => list[Math.floor(Math.random() * list.length)], around = (from, to) => from + Math.random() * (to - from);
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
    if (b.kind === "vine") { pen.globalAlpha = Math.min(1, (b.life - b.age) / 380); drawVine(b); }
    else if (b.kind === "glow") { pen.globalAlpha = (1 - p) * .85; const r = b.size * (.55 + p * .6); pen.drawImage(glowOf(b.color), -r, -r, 2 * r, 2 * r); }
    else if (b.kind === "ring") { const out = 1 - (1 - p) ** 3; pen.globalAlpha = 1 - p; pen.lineWidth = Math.max(.015, .2 * (1 - p)); pen.beginPath(); pen.arc(0, 0, b.size * out, 0, 7); pen.stroke(); }
    else if (b.kind === "dot") { pen.beginPath(); pen.arc(0, 0, s, 0, 7); pen.fill(); }
    else if (b.kind === "drop") { pen.rotate(Math.atan2(b.vy, b.vx) - 1.571 + 3.142); pen.scale(s * 1.4, s * 1.7); pen.fill(SPLASH); } // Die Spitze zeigt nach hinten
    else if (b.kind === "strip") { pen.rotate(b.turn); pen.scale(1, Math.cos(b.age / 70 + b.spin)); pen.fillRect(-s, -s * .55, 2 * s, 1.1 * s); }
    else if (b.kind === "flower") { pen.rotate(b.turn * .4); pen.scale(s, s); pen.fill(FLOWER); pen.fillStyle = b.heart; pen.beginPath(); pen.arc(0, 0, .3, 0, 7); pen.fill(); }
    else if (b.kind === "leaf") { pen.rotate(b.turn * .5 + Math.sin(b.age / 160) * .5); pen.scale(s * (.35 + .65 * Math.abs(Math.cos(b.age / 210 + b.spin))), s); pen.fill(LEAF); pen.lineWidth = .14; pen.beginPath(); pen.moveTo(0, .6); pen.lineTo(0, 1.400); pen.stroke(); }
    else if (b.kind === "flake") { pen.rotate(b.turn * .25); pen.scale(s, s); pen.lineCap = "round"; pen.lineWidth = .44; pen.strokeStyle = "#5fa8dc"; pen.stroke(FLAKE); pen.lineWidth = .22; pen.strokeStyle = b.color; pen.stroke(FLAKE); }
    else if (b.kind === "moth") { pen.rotate(b.turn * .4); const flap = s * (.3 + .7 * Math.abs(Math.cos(b.age / 65 + b.spin))); for (const side of [1, -1]) { pen.save(); pen.scale(side * flap, s); pen.fill(WING); pen.restore(); } pen.scale(s, s); pen.fillStyle = "#3b2a1a"; pen.fillRect(-.07, -.42, .14, .95); }
    else { pen.rotate(b.turn * .3); const r = s * 2.1 * (.75 + .25 * Math.sin(b.age / 45)); pen.scale(r, r); pen.fill(TWINKLE); }
    return true;
  });
  frame = bits.length ? requestAnimationFrame(tick) : 0;
}
function clearBits() { bits = []; cancelAnimationFrame(frame); frame = 0; pen.setTransform(1, 0, 0, 1, 0, 0); pen.clearRect(0, 0, canvas.width, canvas.height); }
/* Passend zur Jahreszeit: im Frühling Blüten, im Sommer Schmetterlinge, im Herbst Blätter, im Winter Schneeflocken. g: So schnell fallen sie, Schmetterlinge steigen auf */
const DRIFT = {
  fruehling: {kind: "flower", colors: ["#ff8fb8", "#ffc1d8", "#fff", "#c79bff", "#ffe27a"], size: [.13, .2], g: 2.600, up: 1.2}, sommer: {kind: "moth", colors: ["#ff922b", "#ffd23c", "#ff6b9d", "#1fb6dd", "#a05bff", "#fff"], size: [.17, .25], g: -1.2, up: 1.4},
  halloween: {kind: "leaf", colors: ["#e8571c", "#ff922b", "#ffc42e", "#b8371f", "#a9682a"], size: [.15, .22], g: 3, up: 1.600}, weihnachten: {kind: "flake", colors: ["#fff", "#e3f5ff"], size: [.13, .21], g: 1.700, up: 1}
};
function drift(x, y, n) {
  const {kind, colors, size, g, up} = DRIFT[document.documentElement.dataset.season] || DRIFT.sommer, start = Math.random() * 6.283;
  for (let i = 0; i < n; i++) { const a = start + (i + Math.random() * .6) / n * 6.283, v = around(1.300, 2.500), color = any(colors); bit(kind, x + Math.cos(a) * .3, y + Math.sin(a) * .3, color, {heart: color === "#ffe27a" ? "#ff922b" : "#ffc91f", vx: Math.cos(a) * v, vy: Math.sin(a) * v - up, g, drag: 1.600, size: around(...size), life: around(750, 1200), turn: around(-.6, .6), spin: around(-3, 3)}); }
}
const spotOf = tile => [+tile.style.getPropertyValue("--c") + .5, +tile.style.getPropertyValue("--r") + .5];
/* Ein Stein platzt wie ein Farbtropfen. color: seine Farbe im Regenbogen, few: weniger Teilchen, wenn viele auf einmal platzen */
function burst(tile, delay = 0, color = any(RAINBOW), few = false) {
  if (!tile?.isConnected) return; tile.style.zIndex = 1; if (calm.matches) return tile.remove(); const [x, y] = spotOf(tile), pop = delay + 80;
  tile.firstChild.animate([{transform: "scale(1.1)"}, {transform: "scale(.88,.8)", offset: .25}, {transform: "scale(1.34) rotate(7deg)", opacity: 1, offset: .6}, {transform: "scale(.1) rotate(30deg)", opacity: 0}], {duration: 220, delay, fill: "forwards", easing: "ease-out"}).onfinish = () => tile.remove();
  bit("glow", x, y, color, {size: 1.1, life: 300, wait: pop}); bit("ring", x, y, color, {size: .95, life: 400, wait: pop});
  spray(x, y, few ? 3 : 8, [color], {wait: pop, speed: 5.500, size: .12, life: 700, kinds: ["drop", "drop", "dot"]}); if (!few) spray(x, y, 5, ["#fff", ...RAINBOW], {wait: pop, speed: 4, size: .07, life: 800, kinds: ["twinkle", "dot"]});
}
/* Ein Hindernis verliert eine Lage oder ist ganz weg: Eis zerspringt, Unkraut wird ausgerissen, Wurzeln splittern, der Wichtel verpufft. Bei einem Buchstaben im Eis schmilzt nur das Eis, eine Knospe geht ein Stück weiter auf. */
const DUST = {[WEED]: ["#3b7a34", "#8ccb6b", "#234f22"], [VINE]: ["#356f3f", "#93d873", "#b07a43"], root: ["#6b4220", "#e0ad6c", "#b17a42"], gnome: ["#2f6fd6", "#fff", "#ffe27a"], bud: ["#ff74a6", "#ffc4da", "#6cc061"], ice: ["#c9ecff", "#8fd2f7", "#fff"]}, dustOf = l => DUST[l] ? l : {[ROOTS]: "root", [GNOMES]: "gnome", [BUDS]: "bud"}[layersOf(l)] || "ice"; // dustOf: Zu dieser Sorte gehört, was dort liegt
function crack(tile, gone, delay = 0) {
  if (!tile?.isConnected) return; if (tile.cold) return melt(tile, delay); const what = dustOf(tile.kind), weed = what === tile.kind, open = tile.kind === BUDS[0], [x, y] = spotOf(tile), i = tile.firstChild, own = round; if (!gone && !open) tile.kind = thinner(tile.kind);
  setTimeout(() => {
    if (own !== round) return; if (open) { const c = tiles.indexOf(tile); if (c >= 0 && !tile.fall && tile.at >= 0) change(tile, c, state.cells[c], null, tile.at); return; } weed ? sound.weed() : what === "ice" ? sound.ice(gone) : sound[what](gone); spray(x, y, gone ? 16 : 8, DUST[what], {speed: gone ? 6 : 4.500, size: .13, life: 700, kinds: weed ? ["drop", "dot"] : what === "gnome" ? ["flake", "twinkle", "dot"] : ["strip", "twinkle", "dot"]}); if (gone) { bit("ring", x, y, "#fff", {size: 1, life: 380}); if (calm.matches) return tile.remove(); i.animate([{transform: "none"}, {transform: "scale(1.15) rotate(-6deg)", offset: .4}, {transform: weed ? "translateY(-60%) rotate(30deg) scale(.6)" : "scale(1.25) rotate(6deg)", opacity: 0}], {duration: 240, fill: "forwards"}).onfinish = () => tile.remove(); return; }
    i.innerHTML = THING[tile.kind]; if (what === "bud" && !calm.matches) i.animate([{transform: "scale(.7)"}, {transform: "scale(1.18)", offset: .55}, {transform: "none"}], {duration: 380, easing: "ease-out"}); else if (!calm.matches) i.animate([0, -9, 8, -6, 4, 0].map(x => ({transform: `translateX(${x}%) rotate(${x / 2}deg)`})), 300);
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
/* Blütenranken wachsen um das Feld herum, die Buchstaben bleiben frei. all: ringsum bis oben zusammen, sonst nur links und rechts ein Stück hinauf.
   Gezeichnet werden sie auf derselben Fläche wie die Funken. Jede Ranke ist ein Linienzug (pts), an dem Blätter und Blüten (buds) aufgehen, sobald sie vorbeigewachsen ist. */
const VINES = {fruehling: ["#4f9a4a", "#7cc069"], sommer: ["#3f8a43", "#6fb85c"], halloween: ["#8a5f2c", "#e08a2c"], weihnachten: ["#2f7a5c", "#4f9a7c"]};
function vines(life = 1900, all = false) {
  if (calm.matches) return; bits = bits.filter(b => b.kind !== "vine"); const used = [...state.cells.keys()].filter(c => state.cells[c] !== HOLE), xs = used.map(c => c % SIZE), ys = used.map(c => c / SIZE | 0), season = document.documentElement.dataset.season, [stem, leaf] = VINES[season] || VINES.sommer, {colors} = DRIFT[season] || DRIFT.sommer;
  const a = Math.min(...xs) - .13, b = Math.max(...xs) + 1.13, top = Math.min(...ys) - .16, low = Math.max(...ys) + 1.16, mid = (a + b) / 2;
  for (const side of [-1, 1]) {
    const x = side < 0 ? a : b, corner = [.35, .12, 0], road = [...all ? [[mid, low]] : [], [x - side * .5, low], ...corner.map((d, i) => [x - side * d, low - corner[2 - i]]), ...all ? [...corner.map((d, i) => [x - side * corner[2 - i], top + d]), [mid, top]] : [[x, low - (low - top) * .72]]], pts = [], buds = [];
    for (let i = 1; i < road.length; i++) { const [p, q] = [road[i - 1], road[i]], far = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(far / .1)); for (let k = 0; k < n; k++) pts.push([p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n]); }
    pts.forEach((p, i) => { const q = pts[Math.min(pts.length - 1, i + 1)], o = pts[Math.max(0, i - 1)], turn = Math.atan2(q[1] - o[1], q[0] - o[0]); p.turn = turn; });
    pts.forEach((p, i) => { const sway = Math.sin(i * .42) * .055; p[0] -= Math.sin(p.turn) * sway; p[1] += Math.cos(p.turn) * sway; });
    for (let i = 5; i < pts.length - 2; i += 4) { const bloom = i % 12 === 5, out = (i / 4 | 0) % 2 ? 1 : -1; buds.push({i, bloom, color: bloom ? any(colors) : leaf, turn: pts[i].turn + (bloom ? around(0, 6) : out * around(.6, 1.1)), size: bloom ? around(.2, .29) : around(.2, .27)}); }
    bits.unshift({kind: "vine", x: 0, y: 0, color: stem, vx: 0, vy: 0, g: 0, drag: 0, size: 1, life, wait: 0, turn: 0, spin: 0, pts, buds, grow: all ? 1200 : 760, petal: season === "halloween" ? "leaf" : season === "weihnachten" ? "flake" : "flower"});
  }
  if (!frame) { paintedAt = performance.now(); frame = requestAnimationFrame(tick); }
}
/* Die Ranken gehen, bevor das Schlussbild kommt */
function fadeVines() { for (const b of bits) if (b.kind === "vine") b.life = Math.min(b.life, (b.age || 0) + 300); }
const BLADE = new Path2D("M0 0C.5-.05 .95-.35 1.250 0 .95 .35 .5 .05 0 0z");
function drawVine({pts, buds, grow, age, color, petal}) {
  const t = Math.min(1, age / grow), head = (1 - (1 - t) ** 2) * (pts.length - 1), n = Math.floor(head); pen.lineCap = pen.lineJoin = "round"; pen.lineWidth = .075; pen.beginPath(); pen.moveTo(...pts[0]); for (let i = 1; i <= n; i++) pen.lineTo(pts[i][0], pts[i][1]); pen.stroke();
  for (const b of buds) {
    const open = Math.min(1, (head - b.i) / 9); if (open <= 0) continue; const s = b.size * (open < .7 ? open / .7 * 1.18 : 1.18 - (open - .7) / .3 * .18), [x, y] = pts[b.i]; pen.save(); pen.translate(x, y); pen.rotate(b.turn); pen.scale(s, s); pen.fillStyle = b.color;
    if (!b.bloom) pen.fill(BLADE); else if (petal === "flower") { pen.fill(FLOWER); pen.fillStyle = "#ffc91f"; pen.beginPath(); pen.arc(0, 0, .3, 0, 7); pen.fill(); } else if (petal === "leaf") pen.fill(LEAF); else { pen.lineWidth = .44; pen.strokeStyle = "#5fa8dc"; pen.stroke(FLAKE); pen.lineWidth = .22; pen.strokeStyle = b.color; pen.stroke(FLAKE); } pen.restore();
  }
  pen.strokeStyle = color;
}
/* Eine Zahl steigt dort auf, wo sie verdient wurde */
function plus(text, cells) {
  if (calm.matches) return; const e = make("div", "plus", text), at = f => cells.reduce((n, c) => n + f(c), 0) / cells.length; e.style.left = `${Math.min(SIZE - 1, Math.max(1, at(c => c % SIZE) + .5)) * 100 / SIZE}%`; e.style.top = `${Math.max(1, at(c => c / SIZE | 0) + .5) * 100 / SIZE}%`; $("field").append(e);
  e.animate([{transform: "scale(.4)", opacity: 0}, {transform: "scale(1.5) rotate(-5deg)", opacity: 1, offset: .2}, {transform: "none", opacity: 1, offset: .4}, {transform: "none", opacity: 1, offset: .65}, {transform: "translateY(-90%)", opacity: 0}], {duration: 950, easing: "ease-out", fill: "both"}).onfinish = () => e.remove();
}
