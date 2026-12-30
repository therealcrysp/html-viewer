"use strict";
/* Die Zeichnungen von Blitzbirne. werkzeuge/kacheln.js macht daraus die Blätter in blitzbirne/tiles/. Das Spiel selbst liest nur die PNGs.
   Alles im selben Stil: runde Formen, weiche dunkle Umrisse, satte Flächen mit Licht von oben links, ein Glanzlicht. Ein Bild ist 100 × 100 groß, wenn nichts anderes dabeisteht. */
const STYLE = "";
/* Was in eine Zelle kommt: das Quadrat ab x, y mit der Seite size, dazu rundum 4 % für Umrisse. tile() in blitzbirne/bilder.js zeigt es mit denselben drei Zahlen an derselben Stelle. */
const cell = (art, x = 0, y = 0, size = 100) => `<svg viewBox="${x - size * .04} ${y - size * .04} ${size * 1.08} ${size * 1.08}" aria-hidden="true">${art.replaceAll("\n", "")}</svg>`;
const INK = "#2a1745", LINE = `stroke="${INK}" stroke-width="3.1" stroke-linejoin="round" stroke-linecap="round"`;
/* Jede Fläche bekommt Licht von oben links und Schatten unten rechts, der Umriss liegt darüber */
const SHADE = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><radialGradient id="shade" cx=".34" cy=".26" r=".85"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".34" stop-color="#fff" stop-opacity=".08"/><stop offset=".62" stop-color="#2a1745" stop-opacity="0"/><stop offset="1" stop-color="#2a1745" stop-opacity=".3"/></radialGradient></defs></svg>`;
if (typeof document !== "undefined") document.body.insertAdjacentHTML("afterbegin", SHADE);
const shaded = (tag, shape, fill, more) => fill === "none" ? `<${tag} ${shape} fill="none" ${LINE}${more}/>` : `<g${more}><${tag} ${shape} fill="${fill}"/><${tag} ${shape} fill="url(#shade)"/><${tag} ${shape} fill="none" ${LINE}/></g>`;
const blob = (d, fill, more = "") => shaded("path", `d="${d}"`, fill, more), disc = (x, y, rx, fill, ry = rx, more = "") => shaded("ellipse", `cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"`, fill, more);
const flat = (d, fill, more = "") => `<path d="${d}" fill="${fill}"${more}/>`, dot = (x, y, r, fill = INK, ry = r, more = "") => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${ry}" fill="${fill}"${more}/>`, inked = (d, width = 3.6) => nib(d, INK, width);
const both = draw => draw + `<g transform="matrix(-1 0 0 1 100 0)">${draw}</g>`; // Dasselbe noch einmal gespiegelt: Ohren, Hörner, Backen
/* Ein Auge. dx, dy: wohin es schaut (−1 bis 1), shut: geschlossen */
const eye = (x, y, r = 8, {dx = 0, dy = 0, shut} = {}) => shut ? inked(`M${x - r * .85} ${y}q${r * .85} ${r * .9} ${r * 1.7} 0`) : `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="${INK}" stroke-width="2.6"/>${dot(+(x + dx * r * .4).toFixed(1), +(y + dy * r * .4).toFixed(1), +(r * .56).toFixed(1))}${dot(+(x + dx * r * .4 + r * .2).toFixed(1), +(y + dy * r * .4 - r * .2).toFixed(1), +(r * .19).toFixed(1), "#fff")}`;
const pair = (x, y, r, look) => eye(x, y, r, look) + eye(100 - x, y, r, look);
/* Der Mund: zu (Lächeln) oder offen. (x, y) ist seine Mitte oben, w die halbe Breite */
const mouth = (y, w, open, x = 50) => open ? `<path d="M${x - w} ${y}q${w} ${w * .5} ${w * 2} 0 0 ${w * 1.7}-${w} ${w * 1.8}T${x - w} ${y}z" fill="#8f1d3f" ${LINE}/>${flat(`M${x - w * .55} ${y + w * 1.25}q${w * .55}-${w * .6} ${w * 1.1} 0-${w * .5} ${w * .55}-${w * 1.1} 0z`, "#ff7d9c")}` : inked(`M${x - w} ${y}q${w} ${w * .8} ${w * 2} 0`);
const wool = (n, x, y, r, deep = .3) => turnsOf(n, (_, i) => { const a = 2 * Math.PI * i / n - Math.PI / 2, b = a + 2 * Math.PI / n, p = t => `${(x + r * Math.cos(t)).toFixed(1)} ${(y + r * Math.sin(t)).toFixed(1)}`, k = r * Math.sin(Math.PI / n) * (1 + deep); return `${i ? "" : `M${p(a)}`}A${k.toFixed(1)} ${k.toFixed(1)} 0 0 1 ${p(b)}`; }) + "z"; // Wolke aus n Bögen

