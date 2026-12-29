"use strict";
/* ---------- Figuren ----------
   Obst und Gemüse mit Gummibeinen. Die Turnschuhe haben die Farbe des Spielers (--p). Dazu die Blitzbirne selbst, halb Birne, halb Glühbirne. Ihre Teile liegen in tiles/figuren.png und tiles/bein.png, in tiles/bein-farbe.png steht, wo die Farbe zu sehen ist. */
layTiles(); document.body.insertAdjacentHTML("afterbegin", `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><mask id="dye">${tile("leg-farbe", 38, 69, 32)}</mask></svg>`);
/* Wo das Gesicht sitzt und wie groß es ist. Die Beine beginnen bei y = 72. */
const PETS = {banane: [65, 36, .9], tomate: [50, 47, 1.1], karotte: [50, 38, 1], avocado: [50, 31, .85], aubergine: [50, 48, 1.1], ananas: [50, 49, 1]};
const MOODS = {"": "Happy", wow: "Wow", wink: "Wink", dizzy: "Dizzy"}; // lächelt, jubelt, zwinkert (nur die Blitzbirne), sieht Sterne
const leg = (x, name) => `<g class="leg ${name}" style="transform-origin:${x}px 74px"><g transform="translate(${x - 50} 0)"><path d="M38 69h32v32H38z" fill="var(--p,#ff5c9a)" mask="url(#dye)"/>${tile("leg", 38, 69, 32)}</g></g>`;
const petOf = p => cleanPet(p.pet);
/* Eine Spielfigur in den Farben von Platz id */
function racer(id, kind = pet, mood = "") {
  const box = make("span", `racer p${id}`), [x, y, s] = PETS[kind]; box.innerHTML = `<svg viewBox="0 0 100 102" aria-hidden="true"><g class="arm">${tile("arms")}</g>${leg(40, "one")}${leg(60, "two")}<g class="body">${tile(kind, -8, -8, 116)}${tile(`face${MOODS[mood]}`, x - 50 * s, y - 50 * s, 100 * s)}</g></svg>`; return box;
}

/* Die Blitzbirne */
const BOLT = "M57 0L33 27h13l-7 22 27-29H52z";
const bulbArt = (mood = "wow") => sym(tile("birne", 0, -3) + tile(`birne${MOODS[mood]}`), 100);
const PET = `${GAME.id}-figur`; let pet = GAME.pet; try { pet = cleanPet(localStorage.getItem(PET)); } catch (e) {}
