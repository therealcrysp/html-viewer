"use strict";
/* Die Figuren im Wettrennen: nur das Aussehen, die Regeln sind für alle gleich. Alle fliegen nach rechts. Ihre Teile liegen in tiles/figuren.png, in tiles/figuren-farbe.png steht, wo die Farbe des Spielers (--p) zu sehen ist.
   Jede Figur besteht aus Teilen, das hinterste zuerst: Name der Zelle, Klasse für die Bewegung und der Punkt, um den sich das Teil dreht, im Feld 120 × 90. Eine Liste in "body" bewegt sich gemeinsam. */
laySheet("figuren", ".part::after"); laySheet("figuren-farbe", ".part::before", "-webkit-mask", TILES.figuren);
const PETS = {
  ufo: [["ufo", "body"]],
  krake: [["krakeArm1", "arm", 50, 52], ["krakeArm2", "arm b", 52, 60], ["krakeArm3", "arm", 62, 66], ["krakeArm4", "arm b", 78, 68], ["krake", "body"]],
  robo: [["roboFlame", "flame", 26, 55], ["robo", "body"], ["roboArm", "arm", 46, 62]],
  shuttle: [["shuttleFlame", "flame", 24, 50], ["shuttle", "body"]],
  astro: [["astroFlame", "flame", 27, 58], [[["astroArm1", "arm b", 48, 62], ["astro", ""]], "body"], ["astroArm2", "arm", 66, 62]],
  wal: [[[["walTail", "arm", 30, 48], ["wal", ""]], "body"], ["walSpout", ""], ["walFin", "arm b", 66, 68]]
};
const PET = "steinrennen-figur", petOf = p => p?.id === me ? pet : cleanPet(p?.pet);
let pet = "ufo"; try { pet = cleanPet(localStorage.getItem(PET)); } catch (e) {}
const partOf = ([key, move, x = 60, y = 45]) => Array.isArray(key) ? `<span class="${move}">${key.map(partOf).join("")}</span>` : `<span class="part ${move}" style="${SPOTS[key].at};transform-origin:${x / 1.2}% ${y / .9}%"></span>`;
function racer(id, kind = pet) { const e = make("span", `racer p${id}`); e.setAttribute("aria-hidden", "true"); e.innerHTML = PETS[kind].map(partOf).join(""); return e; }