/* Köpfe von vorn in ihren Teilen. back liegt unter den Augen, front darüber, beim Reden offen. eyes: Mitte und Halbmesser des linken Auges, das rechte liegt gespiegelt */
const HEADS = {
  pig: {eyes: [34, 44, 8], back: both(blob("M24 34L14 11q17-1 27 11z", "#ff8fb0")) + disc(50, 54, 38, "#ffabc4", 35) + both(dot(22, 65, 6.500, "#ff7ea3", 5, ' opacity=".7"')), front: open => disc(50, 62, 16, "#ff86a8", 11) + both(dot(44, 62, 2.600, INK, 4)) + mouth(78, 8, open) + gleam("M22 42q4-10 13-14", 4, .6)},
  cow: {eyes: [36, 43, 8], back: both(blob("M30 25q-14-1-17-15 12 1 25 8z", "#f8e6bd") + blob("M22 41Q3 40 4 27q13-3 23 6z", "#8a5a3c")) + blob("M50 14c22 0 32 12 32 30 0 10-4 16-6 24-3 14-14 20-26 20s-23-6-26-20c-2-8-6-14-6-24 0-18 10-30 32-30z", "#fff6ea") + flat("M57 16c15 2 23.500 12 23 28q-10 11-20 3c-6-8-7-20-3-31z", "#8a5a3c"), front: open => disc(50, 72, 25, "#ffb3c4", 15) + both(dot(40, 68, 2.800, INK, 3.800)) + mouth(76, 8, open)},
  cat: {eyes: [33, 52, 8.500], back: both(blob("M17 44L15 9q15 4 26 17z", "#ffa53f") + flat("M22 32l-2-15q8 3 13 9z", "#ff8fb0")) + disc(50, 56, 38, "#ffb454", 33) + nib("M50 25v11M40 27l2 8M60 27l-2 8", "#e07b1c", 4), front: open => blob("M44.500 63.500h11l-5.500 6z", "#ff7d9c") + (open ? mouth(71, 8, true) : inked("M50 69q-1 8-9 7M50 69q1 8 9 7", 3)) + inked("M15 57l13 3M14 68l14-2M85 57l-13 3M86 68l-14-2", 2.600)},
  dog: {eyes: [36, 44, 8], back: disc(50, 54, 35, "#e0a566", 35) + flat("M64 30c12 0 17 8 16 17s-10 12-17 9-12-9-10-16 5-10 11-10z", "#a8672f") + both(blob("M27 26C7 22 2 50 9 67c9 5 18-5 20-19z", "#a8672f")), front: open => disc(50, 68, 21, "#fff1dc", 15) + blob("M41 58q9-5 18 0-1 8-9 9-8-1-9-9z", INK) + (open ? mouth(73, 8, true) : inked("M50 67v5M40 72q5 6 10 0 5 6 10 0", 3))},
  frog: {eyes: [28, 28, 10.500], back: both(disc(28, 29, 17, "#74d444")) + disc(50, 59, 43, "#74d444", 31) + dot(50, 76, 25, "#c6f191", 10), front: open => both(dot(44, 49, 1.900) + dot(17, 66, 6, "#ff9ab8", 4.500, ' opacity=".75"')) + (open ? mouth(58, 19, true) : inked("M24 60q26 19 52 0"))},
  sheep: {eyes: [41.500, 53, 7], back: blob(wool(9, 50, 50, 34), "#fffaf0") + both(blob("M32 53q-17-5-20 5 6 11 20 4z", "#f3c9a5")) + blob("M50 34c14 0 20 9 19 23-1 15-9 26-19 26S32 72 31 57c-1-14 5-23 19-23z", "#ffdfc2") + blob(wool(6, 50, 33, 13, .25), "#fffaf0"), front: open => inked("M45 67l5 4 5-4", 3) + (open ? mouth(73, 5.500, true) : inked("M50 71v4", 3))},
  hen: {eyes: [33, 47, 8.500], back: blob("M34 26q-6-16 7-15 1-9 9-6 9-4 11 5 12 0 5 16z", "#ff4747") + blob("M50 18c22 0 35 16 35 39S70 92 50 92 15 80 15 57s13-39 35-39z", "#fffaf0"), front: open => blob("M43 69q-5 15 7 17 12-2 7-17z", "#ff4747") + (open ? blob("M34 58q16-10 32 0L50 63z", "#ffb52e") + blob("M37 66l13-3 13 3-13 10z", "#f59a14") : blob("M34 60q16-14 32 0-6 10-16 12-10-2-16-12z", "#ffb52e") + inked("M35 61q15 4 30 0", 2.600)) + both(dot(23, 62, 5.500, "#ff9ab8", 4, ' opacity=".7"'))},
  bear: {eyes: [34, 46, 8], back: both(disc(20, 25, 13.500, "#a8663a") + dot(21, 26, 7, "#eab98c")) + disc(50, 54, 39, "#b8743f", 35), front: open => disc(50, 68, 19, "#f4d3aa", 14) + blob("M41 60q9-6 18 0-2 8-9 8t-9-8z", INK) + (open ? mouth(72, 6.500, true) : inked("M50 68v3M42 72q8 7 16 0", 3))},
  fox: {eyes: [34, 50, 8], back: both(blob("M13 46L11 7q20 7 31 22z", "#ff7f32") + flat("M17.500 27L15 13q8 3 13 9z", INK)) + blob("M50 23c24 0 39 13 39 28 0 9-21 38-39 40-18-2-39-31-39-40 0-15 15-28 39-28z", "#ff7f32") + both(flat("M13 51c14-5 29 3 36.500 38C32 86 13.500 60 13 51z", "#fff")), front: open => (open ? mouth(74, 7, true) : "") + dot(50, open ? 70 : 85, 6.500, INK, 5)},
  mouse: {eyes: [37.500, 51, 8.500], back: both(disc(22, 28, 20, "#aeb7cf") + dot(23, 29, 11.500, "#ffb0c5")) + blob("M50 26c20 0 32 12 32 30S66 90 50 90 18 74 18 56s12-30 32-30z", "#cdd4e6"), front: open => (open ? mouth(74, 7, true) : blob("M45 77h10v8.500H45z", "#fff") + inked("M50 78v7M40 75q10 5 20 0", 2.600)) + disc(50, 68, 6.500, "#ff7d9c", 5) + inked("M12 62l14 3M13 74l13-3M88 62l-14 3M87 74l-13-3", 2.400)},
  elephant: {eyes: [37, 42, 8], back: both(blob("M33 24C8 10-2 38 6 62c8 12 21 7 27-4z", "#93abdd") + flat("M29 32C15 25 9 40 13 56c5 6 12 3 16-4z", "#ffb9cc")) + disc(50, 45, 31, "#aec3f0", 31), front: open => (open ? mouth(74, 6, true, 36) : "") + blob("M40 57c0 13 0 21 3 28 5 11 21 9 21-2 0-7-9-7-9-2 0 4-3 3-3-1 0-8 7-12 7-23z", "#aec3f0") + inked("M41 66q5 3 10 0M43 75q4 2 8-1", 2.200)},
  rabbit: {eyes: [36, 56, 8.500], back: both(blob("M36 36C17 16 20-1 29 3c10 4 16 17 16 31z", "#fff6f0") + flat("M35 28C25 17 25 9 29.500 10c5 2 8 10 9 18z", "#ffabc4")) + disc(50, 60, 34, "#fff6f0", 31), front: open => both(dot(24, 70, 6, "#ff9ab8", 4.500, ' opacity=".7"')) + blob("M45 67h10l-5 5.500z", "#ff7d9c") + (open ? mouth(75, 7, true) : blob("M45.500 78h9v8h-9z", "#fff") + inked("M50 73v5M42 76q8 5 16 0M50 79v6", 2.600))}
};

/* Tiere von der Seite, sie laufen nach rechts. Bei Tieren mit einem Kopf aus koepfe.png fehlt er hier. */
const FUR = {pig: "#ffabc4", cow: "#fff6ea", cat: "#ffb454", dog: "#e0a566", bear: "#b8743f", elephant: "#aec3f0", mouse: "#cdd4e6", fox: "#ff7f32"};
const shank = (x, y, to, color) => `${inked(`M${x} ${y}V${to}`, 11)}${nib(`M${x} ${y}V${to}`, color, 5)}`;
const four = (kind, color = FUR[kind]) => shank(24, 64, 90, color) + shank(62, 64, 90, color) + ({pig: nib("M10 48q-8-2-6-9t8-1", INK, 3.600), elephant: inked("M12 46Q3 52 4 66", 4)}[kind] || nib("M12 48Q2 44 3 28", INK, 9) + nib("M12 48Q2 44 3 28", color, 3.400)) + disc(43, 54, 35, color, 21) + (kind === "cow" ? flat("M24 38q14-6 18 4-2 12-14 12-10-6-4-16zM50 62q10-6 16 2-4 9-12 9-8-4-4-11z", "#8a5a3c") : "") + shank(34, 70, 92, color) + shank(52, 70, 92, color);
const BEASTS = {
  ...Object.fromEntries(["pig", "cow", "cat", "dog", "elephant"].map(k => [k, () => four(k)])),
  sheep: () => shank(24, 62, 88, "#ffdfc2") + shank(56, 62, 88, "#ffdfc2") + blob(wool(11, 41, 50, 27, .34), "#fffaf0") + shank(33, 72, 91, "#ffdfc2") + shank(48, 72, 91, "#ffdfc2"),
  hen: () => inked("M42 74v15l-7 4M42 89l8 4M56 74v15l-7 4M56 89l8 4", 4) + blob("M12 34q-10 4-4 14-8 6 2 14c4 16 20 21 36 20 22-1 36-14 37-32q0-8-3-14H56q-1 12-14 14-12 1-20-4-4-8-10-12z", "#fffaf0") + blob("M28 58q12-6 24 1-4 12-15 10-8-3-9-11z", "#f3e4cf"),
  spider: () => both(inked("M36 50Q22 30 10 40L5 56M34 56Q18 46 8 60L6 76M36 62Q22 60 16 74L16 90M42 68Q34 72 30 84L32 94", 4)) + disc(50, 56, 23, "#7b4bd6", 21) + eye(42, 52, 7) + eye(58, 52, 7) + inked("M43 65q7 5 14 0", 3) + gleam("M34 50q3-9 11-12", 3.600, .5),
  ant: () => inked("M40 60L28 74l-6 14M50 62l-2 16-6 12M58 60l8 16 0 14M42 58L32 70 18 78M52 62l8 14-4 14M60 58l14 12 8 14", 3.800) + disc(24, 54, 17, "#c2452d", 13) + disc(50, 56, 12, "#c2452d", 10) + inked("M78 34q2-12 10-14M86 36q6-9 12-8", 3) + disc(77, 48, 16, "#c2452d", 15) + eye(75, 45, 5) + eye(86, 45, 5) + inked("M76 55q5 3 9 0", 2.600),
  snake: () => inked("M8 82q14 8 26 0t26 0 26-4q10-8 2-18-8-8-18-2-10 4-18-4-8-14 6-24", 17) + nib("M8 82q14 8 26 0t26 0 26-4q10-8 2-18-8-8-18-2-10 4-18-4-8-14 6-24", "#58c94a", 10) + disc(62, 24, 17, "#58c94a", 13) + eye(58, 19, 6, {dx: .5}) + eye(71, 19, 6, {dx: .5}) + nib("M78 28l10 3M88 31l6-3M88 31l5 4", "#ff4747", 3),
  fish: () => blob("M22 52L4 32q-2 20 0 40z", "#ff9326") + disc(54, 52, 36, "#ff9326", 24) + flat("M44 29c8 14 8 32 0 46q8 1.500 14 0c7-15 7-32 0-46.500q-8-1-14 .5z", "#fff") + eye(74, 46, 7.500, {dx: .4}) + inked("M78 62q6 0 9-4", 3) + blob("M50 54q-12 2-14 12 12 2 18-6z", "#ffb52e"),
  stool: () => nib("M34 40L22 92", INK, 12) + nib("M34 40L22 92", "#b8743f", 5.500) + nib("M66 40l12 52", INK, 12) + nib("M66 40l12 52", "#b8743f", 5.500) + nib("M50 40v52", INK, 12) + nib("M50 40v52", "#c98a50", 5.500) + disc(50, 34, 40, "#e0a566", 13) + gleam("M20 31q10-6 26-6", 4, .6)
};

