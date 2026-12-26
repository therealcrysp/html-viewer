"use strict";
/* ---------- Zeichen und Bilder ----------
   Alles, was im Chat außer Köpfen und Text zu sehen ist: Pin, Lachgesicht, Schloss und die Bilder zu besonderen Fragen. */
const glyph = d => `<svg class="glyph" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`; // Einfaches Zeichen aus Linien in der Schriftfarbe
const PINART = sym('<g transform="rotate(32 20 20)"><path d="M20 23v14.500" stroke="#8d96a8" stroke-width="2.800" stroke-linecap="round"/><path d="M14.500 3.500h11q1.800 0 1.800 1.800t-1.800 1.800h-.9l.9 8.600q4.800 1.700 4.800 5.900 0 2-2 2H11.700q-2 0-2-2 0-4.200 4.800-5.900l.9-8.600h-.9q-1.800 0-1.800-1.800t1.800-1.800z" fill="#f03f3a"/><path d="M24.600 7.100l.9 8.600q4.800 1.700 4.800 5.900 0 2-2 2h-5q1.500-8-1-16.500z" fill="#c92a2e"/><path d="M17.400 9l-.6 6.500" stroke="#ffb3a8" stroke-width="2" stroke-linecap="round"/></g>');
const LAUGHART = sym(oval(20, 20, 16.500, "#ffcf33") + nib("M10 17.500q3.200-4.200 6.400 0M23.600 17.500q3.200-4.200 6.400 0", INK, 2.700) + flat("M10 21.500h20q0 10-10 10t-10-10z", "#6b1f3a") + flat("M13.800 28.800q6.200-4.800 12.400 0-2.400 2.700-6.200 2.700t-6.200-2.700z", TONGUE) + flat("M6.800 19.500q-4.600 5.500-2.400 8.300t5 .2q2.300-2.500-2.600-8.500zM33.200 19.500q4.600 5.500 2.400 8.300t-5 .2q-2.300-2.500 2.600-8.500z", "#5cbcff"));
const CROWNART = sym(flat("M7 31L4.500 14.500q-.3-2.300 1.700-1.100L13 18l5.300-8.600q1.700-2.200 3.400 0L27 18l6.800-4.600q2-1.200 1.700 1.100L33 31q-13 3.500-26 0z", "#ffc31f") + flat("M7 31l-.9-6q14 3.500 27.800 0L33 31q-13 3.500-26 0z", "#f09a12") + oval(20, 21.500, 2.600, "#ff5d5d"));
const LOCKART = glyph("M7 11V8a5 5 0 0 1 10 0v3M5.500 11h13v9h-13zM12 14.500v2"), TICKART = glyph("M5 12.500l5 5L19.500 7"), SENDART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.500 4.300q-.5-1.800 1.200-1l16 8q1.400.7 0 1.400l-16 8q-1.700.8-1.200-1L6 12z" fill="currentColor"/><path d="M6.500 12h7" stroke="var(--face)" stroke-width="2" stroke-linecap="round"/></svg>';
const PLAYART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.200q0-1.700 1.500-.8l10 6.300q1.300.8 0 1.600l-10 6.300Q8 19.500 8 17.800z" transform="translate(-.5 .5)" fill="currentColor"/></svg>';
const PENCIL = "M4.500 19.500l1-4.500L16 4.500l3.500 3.500L9 18.500zM13.500 7l3.500 3.500", SWAP = "M4 9h13M13.500 5l4 4-4 4M20 16H7M10.500 12l-4 4 4 4", VOICE = "M4 9.500h3.500L12 5.500v13L7.500 14.500H4zM15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11", BACKWARD = "M9 7L4.500 11.500 9 16M5 11.500h9a5 5 0 0 1 0 10h-2";
/* Zufall aus einer Startzahl: Dieselbe Frage zeigt auf jedem Handy dasselbe Bild. */
const mill = seed => { let s = seed * 7919 + 31 | 0; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
/* Ein Foto, auf dem niemand etwas erkennt: grobe Kacheln, Himmel, Boden und mittendrin ein Fleck */
function blurry(seed) {
  const r = mill(seed), n = 9, hues = [[205, 95, 20], [38, 150, 285], [262, 32, 350], [188, 45, 130], [14, 215, 60], [320, 200, 30]][seed % 6], x0 = 3 + r() * 3, y0 = 4.300 + r() * 1.500, w = 1.700 + r() * 1.200, h = 1.900 + r() * 1.400, ground = 4 + Math.floor(r() * 2);
  return `<svg viewBox="0 0 72 72" aria-hidden="true" shape-rendering="crispEdges">${[...Array(n * n).keys()].map(i => { const x = i % n, y = Math.floor(i / n), [hue, light] = ((x - x0) / w) ** 2 + ((y - y0) / h) ** 2 < 1 ? [hues[2], 40] : y < ground ? [hues[0], 74] : [hues[1], 55]; return `<rect x="${x * 8}" y="${y * 8}" width="8" height="8" fill="hsl(${Math.round(hue + r() * 24 - 12)} 58% ${Math.round(light + r() * 18 - 9)}%)"/>`; }).join("")}</svg>`;
}
/* Ein Kartenausschnitt mit Straßen, Wasser, Wiese und Markierung */
function townMap(seed) {
  const r = mill(seed), a = Math.round(r() * 26 + 14), b = Math.round(r() * 24 + 34), c = Math.round(r() * 20 + 12), road = d => nib(d, "#d9cfc0", 8) + nib(d, "#fff", 5.600);
  return `<svg viewBox="0 0 72 72" aria-hidden="true"><rect width="72" height="72" fill="#f1ead9"/>${flat(`M${40 + c} 0q-14 ${c} 2 ${20 + c}t${36 - c} 8V0z`, "#a9d8f5")}${flat(`M0 ${b + 8}q18-10 26 4t4 ${64 - b}H0z`, "#bfe3a6")}${road(`M-4 ${a}L76 ${a + 14}`)}${road(`M${c + 8} -4L${b} 76`)}${road(`M-4 ${b + 18}q40-14 80 6`)}${flat("M36 62q-15-19-15-29a15 15 0 0 1 30 0q0 10-15 29z", "#f0433c")}${oval(36, 33, 6, "#fff")}</svg>`;
}
/* Balken einer Sprachnachricht */
function wave(seed, n = 22) { const e = make("span", "wave"), r = mill(seed + 5); e.append(...[...Array(n).keys()].map(i => { const b = make("i"); b.style.setProperty("--y", (.2 + .8 * r() * Math.sin((i + 1) / (n + 1) * Math.PI) ** .6).toFixed(2)); b.style.setProperty("--n", i); return b; })); return e; }
/* Symbole der besonderen Fragen, in der Farbe der Frage */
const BADGES = {
  gone: sym(nib("M20 5.500a14.500 14.500 0 1 0 0 29 14.500 14.500 0 0 0 0-29zM10 10l20 20", "currentColor", 4)), missed: sym(flat("M4 25q0-7 16-7t16 7v4q0 2-2 2l-6-1q-2-.4-2-2.500v-2.500q-6-1.500-12 0V27.500q0 2.100-2 2.500l-6 1q-2 0-2-2z", "currentColor") + nib("M13 6l7 7 8-8M13 6v5.500M13 6h5.500", "currentColor", 3)),
  rename: sym(nib("M8 32l1.500-7.500L26 8l6 6-16.500 16.500zM22 12l6 6", "currentColor", 3.600)), pair: sym('<rect x="4" y="9" width="18" height="24" rx="4" fill="currentColor" opacity=".55" transform="rotate(-8 13 21)"/><rect x="18" y="8" width="18" height="24" rx="4" fill="currentColor" transform="rotate(8 27 20)"/>' + `<path d="M25.500 16l3.500-1.500v11" fill="none" stroke="var(--fill)" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round" transform="rotate(8 27 20)"/>`)
};
