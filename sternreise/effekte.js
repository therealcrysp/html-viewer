"use strict";
/* ---------- Effekte ---------- */
/* Teilchen: Orte und Größen in Feldern, Zeiten in Millisekunden. Eine Zeichenfläche statt vieler Elemente, damit auch hunderte flüssig bleiben. Sie läuft nur, solange etwas fliegt. */
const PARTY = ["#ff4757", "#ff8b2b", "#ffd23c", "#3ccb5a", "#2ee0d0", "#2e8fff", "#b06bff", "#ff6bd0"], TINT = {a: "#ff4757", b: "#2e8fff", c: "#26d07c", d: "#ffd23c", e: "#b06bff", f: "#ff8b2b", g: "#f2f7fd"};
const GREY = ["#111", "#777", "#aaa", "#ddd", "#444", "#888", "#ccc", "#fff"], MOST = 650, canvas = $("glitter"), pen = canvas.getContext("2d"), PATHS = Object.fromEntries(Object.entries(SHAPES).map(([l, d]) => [l, new Path2D(d)])), glows = {};
let bits = [], frame = 0, drawnAt = 0, heat = 1; // heat: Runde der Kette, je weiter, desto bunter
const TWINKLE = new Path2D("M0-1Q.12-.12 1 0 .12.12 0 1-.12.12-1 0-.12-.12 0-1z"), any = list => list[Math.floor(Math.random() * list.length)], around = (from, to) => from + Math.random() * (to - from);
const paint = color => document.documentElement.dataset.look === "mono" ? GREY[Math.max(0, PARTY.indexOf(color)) % GREY.length] : color;
/* Weicher Lichtschein, je Farbe einmal vorgezeichnet */
function glowOf(color) {
  if (glows[color]) return glows[color]; const c = document.createElement("canvas"), p = c.getContext("2d"), g = p.createRadialGradient(32, 32, 0, 32, 32, 32); c.width = c.height = 64;
  g.addColorStop(0, "#fff"); g.addColorStop(.28, color); g.addColorStop(1, `${color.length < 7 ? color + color.slice(1) : color}00`); p.fillStyle = g; p.fillRect(0, 0, 64, 64); return glows[color] = c;
}
function bit(kind, x, y, color, more = {}) {
  if (calm.matches || bits.length >= MOST && kind !== "ray") return;
  bits[kind === "ray" ? "unshift" : "push"]({kind, x, y, color: paint(color), vx: 0, vy: 0, g: 0, drag: 0, size: .1, life: 500, wait: 0, turn: 0, spin: 0, ...more}); if (!frame) { drawnAt = performance.now(); frame = requestAnimationFrame(tick); }
}
/* Lichtstrahl von einem Feld aus: turn in Bogenmaß, far und thick in Feldern. Alle Strahlen liegen auf der einen Zeichenfläche, unter den Teilchen.
   Als eigene Elemente belegten sie bei Pulsar mit Nova fast 1 GB, und iPhones beendeten das Spiel. */