/* Essen und anderer Kram */
const FOOD = {
  apple: blob("M50 31c-9-9-35-7-35 21 0 20 14 39 26 39 4 0 5-2 9-2s5 2 9 2c12 0 26-19 26-39 0-28-26-30-35-21z", "#ff4747") + inked("M50 31q1-10-5-16", 4.500) + blob("M53 21q3-14 20-14-2 15-20 14z", "#74d444") + gleam("M25 54q0-12 11-15", 5, .7),
  banana: blob("M19 14c-4 32 16 56 56 54 9 0 13 8 6 13C44 98 0 70 6 18c1-8 13-11 13-4z", "#ffd93b") + blob("M7 17c1-8 13-11 12-3l-1 6-12 1z", "#8a5a3c") + nib("M14 30c2 30 24 48 58 47", "#e0a800", 3.200) + gleam("M24 34c4 16 14 26 28 30", 3.600, .7),
  cheese: blob("M7 60L66 22c16 2 26 12 27 28v32q0 5-5 5H12q-5 0-5-5z", "#ffc933") + blob("M7 60L66 22c16 2 26 12 27 28q-50-2-86 10z", "#ffe27a") + disc(30, 73, 7, "#e09a00", 6) + disc(58, 66, 9, "#e09a00", 8) + disc(80, 76, 5, "#e09a00") + disc(62, 38, 5, "#f2b91f", 3.500),
  ice: blob("M29 54h42L50 97z", "#e9a85c") + nib("M37 57l18 27M50 57l9 17M63 57L45 84M50 57l-9 17", "#b8743f", 2.400) + blob("M23 50c-9-32 12-42 27-42s36 10 27 42q-6 11-12 2-6 10-13 1-6 10-14 0-8 8-15-3z", "#ff9ac0") + disc(56, 9, 7, "#ff4747") + gleam("M31 34q2-12 11-15", 5, .75),
  pizza: blob("M10 29q40-22 80 0L50 95z", "#ffd45e") + blob("M7 28q43-26 86 0 4 9-5 11-38-19-76 0-9-2-5-11z", "#d98e3f") + disc(40, 48, 8, "#ff5a4a") + disc(62, 50, 7.500, "#ff5a4a") + disc(50, 70, 6.500, "#ff5a4a") + nib("M53 40l5 3M37 62l4 4", "#4caf3a", 4),
  donut: `<path fill-rule="evenodd" d="M50 14a38 38 0 1 0 0 76 38 38 0 0 0 0-76zM50 41a11 11 0 1 1 0 22 11 11 0 0 1 0-22z" fill="#e9a85c" ${LINE}/><path fill-rule="evenodd" d="M50 14C28 14 13 30 13 50c0 12 6 9 9 5s8 0 7 7 8 11 13 7 6 0 10 5 11 2 12-5 7-4 11 0 13-1 13-17c0-22-16-38-38-38zM50 41a11 11 0 1 1 0 22 11 11 0 0 1 0-22z" fill="#ff7fb2" ${LINE}/>` + nib("M29 40l5-5M46 25l7 1M68 31l4 5M75 51l-1 6M25 53l-1 1", "#fff", 4) + nib("M36 29l-3 0M60 24l3 3M73 43l3-3", "#ffd93b", 4),
  berry: blob("M50 26c14-10 36-2 36 18 0 22-22 46-36 48-14-2-36-26-36-48 0-20 22-28 36-18z", "#ff3f5c") + nib("M32 48v2M50 44v2M68 48v2M40 62v2M60 62v2M50 76v2", "#ffe27a", 4.500) + blob("M50 30q-13 5-20-4 4-5 11-5-1-9 9-13 10 4 9 13 7 0 11 5-7 9-20 4z", "#58c94a") + gleam("M23 46q0-8 7-11", 4.500, .7),
  egg: blob("M24 24c10-14 26-6 38-10 14-4 32 10 28 28-3 12 4 22-8 34-12 10-22 2-34 8-14 6-36 4-38-14-2-12 8-14 6-26-1-8 4-14 8-20z", "#fffaf0") + disc(52, 48, 18, "#ffc21f") + gleam("M42 44q2-7 9-8", 4, .85),
  toast: blob("M21 40C6 26 18 9 34 12h32c16-3 28 14 13 28v42q0 8-8 8H29q-8 0-8-8z", "#d98e3f") + flat("M28 39C17 28 24 17 35 19h30c11-2 18 9 7 20v40q0 4-4 4H32q-4 0-4-4z", "#ffdf9e") + blob("M36 42h24v20H36z", "#ffe45c", ' transform="rotate(-9 48 52)"'),
  cherry: inked("M32 62Q36 26 66 12M70 62Q74 34 66 12", 4) + blob("M66 13q14-12 28 1-14 13-28-1z", "#58c94a") + disc(30, 72, 19, "#ff3f5c") + disc(70, 72, 19, "#ff3f5c") + gleam("M20 70q1-8 8-10M60 70q1-8 8-10", 4, .75),
  melon: blob("M5 34h90c0 30-20 52-45 52S5 64 5 34z", "#3fae4c") + flat("M11 36h78c-2 24-18 43-39 43S13 60 11 36z", "#eaffc9") + flat("M17 36h66c-2 20-16 36-33 36S19 56 17 36z", "#ff4f63") + inked("M5 34h90") + nib("M32 46v3M46 44v3M60 46v3M39 57v3M54 57v3M70 44l-1 3", INK, 4.500),
  carrot: blob("M22 34c10-14 30-6 30 6 6 20 20 34 40 48-26 0-60-16-70-40-3-5-2-10 0-14z", "#ff8a2b", ' transform="rotate(8 50 50)"') + nib("M40 58l10-8M56 72l9-9M34 44l5-4", "#c95f0c", 3.200) + blob("M30 34Q6 36 6 20q8-2 14 2-4-14 8-18 8 6 6 16 6-10 16-4 0 14-20 18z", "#58c94a")
};
const STUFF = {
  shoe: blob("M6 78V44q0-8 8-6 12 6 22-6l8-10q4-4 8 0l22 26q20 4 22 20v10z", "#3f8cff") + blob("M4 76h92q2 14-10 14H12Q3 90 4 76z", "#fffaf0") + nib("M48 34l-8 7M56 43l-8 7M64 52l-8 7", "#fff", 4.500) + flat("M10 48q14 3 24-7l-2 12q-10 8-22 6z", "#fff", ' opacity=".45"'),
  brick: blob("M6 46l18-20h70v32L78 80H6z", "#c2452d") + blob("M6 46l18-20h70L78 46z", "#e8694a") + inked("M78 46v34M78 46l16-20") + disc(34, 36, 7, "#7d2415", 4) + disc(54, 36, 7, "#7d2415", 4) + disc(73, 36, 6, "#7d2415", 4),
  bulb: blob("M38 72h24v14q0 8-12 8t-12-8z", "#b9c2d6") + inked("M38 79h24M39 86h22", 3) + blob("M50 6c20 0 32 14 32 31 0 14-9 20-14 28-2 4-2 8-2 8H34s0-4-2-8c-5-8-14-14-14-28C18 20 30 6 50 6z", "#ffe45c") + inked("M42 72V52l-6-8 8 3 6-7 6 7 8-3-6 8v20", 2.800) + gleam("M27 34q1-13 12-18", 5, .8),
  key: `<path fill-rule="evenodd" d="M28 8a24 24 0 1 0 10 46l8 8v10h10v10h10v10h20V74L58 46A24 24 0 0 0 28 8zM26 22a9 9 0 1 1 0 18 9 9 0 0 1 0-18z" fill="#ffc933" ${LINE}/>` + gleam("M12 30q1-10 9-14", 4, .75),
  hammer: blob("M44 40h14v50q-7 6-14 0z", "#c98a50") + blob("M18 14h46q18 0 24 20-12-6-24-4v14H18q-4 0-4-4V18q0-4 4-4z", "#9aa7c7") + gleam("M22 22h34", 4, .6),
  cactus: blob("M38 74V28q0-20 12-20t12 20v8q0 6 6 5t6-7v-4q0-7 7-7t7 7v8q0 18-18 19h-8v17z", "#46b84a") + blob("M38 60h-6Q16 58 16 42v-6q0-7 7-7t7 7v5q0 6 8 6z", "#46b84a") + nib("M46 20v6M54 34v6M46 48v6M54 60v6M23 38v4M80 32v4", "#eaffc9", 3.200) + blob("M26 72h48l-5 22H31z", "#e8694a") + disc(56, 9, 6, "#ff7fb2"),
  duck: blob("M10 54q-6-8 0-12 8 10 24 8 14 0 18-8-12-12-6-24C54 4 78 2 84 20c4 12-4 20-4 28 10 12 8 38-16 42H34C16 90 8 70 10 54z", "#ffd93b") + blob("M82 20q16-4 16 4-2 10-18 8z", "#ff8a2b") + eye(68, 20, 6.500, {dx: .3}) + blob("M34 60q14-6 28 2-2 16-16 14-12-4-12-16z", "#ffbf1f") + gleam("M53 18q2-7 8-9", 3.600, .8),
  clock: inked("M26 84l-8 10M74 84l8 10", 6) + blob("M12 32q-8-14 4-20 12-4 18 8zM88 32q8-14-4-20-12-4-18 8z", "#ffd93b") + disc(50, 54, 37, "#ff4f6d") + disc(50, 54, 27, "#fffaf0") + inked("M50 54V36M50 54l12 8", 4.500) + dot(50, 54, 3.500) + inked("M50 17v-7", 5),
  soap: blob("M12 50q0-10 10-10h56q10 0 10 10v18q0 14-14 14H26q-14 0-14-14z", "#8fe0ff") + flat("M24 48h52q4 0 4 5H20q0-5 4-5z", "#fff", ' opacity=".7"') + disc(30, 28, 11, "#e4f8ff") + disc(52, 18, 8, "#e4f8ff") + disc(68, 30, 6, "#e4f8ff") + nib("M36 64q14 8 28 0", "#3aa7d6", 4),
  umbrella: inked("M50 14V80q0 12 10 12t10-10", 6) + blob("M6 52C8 24 28 12 50 12s42 12 44 40q-8-8-15 0-7-8-14 0-7-8-15 0-7-8-15 0-7-8-14 0-7-8-15 0z", "#9a5cff") + flat("M50 13c-10 8-15 22-15 38q7-7 15 0 8-7 15 0c0-16-5-30-15-38z", "#c9a4ff") + inked("M50 12c-10 8-15 22-15 39M50 12c10 8 15 22 15 39M50 5v7", 3)
};

