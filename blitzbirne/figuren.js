"use strict";
/* ---------- Figuren ----------
   Obst und Gemüse mit Gummibeinen. Die Turnschuhe haben die Farbe des Spielers (--p). Dazu die Blitzbirne selbst, halb Birne, halb Glühbirne. */
const spiral = (x, y, r) => inked(range(17).map(i => { const a = i * .85, d = r * i / 16; return `${i ? "L" : "M"}${(x + Math.cos(a) * d).toFixed(1)} ${(y + Math.sin(a) * d).toFixed(1)}`; }).join(""), 2.8);
const leaf = (x, y, turn, long = 24) => `<path d="M0 0q${long * .3}-${long * .55} 0-${long}-${long * .3} ${long * .45} 0 ${long}z" fill="#4fb83c" ${LINE} transform="translate(${x} ${y}) rotate(${turn})"/>`;
/* Körper und wo das Gesicht sitzt. Die Beine beginnen bei y = 72. */
const PETS = {
  banane: {at: [65, 36, .9], art: blob("M57 3q10-3 12 5l-2 9C90 36 84 68 57 79 43 84 28 79 28 71 47 62 50 40 51 18z", "#ffd93b") + blob("M57 3q10-3 12 5l-2 8q-8 2-15.500 1z", "#8a5a3c") + nib("M59 24c5 18 1 36-14 48", "#e0a800", 2.800)},
  tomate: {at: [50, 47, 1.1], art: disc(50, 46, 34, "#ff5245", 30) + [-62, -22, 22, 62].map(a => leaf(50, 20, a, 21)).join("") + inked("M50 20V8", 5) + gleam("M24 44q1-12 11-17", 4.500, .7)},
  karotte: {at: [50, 38, 1], art: [-34, 0, 34].map(a => leaf(50, 20, a, 26)).join("") + blob("M50 15c20 0 29 10 27 24-2 17-15 37-27 42-12-5-25-25-27-42-2-14 7-24 27-24z", "#ff8a2b") + nib("M30 56h9M61 62h8M42 70h7", "#c95f0c", 3)},
  avocado: {at: [50, 31, .85], art: blob("M50 3c15 0 19 12 21 23 2 12 14 18 12 34C81 75 67 81 50 81S19 75 17 60c-2-16 10-22 12-34C31 15 35 3 50 3z", "#3f8a3a") + flat("M50 9c10 0 13 9 15 18 3 14 13 19 12 32-1 11-12 16-27 16s-26-5-27-16c-1-13 9-18 12-32 2-9 5-18 15-18z", "#dcee84") + disc(50, 59, 12.500, "#a8663a") + gleam("M43 56q1-4 5-5", 3, .7)},
  aubergine: {at: [50, 48, 1.1], art: blob("M50 12c17 0 23 11 24 24 1 10 10 14 9 26-1 13-15 19-33 19s-32-6-33-19c-1-12 8-16 9-26 1-13 7-24 24-24z", "#8a4bd6") + blob("M50 26q-7 9-11 1-9 5-10-5 7-14 21-14t21 14q-1 10-10 5-4 8-11-1z", "#4fb83c") + inked("M50 9V-1", 6) + gleam("M27 60q0-9 5-14", 4.500, .5)},
  ananas: {at: [50, 49, 1], art: [-56, 56, -28, 28, 0].map(a => leaf(50, 22, a, a ? 27 : 32)).join("") + disc(50, 48, 27, "#ffb92e", 33) + nib("M27 36l38 42M36 22l39 40M24 54l22 24M73 36L35 78M64 22L25 62M76 54L54 78", "#e08a12", 2.400) + dot(50, 50, 21, "#ffc94f", 13)}
};
/* mood: "" lächelt, "wow" jubelt, "dizzy" sieht Sterne */
const looks = ([x, y, s], mood = "") => `<g transform="translate(${x} ${y}) scale(${s}) translate(-50 -50)">${mood === "dizzy" ? spiral(38, 48, 9) + spiral(62, 48, 9) + mouth(63, 6, true) : eye(39, 47, 8.500, {dx: .25}) + eye(61, 47, 8.500, {dx: .25}) + (mood ? mouth(58, 11, true) : inked("M40 60q10 9 20 0"))}</g>`;
const LEG = (x, name) => `<g class="leg ${name}" style="transform-origin:${x}px 74px">${inked(`M${x} 72v17`, 4.600)}<path d="M${x - 6} 87h9q12 2 11 11H${x - 7}q-2-7 1-11z" fill="var(--p,#ff5c9a)" ${LINE}/><path d="M${x - 6} 96.500h19" stroke="#fff" stroke-width="2.600"/></g>`;
const ARM = `<g class="arm">${inked("M80 48q13-3 12-17", 4.200)}${disc(92, 27, 5.500, "#fff")}</g><g class="arm other">${inked("M21 50q-12 3-12 16", 4.200)}${disc(9, 70, 5.500, "#fff")}</g>`;
const petOf = p => cleanPet(p.pet);
/* Eine Spielfigur in den Farben von Platz id */
function racer(id, kind = pet, mood = "") {
  const box = make("span", `racer p${id}`), p = PETS[kind]; box.innerHTML = `<svg viewBox="0 0 100 102" aria-hidden="true">${ARM}${LEG(40, "one")}${LEG(60, "two")}<g class="body">${p.art}${looks(p.at, mood)}</g></svg>`; return box;
}

/* Die Blitzbirne */
const BOLT = "M57 0L33 27h13l-7 22 27-29H52z";
function bulbArt(mood = "wow") {
  return sym(`<g class="glow">${turnsOf(9, a => `<path d="M50 5v7" stroke="#fff" stroke-width="5" stroke-linecap="round" transform="rotate(${a} 50 56)" opacity="0"/>`)}</g>` + leaf(56, 8, 62, 25) + blob("M50 17c10 0 15 7 16 16 1 9 6 13 12 20 6 6 9 12 9 19 0 15-16 24-37 24S13 87 13 72c0-7 3-13 9-19 6-7 11-11 12-20 1-9 6-16 16-16z", "#ffd21f") + flat("M50 23c6 0 9 5 10 12 1 11 7 15 13 22 5 5 7 10 7 15 0 11-13 18-30 18 26-6 24-26 14-36S46 36 44 25q3-2 6-2z", "#ffb800", ' opacity=".55"') + blob("M39 3h22q3 0 3 4v11q0 4-3 4H39q-3 0-3-4V7q0-4 3-4z", "#c3cade") + inked("M36 10h28M36 16h28", 2.600) + gleam("M23 66q2-9 10-15", 5, .85) + both(dot(23, 78, 6, "#ff8a5c", 4.500, ' opacity=".7"')) + (mood === "dizzy" ? spiral(37, 63, 9) + spiral(63, 63, 9) + mouth(77, 7, true) : eye(37, 63, 9, {dy: -.2}) + (mood === "wink" ? inked("M55 64q8-8 16 0") : eye(63, 63, 9, {dy: -.2})) + (mood ? mouth(74, 11, true) : inked("M39 76q11 9 22 0"))), 100);
}
const PET = `${GAME.id}-figur`; let pet = GAME.pet; try { pet = cleanPet(localStorage.getItem(PET)); } catch (e) {}