function ray(cell, turn, far, color, thick = .06) {
  const crowd = bits.filter(b => b.kind === "ray").length > 16; // Im Gedränge feiner, sonst sieht man das Feld nicht mehr
  bit("ray", cell % SIZE + .5, (cell / SIZE | 0) + .5, color, {turn, far, size: thick * (crowd ? .5 : 1), glow: crowd ? .15 : .28, life: 480 * pace()});
}
/* Leuchtstreifen, quer verlaufend von durchsichtig über die Farbe nach durchsichtig, wird auf die Länge des Strahls gezogen */
function streakOf(color) {
  const key = `streak${color}`; if (glows[key]) return glows[key]; const c = document.createElement("canvas"), p = c.getContext("2d"), g = p.createLinearGradient(0, 0, 0, 64), clear = `${color.length < 7 ? color + color.slice(1) : color}00`; c.width = 4; c.height = 64;
  g.addColorStop(0, clear); g.addColorStop(.34, color); g.addColorStop(.66, color); g.addColorStop(1, clear); p.fillStyle = g; p.fillRect(0, 0, 4, 64); return glows[key] = c;
}
/* Ein Schwung Teilchen in alle Richtungen. speed: Felder je Sekunde */
function spray(x, y, n, colors, {speed = 5, wait = 0, size = .1, life = 600, kinds = ["dot", "dot", "twinkle", "strip"]} = {}) {
  for (let i = 0; i < n; i++) { const a = (i + Math.random()) / n * 6.283, v = speed * around(.45, 1.1); bit(any(kinds), x, y, any(colors), {vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * .25, g: 9, drag: 2.6, size: size * around(.7, 1.5), life: life * around(.7, 1.3), wait, turn: a, spin: around(-9, 9)}); }
}
function tick(now) {
  const dt = Math.max(0, Math.min(50, now - drawnAt)), t = dt / 1000, map = $("game").hidden, box = $(map ? "hill" : "field").getBoundingClientRect(), dots = Math.min(2, devicePixelRatio || 1), w = Math.round(innerWidth * dots), h = Math.round(innerHeight * dots), cell = (map ? 42 : box.width / SIZE) * dots; drawnAt = now; // Auf der Karte ist ein Feld 42 Punkte groß
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } pen.setTransform(1, 0, 0, 1, 0, 0); pen.clearRect(0, 0, w, h);
  bits = bits.filter(b => {
    if (b.wait > 0) { b.wait -= dt; return true; } b.age = (b.age || 0) + dt; const p = b.age / b.life; if (p >= 1) return false;
    const slow = Math.exp(-b.drag * t); b.vx *= slow; b.vy = b.vy * slow + b.g * t; b.x += b.vx * t; b.y += b.vy * t; b.turn += b.spin * t;
    pen.setTransform(cell, 0, 0, cell, box.left * dots + b.x * cell, box.top * dots + b.y * cell); pen.fillStyle = pen.strokeStyle = b.color; pen.globalAlpha = p < .55 ? 1 : (1 - p) / .45;
    const s = b.size * (p < .12 ? .4 + p * 5 : 1 - Math.max(0, p - .5) * .8);
    if (b.kind === "glow") { pen.globalAlpha = (1 - p) * .85; const r = b.size * (.55 + p * .6); pen.drawImage(glowOf(b.color), -r, -r, 2 * r, 2 * r); }
    else if (b.kind === "ray") { const long = b.far * Math.min(1, .3 + p * 5), w = b.size * (1 - p * .5), glow = w + b.glow; pen.rotate(b.turn); pen.globalAlpha = p < .15 ? p / .15 : p < .5 ? 1 : (1 - p) * 2; pen.drawImage(streakOf(b.color), 0, -glow, long, 2 * glow); pen.fillStyle = "#fff"; pen.fillRect(0, -w, long, 2 * w); }
    else if (b.kind === "ring") { const out = 1 - (1 - p) ** 3; pen.globalAlpha = 1 - p; pen.lineWidth = Math.max(.015, .2 * (1 - p)); pen.beginPath(); pen.arc(0, 0, b.size * out, 0, 7); pen.stroke(); }
    else if (b.kind === "dot") { pen.beginPath(); pen.arc(0, 0, s, 0, 7); pen.fill(); }
    else if (b.kind === "strip") { pen.rotate(b.turn); pen.scale(1, Math.cos(b.age / 70 + b.spin)); pen.fillRect(-s, -s * .55, 2 * s, 1.1 * s); }
    else if (b.kind === "twinkle") { pen.rotate(b.turn * .3); const r = s * 2.1 * (.75 + .25 * Math.sin(b.age / 45)); pen.scale(r, r); pen.fill(TWINKLE); }
    else { pen.rotate(b.turn); pen.scale(s / 16, s / 16); pen.translate(-20, -20); pen.fill(PATHS[b.kind]); } // Kleiner Splitter in der Form des Steins
    return true;
  });
  frame = bits.length ? requestAnimationFrame(tick) : 0;
}
function clearBits() { bits = []; cancelAnimationFrame(frame); frame = 0; pen.setTransform(1, 0, 0, 1, 0, 0); pen.clearRect(0, 0, canvas.width, canvas.height); }