/* ---------- Figuren ---------- */
const spiral = (x, y, r) => inked([...Array(17).keys()].map(i => { const a = i * .85, d = r * i / 16; return `${i ? "L" : "M"}${(x + Math.cos(a) * d).toFixed(1)} ${(y + Math.sin(a) * d).toFixed(1)}`; }).join(""), 2.8);
const leaf = (x, y, turn, long = 24) => `<path d="M0 0q${long * .3}-${long * .55} 0-${long}-${long * .3} ${long * .45} 0 ${long}z" fill="#4fb83c" ${LINE} transform="translate(${x} ${y}) rotate(${turn})"/>`;
const PETS = {
  banane: blob("M57 3q10-3 12 5l-2 9C90 36 84 68 57 79 43 84 28 79 28 71 47 62 50 40 51 18z", "#ffd93b") + blob("M57 3q10-3 12 5l-2 8q-8 2-15.500 1z", "#8a5a3c") + nib("M59 24c5 18 1 36-14 48", "#e0a800", 2.800),
  tomate: disc(50, 46, 34, "#ff5245", 30) + [-62, -22, 22, 62].map(a => leaf(50, 20, a, 21)).join("") + inked("M50 20V8", 5) + gleam("M24 44q1-12 11-17", 4.500, .7),
  karotte: [-34, 0, 34].map(a => leaf(50, 20, a, 26)).join("") + blob("M50 15c20 0 29 10 27 24-2 17-15 37-27 42-12-5-25-25-27-42-2-14 7-24 27-24z", "#ff8a2b") + nib("M30 56h9M61 62h8M42 70h7", "#c95f0c", 3),
  avocado: blob("M50 3c15 0 19 12 21 23 2 12 14 18 12 34C81 75 67 81 50 81S19 75 17 60c-2-16 10-22 12-34C31 15 35 3 50 3z", "#3f8a3a") + flat("M50 9c10 0 13 9 15 18 3 14 13 19 12 32-1 11-12 16-27 16s-26-5-27-16c-1-13 9-18 12-32 2-9 5-18 15-18z", "#dcee84") + disc(50, 59, 12.500, "#a8663a") + gleam("M43 56q1-4 5-5", 3, .7),
  aubergine: blob("M50 12c17 0 23 11 24 24 1 10 10 14 9 26-1 13-15 19-33 19s-32-6-33-19c-1-12 8-16 9-26 1-13 7-24 24-24z", "#8a4bd6") + blob("M50 26q-7 9-11 1-9 5-10-5 7-14 21-14t21 14q-1 10-10 5-4 8-11-1z", "#4fb83c") + inked("M50 9V-1", 6) + gleam("M27 60q0-9 5-14", 4.500, .5),
  ananas: [-56, 56, -28, 28, 0].map(a => leaf(50, 22, a, a ? 27 : 32)).join("") + disc(50, 48, 27, "#ffb92e", 33) + nib("M27 36l38 42M36 22l39 40M24 54l22 24M73 36L35 78M64 22L25 62M76 54L54 78", "#e08a12", 2.400) + dot(50, 50, 21, "#ffc94f", 13)
};
const FACES = {Happy: eye(39, 47, 8.500, {dx: .25}) + eye(61, 47, 8.500, {dx: .25}) + inked("M40 60q10 9 20 0"), Wow: eye(39, 47, 8.500, {dx: .25}) + eye(61, 47, 8.500, {dx: .25}) + mouth(58, 11, true), Dizzy: spiral(38, 48, 9) + spiral(62, 48, 9) + mouth(63, 6, true)};
const ARMS = inked("M80 48q13-3 12-17", 4.200) + disc(92, 27, 5.500, "#fff") + inked("M21 50q-12 3-12 16", 4.200) + disc(9, 70, 5.500, "#fff");
const LEG = inked("M50 72v17", 4.600) + `<path d="M44 87h9q12 2 11 11H43q-2-7 1-11z" fill="var(--p)" ${LINE}/><path d="M44 96.500h19" stroke="#fff" stroke-width="2.600"/>`;
/* Die Blitzbirne, halb Birne, halb Glühbirne */
const BULB = leaf(56, 8, 62, 25) + blob("M50 17c10 0 15 7 16 16 1 9 6 13 12 20 6 6 9 12 9 19 0 15-16 24-37 24S13 87 13 72c0-7 3-13 9-19 6-7 11-11 12-20 1-9 6-16 16-16z", "#ffd21f") + flat("M50 23c6 0 9 5 10 12 1 11 7 15 13 22 5 5 7 10 7 15 0 11-13 18-30 18 26-6 24-26 14-36S46 36 44 25q3-2 6-2z", "#ffb800", ' opacity=".55"') + blob("M39 3h22q3 0 3 4v11q0 4-3 4H39q-3 0-3-4V7q0-4 3-4z", "#c3cade") + inked("M36 10h28M36 16h28", 2.600) + gleam("M23 66q2-9 10-15", 5, .85) + both(dot(23, 78, 6, "#ff8a5c", 4.500, ' opacity=".7"'));
const BULB_FACES = {Happy: pair(37, 63, 9, {dy: -.2}) + inked("M39 76q11 9 22 0"), Wow: pair(37, 63, 9, {dy: -.2}) + mouth(74, 11, true), Wink: eye(37, 63, 9, {dy: -.2}) + inked("M55 64q8-8 16 0") + mouth(74, 11, true), Dizzy: spiral(37, 63, 9) + spiral(63, 63, 9) + mouth(77, 7, true)};

