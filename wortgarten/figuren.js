"use strict";
/* Die Figuren im Wettrennen: nur das Aussehen, die Regeln sind für alle gleich. Das Feld ist 120 × 90, der Boden liegt bei 86, alle laufen nach rechts.
   Ihre Teile liegen in tiles/figuren.png, in tiles/figuren-farbe.png steht, wo die Farbe des Spielers (--p) zu sehen ist. Im Code heißt das Futter immer hay.
   Jede Figur besteht aus Teilen, das hinterste zuerst: Name der Zelle, Klasse für die Bewegung und der Punkt, um den sich das Teil dreht, im Feld 120 × 90. Eine Liste bewegt sich gemeinsam. */
laySheet("figuren", ".part::after"); laySheet("figuren-farbe", ".part::before", "-webkit-mask", TILES.figuren);
const PETS = {
  pferd: {snack: SNACKS.pferd, body: [[[["pferdFarLeg1", "leg b", 43, 58], ["pferdFarLeg2", "leg", 72, 58]], "far"], [[["pferdTail", "tail", 27, 45], ["pferdBody", ""]], "body"], ["pferdLeg1", "leg", 35, 58], ["pferdLeg2", "leg b", 78, 58]]},
  igel: {snack: SNACKS.igel, body: [[[["igelFarLeg1", "leg", 38, 70], ["igelFarLeg2", "leg b", 76, 70]], "far"], [[["igelBody", ""], ["igelFlap", "flap", 54, 58], ["igelFront", ""]], "body"], ["igelLeg1", "leg b", 32, 72], ["igelLeg2", "leg", 68, 72]]},
  hund: {snack: SNACKS.hund, body: [[[["hundFarLeg1", "leg b", 40, 58], ["hundFarLeg2", "leg", 72, 58]], "far"], [[["hundTail", "tail", 28, 42], ["hundBody", ""], ["hundEar", "ear", 90, 10], ["hundFront", ""]], "body"], ["hundLeg1", "leg", 34, 58], ["hundLeg2", "leg b", 79, 60]]},
  maus: {snack: SNACKS.maus, body: [[[["mausFarLeg1", "leg b", 38, 70], ["mausFarLeg2", "leg", 74, 70]], "far"], [[["mausTail", "tail", 18, 64], ["mausBody", ""], ["mausEar", "ear", 72, 44], ["mausFront", ""]], "body"], ["mausLeg1", "leg", 30, 72], ["mausLeg2", "leg b", 68, 72]]},
  hase: {snack: SNACKS.hase, body: [[[["haseFarLeg1", "leg b", 46, 66], ["haseFarLeg2", "leg", 76, 62]], "far"], [[["haseRump", ""], ["haseEarBack", "ear b", 86, 16], ["haseBody", ""], ["haseEar", "ear", 90, 14], ["haseFront", ""]], "body"], ["haseThigh", "leg", 36, 60], ["haseLeg1", "leg b", 82, 60]]},
  katze: {snack: SNACKS.katze, body: [[[["katzeFarLeg1", "leg b", 42, 60], ["katzeFarLeg2", "leg", 74, 60]], "far"], [[["katzeTail", "tail", 28, 48], ["katzeBody", ""]], "body"], ["katzeLeg1", "leg", 34, 60], ["katzeLeg2", "leg b", 80, 60]]}
};
const PET = "wortrennen-figur", petOf = p => p?.id === me ? pet : cleanPet(p?.pet);
let pet = "pferd"; try { pet = cleanPet(localStorage.getItem(PET)); } catch (e) {}
const partOf = ([key, move, x = 60, y = 45]) => Array.isArray(key) ? `<span class="${move}">${key.map(partOf).join("")}</span>` : `<span class="part ${move}" style="${SPOTS[key].at};transform-origin:${x / 1.2}% ${y / .9}%"></span>`;
/* rig: hält die Teile im Verhältnis 4 : 3, wie groß der Platz auch ist */
function horse(id, kind = pet) {
  const e = make("span", `horse p${id}`); e.setAttribute("aria-hidden", "true"); e.innerHTML = `<span class="rig">${PETS[kind].body.map(partOf).join("")}</span>`; return e;
}