/* Nur das Eis zerspringt, der Stein darunter bleibt liegen. */
let thawing = new Set();
function thaw(tile, delay = 0) {
  if (!isIce(tile.kind)) return; const kind = melt(tile.kind), wait = calm.matches ? 0 : delay * pace(), x = +tile.style.getPropertyValue("--c") + .5, y = +tile.style.getPropertyValue("--r") + .5; tile.kind = kind; sound.thaw();
  const bare = () => { if (tile.kind === kind) dress(tile, kind); }; if (wait) setTimeout(bare, wait); else bare(); bit("glow", x, y, "#bfeaff", {size: 1.1, life: 320, wait}); spray(x, y, 12, FROSTY, {wait, speed: 5, size: .13, life: 680, kinds: ["strip", "twinkle", "dot"]});
}
/* Der Sternenstaub dieser Felder wird eingesammelt. */
function sweepUp(cells) {
  if (!cells.length) return; sound.dust(cells.length); for (const [i, c] of cells.entries()) for (const e of document.querySelectorAll(`#ground [data-c="${c}"], #gates [data-c="${c}"]`)) {
    if (calm.matches) { e.remove(); continue; } e.removeAttribute("data-c"); e.animate([{opacity: 1}, {opacity: 0}], {duration: 260, delay: i * 30, fill: "both"}).onfinish = () => e.remove(); if (e.classList.contains("star")) spray(c % SIZE + .5, (c / SIZE | 0) + .5, 7, ["#ffd23c", "#fff3b0", "#fff"], {wait: i * 30, speed: 3.4, size: .1, life: 720, kinds: ["twinkle"]});
  }
}
/* Ein Stein bläht sich auf und zerspringt: Lichtblitz, Ring, Splitter in seiner Form und buntes Glitzern */
function burst(tile, delay = 0, few = false) {
  if (!tile?.isConnected) return; if (thawing.has(tile)) return thaw(tile, delay); if (DUST[tile.kind]) return crumble(tile, delay); tile.style.zIndex = 1; if (calm.matches) return tile.remove();
  const x = +tile.style.getPropertyValue("--c") + .5, y = +tile.style.getPropertyValue("--r") + .5, wait = delay * pace(), pop = wait + 80 * pace(), color = TINT[tile.kind] || PARTY[2], lively = Math.min(4, heat);
  tile.firstChild.animate([{transform: "none"}, {transform: "scale(.86,.8)", offset: .2}, {transform: "scale(1.34) rotate(8deg)", opacity: 1, offset: .55}, {transform: "scale(.1) rotate(40deg)", opacity: 0}], {duration: 210 * pace(), delay: wait, fill: "forwards", easing: "ease-out"}).onfinish = () => tile.remove();
  bit("glow", x, y, color, {size: 1.05, life: 280, wait: pop}); bit("ring", x, y, color, {size: .95, life: 380, wait: pop});
  for (let i = 0, n = few ? 2 : 5; i < n; i++) { const a = (i + Math.random() * .6) / n * 6.283, v = around(3.2, 5.6); bit(TINT[tile.kind] ? tile.kind : "dot", x, y, color, {vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2.4, g: 13, drag: 1.4, size: around(.12, .22), life: around(460, 760), wait: pop, turn: a, spin: around(-11, 11)}); }
  spray(x, y, few ? 3 : 4 + 2 * lively, PARTY, {wait: pop, speed: 4.6 + .5 * lively, size: .075}); if (!few) spray(x, y, 3, ["#fff", color], {wait: pop, speed: 3.2, size: .07, life: 760, kinds: ["twinkle"]});
}
/* Ein Block zerspringt in Brocken, Schleim zerspritzt */
function crumble(tile, delay = 0) {
  if (!tile?.isConnected) return; if (calm.matches) return tile.remove(); const x = +tile.style.getPropertyValue("--c") + .5, y = +tile.style.getPropertyValue("--r") + .5, wait = delay * pace(), dust = DUST[tile.kind]; if (tile.kind === SLIME) sound.slime(); else if (IMPS.includes(tile.kind)) sound.thaw(); else if (tile.kind !== SHIELD) sound.block(true);
  tile.firstChild.animate([{transform: "none"}, {transform: "scale(1.12) rotate(-5deg)", offset: .4}, {transform: "scale(1.2) rotate(6deg)", opacity: 0}], {duration: 170 * pace(), delay: wait, fill: "forwards"}).onfinish = () => tile.remove();
  bit("glow", x, y, dust[0], {size: 1.2, life: 300, wait}); bit("ring", x, y, "#fff", {size: 1, life: 360, wait}); spray(x, y, 13, dust, {wait, speed: 6, size: .16, life: 760, kinds: tile.kind === SLIME ? ["dot"] : ["strip", "strip", "dot"]}); spray(x, y, 7, PARTY, {wait, speed: 5, size: .08});
}
/* Ein Block verliert eine Lage */
function crack(tile, left) {
  if (!tile?.isConnected) return; if (IMPS.includes(left)) sound.imp(); else sound.block(); tile.kind = String(left); const i = tile.firstChild; i.innerHTML = THING[left]; const x = +tile.style.getPropertyValue("--c") + .5, y = +tile.style.getPropertyValue("--r") + .5;
  if (!calm.matches) i.animate([0, -9, 8, -6, 4, 0].map(x => ({transform: `translateX(${x}%) rotate(${x / 2}deg)`})), 300); spray(x, y, 8, DUST[left], {speed: 5, size: .12, life: 560, kinds: ["strip", "dot"]});
}
/* Die Steine einer großen Gruppe fliegen zusammen, daraus entsteht das Extra. */
function merge(tile, from, to) {
  if (calm.matches) return tile.remove(); tile.style.zIndex = 1;
  tile.firstChild.animate([{transform: "none"}, {transform: `translate(${(to % SIZE - from % SIZE) * 111}%,${((to / SIZE | 0) - (from / SIZE | 0)) * 111}%) scale(.5)`, opacity: .6}], {duration: 190 * pace(), fill: "forwards", easing: "ease-in"}).onfinish = () => tile.remove();
}
function effect(className, cell) {
  const e = document.createElement("div"); e.className = `effect ${className}`; e.style.left = `${cell % SIZE * 100 / SIZE}%`; e.style.top = `${(cell / SIZE | 0) * 100 / SIZE}%`;
  $("field").append(e); return e;
}
function sparks(cell) { const x = cell % SIZE + .5, y = (cell / SIZE | 0) + .5; bit("glow", x, y, PARTY[2], {size: 1.6, life: 420}); bit("ring", x, y, any(PARTY), {size: 1.5, life: 520}); spray(x, y, 26, PARTY, {speed: 7, size: .1, life: 800}); }
/* Feuerwerk, wenn das Ziel erreicht ist. Die späteren Raketen steigen höher, denn unten kommt dann schon die Karte am Ende. */
function fireworks() {
  for (let i = 0; i < 9; i++) { const x = around(1, SIZE - 1), y = around(.8, SIZE * (i < 4 ? .7 : .22)), wait = i * 210, own = [PARTY[i % 8], PARTY[(i + 3) % 8], "#fff"]; bit("glow", x, y, own[0], {size: 2.2, life: 420, wait}); bit("ring", x, y, own[1], {size: 2, life: 600, wait}); spray(x, y, 40, own, {speed: 9, size: .1, life: 1100, wait}); }
}
/* Lob für lange Ketten: Jeder Buchstabe springt in einer anderen Farbe herein */
function cheer(text) {
  if (calm.matches) return; document.querySelector(".cheer")?.remove(); const e = document.createElement("div"); e.className = "cheer"; e.setAttribute("aria-hidden", "true"); e.style.setProperty("--big", Math.min(15, 146 / text.length));
  [...text].forEach((l, i) => { const s = document.createElement("i"); s.textContent = l === " " ? "\u00a0" : l; s.style.setProperty("--c", PARTY[i % PARTY.length]); e.append(s); s.animate([{transform: "translateY(60%) scale(0) rotate(-25deg)", opacity: 0}, {transform: "translateY(-14%) scale(1.25) rotate(6deg)", opacity: 1, offset: .6}, {transform: "none", opacity: 1}], {duration: 340, delay: i * 32, easing: "ease-out", fill: "backwards"}); });
  $("board").append(e); e.animate([{opacity: 1, transform: "none"}, {opacity: 1, transform: "none", offset: .75}, {opacity: 0, transform: "scale(1.25)"}], {duration: 1250}).onfinish = () => e.remove();
  for (const x of [.25, .5, .75]) spray(SIZE * x, SIZE / 2, 22, PARTY, {speed: 9, size: .11, life: 950});
}
/* Das Feld leuchtet am Rand auf, je Runde der Kette in einer anderen Farbe */
function shimmer(n) { if (!calm.matches) { const c = paint(PARTY[(n * 3) % PARTY.length]); if (state.goals) return void $("ground").animate([{filter: `drop-shadow(0 0 4px ${c})`}, {filter: `drop-shadow(0 0 ${8 + 4 * n}px ${c})`, offset: .3}, {filter: `drop-shadow(0 0 4px ${c}00)`}], {duration: 520, easing: "ease-out"}); $("board").animate([{boxShadow: `0 0 0 0 ${c}`}, {boxShadow: `0 0 ${14 + 5 * n}px ${3 + n}px ${c}`, offset: .3}, {boxShadow: `0 0 0 0 ${c}00`}], {duration: 520, easing: "ease-out"}); } }
function plus(text, cells, color = "#fff") {
  if (calm.matches) return; const e = document.createElement("div"), at = f => cells.reduce((n, c) => n + f(c), 0) / cells.length;
  e.className = "plus"; e.textContent = text; e.style.setProperty("--c", color); e.style.left = `${Math.min(SIZE - .8, Math.max(.8, at(c => c % SIZE) + .5)) * 100 / SIZE}%`; e.style.top = `${Math.max(.8, at(c => c / SIZE | 0) + .5) * 100 / SIZE}%`; $("field").append(e);
  e.animate([{transform: "scale(.4)", opacity: 0}, {transform: "scale(1.45) rotate(-5deg)", opacity: 1, offset: .2}, {transform: "none", opacity: 1, offset: .4}, {transform: "none", opacity: 1, offset: .65}, {transform: "translateY(-70%)", opacity: 0}], {duration: 900, easing: "ease-out", fill: "both"}).onfinish = () => e.remove();
}
/* Lässt getroffene Steine nach time(Feld) platzen und zündet getroffene Extras. Fertig, wenn die ganze Kette fertig ist. */
const hits = (b, time) => {
  b.cells.forEach((c, i) => burst(b.tiles[i], time(c), b.cells.length > 12));
  return b.next.map(async n => { await beat(time(n.cell)); await fire(n); });
};
const reachOf = b => c => Math.max(Math.abs(c % SIZE - b.cell % SIZE), Math.abs((c / SIZE | 0) - (b.cell / SIZE | 0)));
async function fire(b) {
  b.tile?.remove(); b.mate?.remove(); if (calm.matches) return Promise.all(hits(b, () => 0));
  const {ROW, COL, CROSS, WIDE, BOMB, BLAST, RAINBOW} = Rules, {kind} = b;
  if (kind === RAINBOW) return shineOut(b);
  if (kind === Rules.COMET) return flyOff(b);
  if (kind === Rules.LASER || kind === Rules.LASERS || kind === Rules.NOVA || kind === Rules.GIANT) return shoot(b);
  if (kind === BOMB || kind === BLAST) return explode(b, kind === BOMB ? 5 : 7);
  if (kind === ROW || kind === COL || kind === CROSS || kind === WIDE) return launch(b);
  await explode(b, 2 * SIZE);
}
async function explode(b, wide) {
  sound.bomb(wide > 5); const bomb = effect("bomb", b.cell), far = reachOf(b); bomb.innerHTML = ICON[wide > 7 ? "@" : "*"];
  await bomb.animate([{transform: "scale(1)"}, {transform: "scale(.85)", offset: .4}, {transform: `scale(${wide > 5 ? 2.1 : 1.5})`}], {duration: 240 * pace(), easing: "ease-out"}).finished;
  bomb.remove(); const x = b.cell % SIZE + .5, y = (b.cell / SIZE | 0) + .5, big = wide / 2;
  bit("glow", x, y, "#ffd23c", {size: big * 1.1, life: 420}); ["#fff", "#ffd23c", "#ff8b2b", "#ff4757", "#ff6bd0", "#b06bff"].slice(0, wide > 5 ? 6 : 4).forEach((c, i) => bit("ring", x, y, c, {size: big * (1.05 - i * .08), life: 520, wait: i * 65}));
  spray(x, y, 34 + 5 * wide, [...PARTY, "#ffd23c", "#ff8b2b"], {speed: 3.2 * big, size: .13, life: 850});
  if (wide > 5) $("board").animate([0, -6, 5, -4, 3, 0].map(x => ({transform: `translateX(${x}px)`})), 300);
  await Promise.all([beat(300 + (wide > 7 ? 45 * SIZE : 0)), ...hits(b, c => 45 * far(c))]);
}
async function launch(b) {
  sound.rocket();
  const row = b.cell / SIZE | 0, col = b.cell % SIZE, last = SIZE - 1, speed = 48, {ROW, COL, WIDE} = Rules, side = b.kind === WIDE ? [-1, 0, 1] : [0], ways = [];
  for (const d of side) {
    if (b.kind !== ROW && col + d >= 0 && col + d <= last) ways.push([0, row, b.cell + d], [180, last - row, b.cell + d]);
    if (b.kind !== COL && row + d >= 0 && row + d <= last) ways.push([90, last - col, b.cell + d * SIZE], [270, col, b.cell + d * SIZE]);
  }
  await Promise.all([beat(260), ...hits(b, c => 60 + speed * reachOf(b)(c)), ...ways.filter(([, far]) => far).map(async ([turn, far, from]) => {
    const a = (turn - 90) * Math.PI / 180, span = (60 + speed * far) * pace(), x = from % SIZE + .5, y = (from / SIZE | 0) + .5; // Feuerschweif, kurz hinter der Rakete, damit man ihre Spitze sieht
    for (let d = 0; d <= far + .3; d += .2) { const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d, wait = span * (d / (far + .6)) ** .6 + 70 * pace(); bit("glow", px, py, any(["#ffd23c", "#ffd23c", "#ff8b2b", "#ff4757"]), {size: .62, life: 460, wait}); bit(any(["dot", "twinkle", "strip"]), px, py, any(PARTY), {vx: around(-1.8, 1.8), vy: around(-2.4, 1), g: 6, size: around(.06, .13), life: around(420, 780), wait}); }
    const rocket = effect("rocket", from), at = y => ({transform: `rotate(${turn}deg) translateY(${y}%) scale(1.45)`}); rocket.innerHTML = FLYER;
    await rocket.animate([at(0), at(-far * 100 - 60)], {duration: (60 + speed * far) * pace(), easing: "ease-in", fill: "forwards"}).finished; rocket.remove();
  })]);
}
/* Laser und Nova: Lichtstrahlen in vier oder acht Richtungen bis zum Rand */
async function shoot(b) {
  sound[b.kind === Rules.NOVA || b.kind === Rules.GIANT ? "nova" : "laser"]();
  const {NOVA, GIANT, LASERS} = Rules, star = b.kind === NOVA || b.kind === GIANT, wide = b.kind === GIANT || b.kind === LASERS, x = b.cell % SIZE + .5, y = (b.cell / SIZE | 0) + .5, core = effect("bomb", b.cell); core.innerHTML = ICON[star ? "$" : "x"];
  await core.animate([{transform: "scale(1)"}, {transform: "scale(.7) rotate(-20deg)", offset: .45}, {transform: `scale(${star ? 2 : 1.6}) rotate(${star ? 90 : 0}deg)`}], {duration: 240 * pace(), easing: "ease-in"}).finished; core.remove();
  for (let i = 0; i < 8; i++) {
    if (!star && !(i % 2)) continue; const a = i * Math.PI / 4, color = star ? PARTY[i] : i % 4 === 1 ? "#ff3da5" : "#2ee0d0"; ray(b.cell, a, SIZE * 1.5, color, wide ? .26 : .09);
    for (let d = .4; d < SIZE * 1.3; d += .45) { const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d; if (px < 0 || py < 0 || px > SIZE || py > SIZE) break; bit(any(["dot", "twinkle", "strip"]), px, py, any([color, "#fff", any(PARTY)]), {vx: around(-2.6, 2.6), vy: around(-3, 1.4), g: 7, size: around(.07, .14), life: around(450, 850), wait: d * 18}); }
  }
  bit("glow", x, y, star ? "#ffd23c" : "#ff3da5", {size: star ? 3 : 2, life: 480}); ["#fff", ...PARTY].slice(0, star ? 6 : 2).forEach((c, i) => bit("ring", x, y, c, {size: star ? SIZE * .7 - i * .5 : 1.8, life: 560, wait: i * 55}));
  if (star) { spray(x, y, 50, PARTY, {speed: 11, size: .13, life: 950}); $("board").animate([0, -5, 4, -3, 0].map(x => ({transform: `translateX(${x}px)`})), 260); }
  await Promise.all([beat(420), ...hits(b, c => 28 * reachOf(b)(c))]);
}
/* Der Komet räumt seine Nachbarn, fliegt im Bogen zum Ziel und schlägt dort ein */
async function flyOff(b) {
  sound.comet();
  const x = b.cell % SIZE, y = b.cell / SIZE | 0, span = 430, own = c => Math.abs(c % SIZE - x) + Math.abs((c / SIZE | 0) - y) < 2; sparks(b.cell);
  for (const t of b.targets) {
    const e = effect("comet", b.cell), dx = t % SIZE - x, dy = (t / SIZE | 0) - y, bend = dx < 0 ? 1 : -1, at = p => [dx * p - dy * .32 * bend * Math.sin(p * Math.PI) * .8, dy * p - 1.1 * Math.sin(p * Math.PI)]; e.innerHTML = ICON["%"];
    e.animate(Array.from({length: 9}, (_, i) => { const [px, py] = at(i / 8); return {transform: `translate(${px * 100}%,${py * 100}%) scale(${1 + .7 * Math.sin(i / 8 * Math.PI)}) rotate(${i * 45 * -bend}deg)`}; }), {duration: span * pace(), fill: "forwards"}).onfinish = () => { e.remove(); sparks(t); };
    for (let i = 0; i < 26; i++) { const [px, py] = at(i / 26), wait = span * pace() * i / 26; bit("glow", x + px + .5, y + py + .5, any(["#2ee0d0", "#2e8fff", "#ff6bd0"]), {size: .55, life: 380, wait}); bit(any(["dot", "twinkle"]), x + px + .5, y + py + .5, any(PARTY), {vx: around(-1.5, 1.5), vy: around(-1, 2), g: 4, size: around(.06, .12), life: 600, wait}); }
  }
  await Promise.all([beat(span + 60), ...hits(b, c => own(c) ? 0 : span)]);
}
/* Pulsar: Eine ruhige Welle läuft über das Feld, in der Farbe der Steine, die sie holt. Wen sie erreicht, der verschwindet oder wird zum anderen Extra. */
async function shineOut(b) {
  sound.pulsar(); const x = b.cell % SIZE, y = b.cell / SIZE | 0, far = c => Math.hypot(c % SIZE - x, (c / SIZE | 0) - y), size = 1 + Math.max(1, ...[...b.cells, ...b.next.map(n => n.cell)].map(far)), life = 900, hue = TINT[b.color] || "#fff";
  const due = c => 130 + life * (1 - Math.cbrt(1 - far(c) / size)), core = effect("bomb", b.cell); core.innerHTML = ICON["@"]; // due: Dann ist die Welle auf diesem Feld, sie wird nach außen langsamer
  core.animate([{transform: "none"}, {transform: "scale(.86)", offset: .25}, {transform: "scale(1.4)", opacity: 1, offset: .55}, {transform: "scale(1.7)", opacity: 0}], {duration: 600 * pace(), easing: "ease-in-out", fill: "forwards"}).onfinish = () => core.remove();
  bit("glow", x + .5, y + .5, hue, {size: 1.8, life: 600 * pace()}); [hue, "#fff"].forEach((c, i) => bit("ring", x + .5, y + .5, c, {size, life: life * pace(), wait: (130 + 110 * i) * pace()}));
  if (!b.turn) return Promise.all([beat(420), ...hits(b, due)]);
  await Promise.all(b.next.map(async n => {
    await beat(due(n.cell)); const old = n.tile; if (!old?.isConnected) return; n.tile = makeTile(n.kind, n.cell); n.tile.style.zIndex = 1; old.remove(); bit("glow", n.cell % SIZE + .5, (n.cell / SIZE | 0) + .5, hue, {size: 1, life: 380});
    n.tile.firstChild.animate([{transform: "scale(.2)"}, {transform: "scale(1.2)", offset: .7}, {transform: "none"}], 260 * pace());
  }));
  await beat(300); const order = b.next.map(n => n.cell); await Promise.all([beat(260), ...hits(b, c => 70 * (order.indexOf(c) % 6))]);
}