/* ---------- Was einzelne Minispiele brauchen ---------- */
/* Zählen */
const coin = color => disc(50, 54, 42, INK, 42) + disc(50, 49, 42, color) + `<circle cx="50" cy="49" r="33" fill="none" stroke="${INK}" stroke-width="2.4" opacity=".4"/>` + gleam("M18 44q3-16 17-21", 5, .8);
const TAG = blob("M4 50L26 22h66q4 0 4 4v48q0 4-4 4H26z", "#fffaf0") + disc(22, 50, 5, "#ff5c9a");
const BUS = `${blob("M5 78V18Q5 6 17 6h118q10 0 13 10l8 28v34z", "#ff5c9a")}${blob("M15 18h20v24H15zM41 18h20v24H41zM67 18h20v24H67zM125 18h11l8 24h-19z", "#7ed0ff")}${flat("M5 54h150v7H5z", "#fffaf0")}${blob("M93 18h25v60H93z", "#ffe27a")}${inked("M105.500 18v60", 2.400)}${[34, 137].map(x => disc(x, 78, 12, INK) + dot(x, 78, 5, "#c3cade")).join("")}${gleam("M20 24l8-3", 3, .8)}`, STOP = inked("M50 40v56", 7) + disc(50, 26, 22, "#ffd21f");
/* Suchen */
const WOOL = ["#ff5c9a", "#3f8cff", "#ffd21f", "#3fae5c", "#9a5cff", "#ff8a2b"], KNIT = {
  plain: () => "", bands: c => flat("M31.800 26h30.400v7H31.800zM31.800 40h30.400v7H31.800z", c), dots: c => dot(40, 29, 4.200, c) + dot(54, 29, 4.200, c) + dot(47, 40, 4.200, c) + dot(40, 51, 4.200, c) + dot(55, 51, 4.200, c), zigzag: c => nib("M34 33l6.500-7 6.500 7 6.500-7 6.500 7M34 48l6.500-7 6.500 7 6.500-7 6.500 7", c, 4.600),
  heart: c => flat("M47 54c-16-11-13-23-6-23 4 0 6 4 6 4s2-4 6-4c7 0 10 12-6 23z", c), star: c => flat(zigzag(5, 47, 40, 13, 5.600), c), rows: c => nib("M39 25v27M47 25v29M55 25v28", c, 4.200)
};
const sockBase = c => blob("M30 12h34v34q0 9 8 14l12 8q12 10 4 20-9 10-25 3L40 74Q30 68 30 56z", c), sockCuff = c => flat("M83 69.500q9.500 9 3.300 17-4.300 4.700-11.300 4.500-1-14 8-21.500z", c) + blob("M27 6h40v14H27z", c);
const SKIN = ["#74d444", "#ff8a2b", "#8f7bff", "#2fd1c0", "#ff7fb2", "#ffd21f"], CROWN = {
  horns: both(blob("M30 24Q14 20 16 2q12 4 22 13z", "#fff6ea")), feelers: both(inked("M38 18Q34 6 26 4", 3.600) + disc(25, 4, 4.600, "#ff4747")), hat: blob("M22 21h56q3 7-28 7t-28-7z", "#2c4bd8") + blob("M34 20l2-20h28l2 20q-16 4-32 0z", "#3f6bff") + flat("M35 13h30l.700 6q-15 3.500-31.400 0z", "#ff5c9a"), bow: blob("M50 13L30 3q-6 9 0 20zM50 13l20-10q6 9 0 20z", "#ff5c9a") + disc(50, 13, 5.500, "#ff8fbf")
}, JAW = {
  fangs: blob("M30 62h40q-3 17-20 17T30 62z", "#8f1d3f") + blob("M34 62h9l-4.500 9zM57 62h9l-4.500 9z", "#fff"), tongue: inked("M32 62q18 12 36 0") + blob("M46 67h16v10q-8 9-16 0z", "#ff6f8f"), grin: blob("M28 60q22 7 44 0-2 17-22 17T28 60z", "#fff") + inked("M39 63v12M50 64v13M61 63v12", 2.600), tiny: disc(50, 68, 5, "#8f1d3f", 6)
}, GAZE = {1: [[50, 42, 13]], 2: [[37, 43, 9.500], [63, 43, 9.500]], 3: [[30, 45, 8], [50, 36, 8], [70, 45, 8]], 4: [[25, 47, 6.800], [41, 37, 6.800], [59, 37, 6.800], [75, 47, 6.800]]};
const monster = skin => blob("M13 94V54C13 29 28 17 50 17s37 12 37 37v40l-12-8-12.500 8-12.500-8-12.500 8L25 86z", skin) + flat("M20 60C20 36 30 25 46 23 32 33 28 50 29 76l-9-3z", "#fff", ' opacity=".28"');
const DUCK_SLEEPY = STUFF.duck.replace(eye(68, 20, 6.500, {dx: .3}), eye(68, 19, 6.500, {shut: true})), DUCK_BLUE = STUFF.duck.replace("#ff8a2b", "#3f8cff"), DUCK_HAT = blob("M46 8h38q2 4-19 4T46 8z", INK) + blob("M54 7V-8h22V7z", INK);
/* Merken */
const CUP = blob("M22 14h56l14 74q-42 12-84 0z", "#ff4f6d") + flat("M16.500 44h67l3.400 18h-73.800z", "#fffaf0") + disc(50, 14, 28, "#ff7f96", 6) + gleam("M30 24l-9 50", 5, .5);
const DRAPE = `<path d="M0 0h52v120q-6 5-13 0t-13 0-13 0-13 0z" fill="#e2355f" stroke="${INK}" stroke-width="2"/>` + nib("M13 0v118M26 0v118M39 0v118", "#b81f47", 3);
const NOTE = `<path d="M9 18V5l10-2v12" fill="none" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><ellipse cx="6.500" cy="18" rx="3.500" ry="2.800" fill="#fff"/><ellipse cx="16.500" cy="15" rx="3.500" ry="2.800" fill="#fff"/>`;
/* Treffen */
const BUG_WINGS = both(`<ellipse cx="28" cy="32" rx="21" ry="12" transform="rotate(28 28 32)" fill="#e8f7ff" fill-opacity=".85" stroke="${INK}" stroke-width="3"/>`);
const GNAT = inked("M42 72l-9 15M50 74v16M58 72l9 15", 3) + disc(50, 60, 15, "#7a6b99", 19) + nib("M38 62q12 5 24 0M40 70q10 5 20 0", "#574a75", 4) + disc(50, 40, 15, "#8f7fb3", 13) + eye(43, 37, 7.500) + eye(57, 37, 7.500) + inked("M50 50v15", 3.400), BEETLE = disc(50, 56, 27, "#ff4747", 25) + inked("M50 32v49", 3) + dot(38, 50, 4.600) + dot(62, 50, 4.600) + dot(40, 66, 4.600) + dot(60, 66, 4.600) + disc(50, 30, 15, INK, 11) + eye(43, 29, 5.500) + eye(57, 29, 5.500) + inked("M42 20l-7-9M58 20l7-9", 3);
const SPLAT = "M50 12l7 16 15-10-3 18 20-3-14 14 17 9-19 5 9 17-18-6-3 20-11-16-11 16-3-20-18 6 9-17-19-5 17-9-14-14 20 3-3-18 15 10z";
const SPLASHED = flat(SPLAT, "#8fd43f", ` stroke="${INK}" stroke-width="3"`) + eye(42, 48, 6, {dx: -1, dy: -1}) + eye(58, 48, 6, {dx: 1, dy: 1}) + inked("M42 62q8-6 16 0", 3);
const CAMERA = blob("M10 32h20l7-12h26l7 12h20q5 0 5 5v44q0 5-5 5H10q-5 0-5-5V37q0-5 5-5z", "#ff5c9a") + disc(50, 57, 21, "#fffaf0") + disc(50, 57, 14, "#3f8cff") + dot(45, 52, 4, "#fff") + dot(84, 42, 4, "#ffe45c");
const PUMP = blob("M38 40h24v50H38z", "#ff8a2b") + blob("M26 88h48v9H26z", "#7a4a86"), LEVER = inked("M50 42V16", 6) + blob("M28 8h44v10H28z", "#ffd21f");
const wheel = x => disc(x, 31, 7, INK, 7) + dot(x, 31, 3, "#b9c2d6"), CARS = {
  small: ["#ff4f6d", c => blob("M6 28V20q0-6 8-7l8-10h24l12 10q12 1 12 8v7z", c) + flat("M25 6h9v8H19zM37 6h8l8 8H37z", "#bdeeff") + wheel(20) + wheel(55)], van: ["#ffd21f", c => blob("M4 28V4q0-3 3-3h50l14 13q8 1 8 7v7z", c) + flat("M56 6l10 9H54V6z", "#bdeeff") + flat("M10 10h36v5H10z", "#fff", ' opacity=".6"') + wheel(20) + wheel(63)], truck: ["#3f8cff", c => blob("M2 28V1h64v27z", "#fffaf0") + blob("M66 28V9h16l12 11v8z", c) + flat("M72 12h9l7 7H72z", "#bdeeff") + flat("M10 9h46v11H10z", "#ff8a2b") + wheel(16) + wheel(34) + wheel(80)]
};
const FROG = both(blob("M24 62Q4 58 6 80q10 10 24 2z", "#58b832")) + disc(50, 58, 28, "#74d444", 25) + both(disc(34, 32, 11, "#74d444")) + both(blob("M30 78l-10 12h18z", "#74d444")) + eye(34, 31, 7, {dy: -1}) + eye(66, 31, 7, {dy: -1}) + inked("M36 60q14 10 28 0") + dot(28, 58, 4, "#ff9ab8") + dot(72, 58, 4, "#ff9ab8");
const PLATE = disc(50, 50, 48, "#fffaf0", 17) + `<ellipse cx="50" cy="47" rx="31" ry="9" fill="#dfe9ff" stroke="${INK}" stroke-width="2.400"/>`, TOAST = disc(50, 15, 44, "#e9a85c", 12) + dot(50, 12, 32, "#ffdf9e", 6);
const cake = disc(50, 16, 47, "#d98e3f", 12.500) + dot(50, 12.500, 38, "#ffd98a", 7), PANCAKE = cake + gleam("M24 10q8-3 16-3.500", 3, .7);
/* Denken */
const paint = c => blob("M50 6c20-4 40 12 42 34 2 20-6 40-24 50-18 8-44 6-54-10C2 62 4 34 18 20 27 11 38 8 50 6z", c) + gleam("M20 46q2-20 18-26", 6, .55);
const bottle = c => blob("M38 8h24v22q20 8 20 32 0 30-32 30T18 62q0-24 20-32z", "#e8f7ff") + flat("M22 58h56q3 30-28 30T22 58z", c) + blob("M36 4h28v9H36z", "#c98a50") + inked("M22 58h56", 2.600) + gleam("M28 50q3-10 11-14", 4.500, .9);
const CAULDRON = inked("M26 88l-7 9M74 88l7 9", 6) + blob("M10 36h80q8 58-40 58T10 36z", "#5b5676") + disc(50, 36, 45, "#746e96", 11) + gleam("M20 56q2 16 12 25", 4.500, .4);
const HAT = blob("M16 20Q50 34 84 20 62 12 58-6L48-32 40-6Q36 12 16 20z", "#2c4bd8") + flat(zigzag(5, 49, 4, 6, 2.600), "#ffd21f"), SPEECH = blob("M8 2h84q6 0 6 6v64q0 6-6 6H34L10 96l6-18H8q-6 0-6-6V8q0-6 6-6z", "#fffaf0");
const HULLS = ["#ff5c9a", "#ffd21f", "#74d444", "#4fb3ff", "#ff8a2b", "#b98bff"], hull = c => `<path d="M50 87q-7 6 1 13" fill="none" stroke="${INK}" stroke-width="3"/>` + blob("M50 4c23 0 36 17 36 38 0 22-20 41-32 45h-8C34 83 14 64 14 42 14 21 27 4 50 4z", c) + gleam("M25 36q2-14 12-19", 5, .8);
const DIAL = disc(50, 50, 46, "#fffaf0") + turnsOf(12, (a, i) => `<path d="M50 9v${i % 3 ? 4 : 8}" stroke="${INK}" stroke-width="${i % 3 ? 2.400 : 4}" stroke-linecap="round" transform="rotate(${a} 50 50)"/>`);
const CATERPILLAR = inked("M34 10L26-10M66 10l8-20", 4) + disc(26, -12, 5, "#ff5c9a") + disc(74, -12, 5, "#ff5c9a") + disc(50, 50, 47, "#74d444") + eye(32, 34, 10) + eye(68, 34, 10) + mouth(54, 24, true);
const MARKS = [disc(50, 50, 40, "#3f8cff"), blob(zigzag(10, 50, 54, 50, 24), "#ffd21f"), blob("M50 90C14 64 8 42 15 28 24 12 42 16 50 33 58 16 76 12 85 28 92 42 86 64 50 90z", "#ff4f6d")];
const WINGS = both(blob("M49 40C40 6 6 2 4 30c-2 20 12 30 26 28C12 62 12 92 28 94c14 2 20-20 21-34z", "#c9a4ff") + flat("M44 40C36 14 12 12 10 30c0 14 12 22 34 18z", "#e2ceff")) + inked("M46 24Q42 10 34 8M54 24q4-14 12-16", 3) + disc(50, 50, 6, "#5b5676", 28);
const arrow = c => blob("M50 2l44 44H72v50H28V46H6z", c), ARROW_FACE = eye(40, 44, 7) + eye(60, 44, 7) + inked("M41 60q9 8 18 0"), ARROW_DIZZY = inked("M34 38l10 10M44 38L34 48M56 38l10 10M66 38L56 48", 4) + mouth(58, 7, true);
/* Anfassen */
const STACK = {
  patty: blob("M8 8q42-8 84 0 6 6 0 13-42 7-84 0-6-7 0-13z", "#8a4b2a"), cheese: blob("M4 7h92L84 16l-9-3-11 9-12-9H40l-9 7-9-7z", "#ffc933"), salad: blob("M4 10q6-8 14-3 8-7 16 0 8-6 16 0 8-6 16 0 8-6 16 0 9-4 14 4-4 10-12 6-8 7-17 1-9 7-18 0-9 6-17 0-9 5-15-1-9 2-13-7z", "#6ccf3f"), tomato: blob("M8 8h84q5 7 0 13H8q-5-6 0-13z", "#ff4f4f") + nib("M18 14.500h12M40 14.500h16M66 14.500h14", "#ffb0a0", 3), onion: blob("M10 9h80q5 5 0 10H10q-5-5 0-10z", "#f0d9ff") + nib("M20 14h18M48 14h12M70 14h10", "#b98bff", 2.600), egg: blob("M5 13q4-8 16-5 12-7 24-3 14-5 24 1 20-3 26 6-2 9-20 7-18 5-34 1-32 4-36-7z", "#fffaf0") + disc(52, 11, 15, "#ffc21f", 6)
}, LID = blob("M6 32Q8 3 50 3t44 29q0 4-5 4H11q-5 0-5-4z", "#e9a85c") + nib("M30 15l3-2M48 9l4 0M66 14l3 2M42 21l3-1M58 21l3 1", "#fff3cf", 3.400), BASE = blob("M6 4h88q4 0 3 5-2 12-14 12H17Q5 21 3 9 2 4 6 4z", "#e9a85c");
const RAG = blob("M12 30q8-14 26-10 16-10 30 0 18-4 22 14 6 16-2 30-4 18-22 14-16 10-32 0-18 2-22-16-8-18 0-32z", "#ffd21f") + nib("M28 40q22 10 44 0M26 60q22 10 48 0", "#e0a800", 3.400);
const PIECES = {line: ["V-2", "V102"], bend: ["V-2", "H102"], cross: ["V-2", "H102", "V102"]}, armsOf = kind => PIECES[kind].map(d => `M50 50${d}`).join(""); // Rohre in ihrer Ausgangslage, das Spiel dreht sie
/* Kupferrohre mit Sichtfenster: an jedem Ende ein Flansch mit Schrauben, in der Mitte eine Muffe. Das Wasser füllt das Fenster. */
const ENDS = {"V-2": 0, H102: 90, V102: 180}, path = (kind, inset = false) => { // Weiche Bögen statt Knicke. inset: endet vor dem Flansch
  const [up, right, down] = inset ? [17, 83, 83] : [-2, 102, 102]; return kind === "line" ? `M50 ${up}V${down}` : `M50 ${up}V18Q50 50 82 50H${right}` + (kind === "cross" ? `M50 ${up}V${down}M82 50Q50 50 50 82` : ""); };
const stroke = (d, color, width, more = "") => `<path d="${d}" stroke="${color}" stroke-width="${width}" fill="none" stroke-linejoin="round"${more}/>`;
const flange = d => `<g transform="rotate(${ENDS[d]} 50 50)"><rect x="23" y="1" width="54" height="15" rx="5" fill="#c9d3e6" stroke="${INK}" stroke-width="3.4"/><path d="M27 6h46" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/>${dot(30, 10.500, 2.400)}${dot(70, 10.500, 2.400)}</g>`;
const pipe = kind => `<rect x="3" y="3" width="94" height="94" rx="16" fill="#e4fbfb" stroke="${INK}" stroke-width="3" opacity=".55"/>`
  + stroke(path(kind), INK, 45) + stroke(path(kind), "#c9621f", 38) + stroke(path(kind), "#f08a34", 30) + stroke(path(kind), "#ffc27a", 7, ` transform="translate(-10 -10)" opacity=".9"`)
  + stroke(path(kind), INK, 20, ` stroke-linecap="round"`) + stroke(path(kind), "#dff1f7", 15, ` stroke-linecap="round"`)
  + PIECES[kind].map(flange).join("");
const water = kind => { const inside = path(kind, true); return stroke(inside, "#2f8ff5", 15, ` stroke-linecap="round"`) + stroke(inside, "#bfe6ff", 4, ` stroke-linecap="round" stroke-dasharray="7 11"`); };
const TAP = blob("M26 40h44q14 0 14 14v44H62V60H26z", "#c3cade") + blob("M38 20h12v20H38zM26 12h36v10H26z", "#ff4f6d"), TUB = blob("M8 22h144q0 40-34 40H42Q8 62 8 22z", "#fffaf0") + inked("M40 62l-6 6M120 62l6 6", 5), RIM = blob("M2 16h156v10H2z", "#ffb0c9");
const TV = inked("M50 24L34 6M50 24L68 8") + blob("M8 24h84q5 0 5 5v50q0 5-5 5H8q-5 0-5-5V29q0-5 5-5z", "#9a5cff") + blob("M14 34h54v40H14z", "#bdeeff") + dot(82, 44, 4, "#ffd21f") + dot(82, 60, 4, "#ffd21f") + eye(32, 50, 6) + eye(50, 50, 6) + inked("M34 63q7 5 14 0", 3), RADIO = inked("M24 34L70 8", 4) + blob("M8 34h84q5 0 5 5v42q0 5-5 5H8q-5 0-5-5V39q0-5 5-5z", "#ff8a2b") + disc(30, 60, 16, "#fffaf0") + dot(30, 60, 6) + blob("M56 46h32v11H56z", "#fffaf0") + dot(63, 71, 4.500) + dot(80, 71, 4.500);
const PLUG = blob("M32 60v24M68 60v24", "none") + inked("M34 62v26M66 62v26", 8) + blob("M18 26q0-12 12-12h40q12 0 12 12v22q0 16-16 16H34q-16 0-16-16z", "#ff5c9a") + gleam("M28 26h22", 4, .7);
const BIN = blob("M20 28h60l-6 64H26z", "#8f9bb8") + inked("M38 42l3 38M50 42v38M62 42l-3 38", 3.400) + blob("M12 18h76v11H12z", "#aab5cf") + blob("M40 10h20v8H40z", "#aab5cf"), gulp = open => blob("M8 92V50C8 24 26 10 50 10s42 14 42 40v42l-12-7-10 7-10-7-10 7-10-7-10 7-10-7z", "#9a5cff") + eye(35, 32, 10, {dx: -.6}) + eye(65, 32, 10, {dx: -.6}) + (open ? blob("M20 52q30-10 60 0 2 30-30 30T20 52z", "#8f1d3f") + flat("M34 74q16-12 32 0-14 8-32 0z", "#ff7d9c") + blob("M26 51l10-2-4 10zM74 51l-10-2 4 10z", "#fff") : inked("M26 60q24 16 48 0"));
const jelly = skin => blob("M50 8c30 0 44 20 44 46 0 28-18 42-44 42S6 82 6 54C6 28 20 8 50 8z", skin) + dot(50, 68, 26, "#fff", 21, ' opacity=".35"') + both(blob("M20 20Q10 4 20 0q8 8 14 12z", "#fffaf0")) + both(dot(17, 56, 6, "#ff7ea3", 4.500, ' opacity=".7"')), jellyFace = mood => (mood > .66 ? inked("M26 38l12 5-12 5M74 38l-12 5 12 5", 4) : eye(34, 40, 9, {dy: -mood}) + eye(66, 40, 9, {dy: -mood})) + (mood > .15 ? mouth(56, 7 + mood * 9, true) : inked("M40 60h20")); // mood: 0 ernst bis 1 lachend
const FEATHER = blob("M14 90Q22 40 60 18 84 4 92 8 98 36 74 56 50 74 22 78z", "#4fb3ff") + inked("M12 94L70 34", 3.400), FORK = inked("M50 98V54M50 56Q26 50 26 20M50 56q24-6 24-36", 12) + nib("M50 98V54M50 56Q26 50 26 20M50 56q24-6 24-36", "#c98a50", 6);
/* Streiche */
const SPLASH = blob(wool(9, 50, 54, 36, .5), "#fffaf0"), STUFFING = disc(50, 50, 13, "#ff3f5c") + gleam("M43 47q1-5 6-6", 4, .8), PUDDING = blob("M22 34q28-14 56 0l12 44q-40 16-80 0z", "#ffd45e") + blob("M22 34q28-14 56 0l4 14q-7 8-12 0-6 9-13 1-6 9-13 0-6 8-12 0-6 7-13-1z", "#8a4b2a") + eye(40, 62, 6) + eye(60, 62, 6) + inked("M45 72q5 4 10 0", 3);
const LOUPE = inked("M62 62L88 88", 12) + disc(40, 40, 29, "#c6f3ff") + inked("M30 40h20", 6), MIRROR = blob("M43 66h14v30H43z", "#ff8a2b") + disc(50, 38, 32, "#ffd21f", 35) + disc(50, 38, 22, "#c6f3ff", 25) + gleam("M38 38q1-12 9-16", 5), BUBBLES = [[36, 58, 30], [74, 30, 20], [78, 76, 15]].map(([x, y, r]) => disc(x, y, r, "#d6f4ff") + gleam(`M${x - r * .5} ${y}q0-${r * .4} ${r * .4}-${r * .5}`, 4)).join("");
/* Zeichen der Minispiele, die kein Bild aus einem anderen Blatt zeigen */
const SIGNS = {
  iconPaint: disc(34, 36, 24, "#ff4747") + disc(68, 40, 22, "#3f8cff") + disc(50, 70, 23, "#ffd21f"),
  iconTrain: disc(20, 62, 16, "#74d444") + disc(42, 54, 17, "#8fe05a") + disc(70, 46, 25, "#74d444") + eye(62, 42, 7) + eye(79, 42, 7) + inked("M62 56q8 6 16 0M62 22l-5-12M78 22l6-11", 3.400),
  iconWindow: blob("M8 8h84v84H8z", "#bdeeff") + inked("M50 8v84M8 50h84") + blob("M58 62l26-10 8 22-26 12q-10-14-8-24z", "#ffd21f") + gleam("M18 40l18-20M20 78l14-16", 4, .8),
  iconDrop: blob("M50 66q14 17 14 23a14 11 0 0 1-28 0q0-6 14-23z", "#3f9bff"),
  iconSling: inked("M50 96V62M50 64Q24 58 24 26M50 64q26-6 26-38", 13) + nib("M50 96V62M50 64Q24 58 24 26M50 64q26-6 26-38", "#c98a50", 6),
  iconPuzzle: blob("M14 14h72v72H14z", "#7ed0ff") + blob("M50 14h36v36H72q4 12-6 12t-6-12H50V38q-12 4-12-6t12-6z", "#ffd21f"),
  iconCards: blob("M8 26l38-10 14 52-38 10z", "#ff5c9a") + blob("M44 22h42v56H44z", "#fffaf0"),
  iconBalloon: `<path d="M50 88q-6 6 2 12" fill="none" stroke="${INK}" stroke-width="3"/>` + blob("M50 6c22 0 34 16 34 36 0 22-20 42-31 45h-6C36 84 16 64 16 42 16 22 28 6 50 6z", "#ff5c9a") + eye(39, 40, 8) + eye(61, 40, 8) + mouth(56, 8, true) + gleam("M25 36q2-14 12-19", 5, .8),
  iconBridge: blob("M2 58h26v38H2zM72 58h26v38H72z", "#8bd450") + blob("M20 50h60v9H20z", "#c98a50"),
  iconPancakes: [66, 50, 34].map((y, i) => `<g transform="translate(${[4, 9, 5][i]} ${y}) scale(.9)">${cake}</g>`).join("") + blob("M42 34h18v11H42z", "#ffe45c")
};

/* ---------- Was in welche Zelle kommt, Namen wie in tiles/liste.js ---------- */
const each = (list, draw) => Object.assign({}, ...Object.entries(list).map(([key, value]) => draw(key, value))), cells = (list, end = "", ...at) => each(list, (key, art) => ({[key + end]: cell(art, ...at)}));
const EYE = [38.75, 38.75, 22.5]; // Augen liegen in der Mitte ihrer Zelle, stark vergrößert
const pupil = r => dot(50, 50, +(r * .56).toFixed(1)) + dot(+(50 + r * .2).toFixed(1), +(50 - r * .2).toFixed(1), +(r * .19).toFixed(1), "#fff"), SHADES = {red: "#ff4747", blue: "#3f8cff", yellow: "#ffd21f", white: "#fffaf0"};
const ART = {
  essen: cells(FOOD), dinge: cells(STUFF), tiere: cells(each(BEASTS, (key, draw) => ({[`${key}Body`]: draw()}))),
  koepfe: each(HEADS, (key, {back, front}) => ({[`${key}Head`]: cell(back), [`${key}Mouth`]: cell(front(false)), [`${key}MouthOpen`]: cell(front(true))})),
  augen: each(HEADS, (key, {eyes: [, , r]}) => ({[`${key}Eye`]: cell(`<circle cx="50" cy="50" r="${r}" fill="#fff" stroke="${INK}" stroke-width="2.6"/>`, ...EYE), [`${key}Pupil`]: cell(pupil(r), ...EYE), [`${key}EyeShut`]: cell(eye(50, 50, r, {shut: true}), ...EYE)})),
  figuren: {...cells(PETS, "", -8, -8, 116), arms: cell(ARMS), ...each(FACES, (key, art) => ({[`face${key}`]: cell(art)})), birne: cell(BULB, 0, -3), ...each(BULB_FACES, (key, art) => ({[`birne${key}`]: cell(art)}))},
  bein: {leg: cell(LEG, 38, 69, 32)},
  socken: each(WOOL, (i, c) => ({[`sock${i}`]: cell(sockBase(c)), [`cuff${i}`]: cell(sockCuff(c)), ...each(KNIT, (key, draw) => ({[key + i]: cell(draw(c))}))})),
  monster: {...each(SKIN, (i, c) => ({[`monster${i}`]: cell(monster(c))})), ...cells(CROWN), ...cells(JAW), ...each(GAZE, (n, list) => ({[`eyes${n}`]: cell(list.map(([x, y, r]) => eye(x, y, r)).join(""))}))},
  requisiten: {
    ...each(SHADES, (key, c) => ({[`${key}Paint`]: cell(paint(c))})), ...each(MARKS, (i, art) => ({[`mark${i}`]: cell(art)})), dial: cell(DIAL),
    ...each({...SHADES, orange: "#ff9326", green: "#4fbf4a", violet: "#9a5cff", pink: "#ff9ac0", sky: "#a9d8ff"}, (key, c) => ({[`${key}Bottle`]: cell(bottle(c))})), wizardHat: cell(HAT, 0, -49), cauldron: cell(CAULDRON), speech: cell(SPEECH),
    coinCopper: cell(coin("#f0a35c")), coinSilver: cell(coin("#dfe5f2")), coinGold: cell(coin("#ffd21f")), priceTag: cell(TAG), busStop: cell(STOP),
    ...each(HULLS, (i, c) => ({[`balloon${i}`]: cell(hull(c))})), caterpillar0: cell(disc(50, 50, 46, "#8fe05a")), caterpillar1: cell(disc(50, 50, 46, "#74d444")), caterpillarHead: cell(CATERPILLAR, -9.5, -19, 119),
    ...each(PIECES, key => ({[`${key}Pipe`]: cell(pipe(key)), [`${key}Water`]: cell(water(key), -12, -12, 124)})), tap: cell(TAP), tub: cell(TUB, 0, -45, 160), tubRim: cell(RIM, 0, -45, 160), plug: cell(PLUG), tv: cell(TV), radio: cell(RADIO),
    gnat: cell(GNAT), beetle: cell(BEETLE), bugWings: cell(BUG_WINGS), splat: cell(SPLASHED), camera: cell(CAMERA), pump: cell(PUMP), pumpLever: cell(LEVER), roadFrog: cell(FROG),
    ...each(CARS, (key, [c, draw]) => ({[`${key}Car`]: cell(draw(c), -1, -29, 96)})), plate: cell(PLATE), toastSlice: cell(TOAST, 0, -35), pancake: cell(PANCAKE, 0, -35),
    duckSleepy: cell(DUCK_SLEEPY), duckBlue: cell(DUCK_BLUE), duckHat: cell(DUCK_HAT, 15, -48), cup: cell(CUP), note: cell(NOTE, 0, 0, 24),
    ...cells(STACK, "Layer", 0, -36), bunTop: cell(LID, 0, -32), bunBase: cell(BASE, 0, -38),
    rag: cell(RAG), bin: cell(BIN), gulpOpen: cell(gulp(true)), gulpShut: cell(gulp(false)), feather: cell(FEATHER), slingshot: cell(FORK), pudding: cell(PUDDING), loupe: cell(LOUPE), mirror: cell(MIRROR), soapBubbles: cell(BUBBLES)
  },
  gross: {
    ...each(["#ff8a2b", "#2fd1c0", "#ff7fb2", "#a78bff"], (i, c) => ({[`jelly${i}`]: cell(jelly(c))})), ...each([0, 1, 2, 3, 4, 5, 6], (_, n) => ({[`jellyFace${n}`]: cell(jellyFace(n / 6))})),
    butterfly: cell(WINGS), bus: cell(BUS, 0, -34, 160), drape: cell(DRAPE, -35, 0, 122), arrowBlue: cell(arrow("#4fb3ff")), arrowPink: cell(arrow("#ff7fb2")), arrowFace: cell(ARROW_FACE), arrowDizzy: cell(ARROW_DIZZY), cream: cell(SPLASH), creamCherry: cell(STUFFING)
  },
  symbole: cells(SIGNS)
};
