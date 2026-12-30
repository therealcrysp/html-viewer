"use strict";
/* Die Figuren: Papagei, Krabbe und Schildkröte, im Code gezeichnet. Die Farbe eines Spielers ist --p. */
const PETS = {
  papagei: '<path d="M-10 -62q-6 -22 14 -22q-4 12 8 20" fill="var(--p)" stroke="#2b1a08" stroke-width="5"/><ellipse cx="0" cy="-16" rx="37" ry="47" fill="var(--p)" stroke="#2b1a08" stroke-width="6"/><circle cx="-13" cy="-32" r="13" fill="#fff"/><circle cx="15" cy="-32" r="13" fill="#fff"/><g fill="#111"><circle cx="-10" cy="-31" r="7"/><circle cx="12" cy="-31" r="7"/></g><path d="M-16 -14q18 -12 34 0q-4 28 -17 30q-2 -16 -17 -30" fill="#ffb000" stroke="#2b1a08" stroke-width="5"/>',
  krabbe: '<path d="M-30 4l-18 18M30 4l18 18M-22 16l-8 18M22 16l8 18" fill="none" stroke="#2b1a08" stroke-width="6"/><g fill="var(--p)" stroke="#2b1a08" stroke-width="6"><path d="M-40 -20q-22 -24 -2 -40l4 18l14 -8q6 24 -16 30ZM40 -20q22 -24 2 -40l-4 18l-14 -8q-6 24 16 30Z"/><ellipse cx="0" cy="-2" rx="42" ry="30"/></g><g fill="#fff" stroke="#2b1a08" stroke-width="4"><circle cx="-13" cy="-32" r="11"/><circle cx="13" cy="-32" r="11"/></g><g fill="#111"><circle cx="-11" cy="-31" r="6"/><circle cx="11" cy="-31" r="6"/></g><path d="M-12 2q12 10 24 0" fill="none" stroke="#111" stroke-width="5"/>',
  schildkroete: '<g fill="#b9d77a" stroke="#2b1a08" stroke-width="5"><ellipse cx="-36" cy="20" rx="13" ry="10"/><ellipse cx="36" cy="20" rx="13" ry="10"/></g><path d="M-49 14Q-50 -68 0 -68Q50 -68 49 14Z" fill="var(--p)" stroke="#2b1a08" stroke-width="6" stroke-linejoin="round"/><path d="M-22 -37l11 -18h22l11 18l-11 18h-22Z" fill="#fff" opacity=".3"/><circle cx="0" cy="12" r="20" fill="#b9d77a" stroke="#2b1a08" stroke-width="5"/><g fill="#fff" stroke="#2b1a08" stroke-width="3"><circle cx="-9" cy="6" r="8"/><circle cx="9" cy="6" r="8"/></g><g fill="#111"><circle cx="-8" cy="7" r="4.500"/><circle cx="8" cy="7" r="4.500"/></g><path d="M-8 20q8 8 16 0" fill="none" stroke="#111" stroke-width="4" stroke-linecap="round"/>'
};
/* Die gewünschte Farbe reist am Ende der Figur mit („krabbe2“), so bleibt die gemeinsame Lobby unverändert */
for (const kind of Object.keys(PETS)) for (const tint of [0, 1, 2, 3]) Object.defineProperty(PETS, `${kind}${tint}`, {value: PETS[kind]});
const animalOf = kind => kind.replace(/[0-3]$/, "");
/* Figur eines Bots aus alten Ständen ohne eigene Figur */
const BOT_FACE = {rita: "papagei", siggi: "krabbe", hanne: "schildkroete", kalle: "papagei"};
const petOf = p => cleanPet(p.pet);
function face(tint, kind = pet) {
  const box = make("span", `face p${tint % 4}`);
  box.innerHTML = `<svg viewBox="-50 -86 100 122" aria-hidden="true"><ellipse cx="0" cy="28" rx="40" ry="13" fill="#000" opacity=".3"/>${PETS[kind] || PETS.papagei}</svg>`;
  return box;
}
const faceOf = p => face(p.tint, p.bot && !PETS[p.pet] ? BOT_FACE[p.bot] : petOf(p));
const nameOf = p => p.bot ? T.bots[p.bot] : p.name || T.player(p.id + 1);
const isMe = p => p.id === myId();
const PET = `${GAME.id}-figur`; let pet = GAME.pet; try { pet = cleanPet(localStorage.getItem(PET)); } catch (e) {}
/* Die Wunschfarbe, 0 bis 3, ist die Ecke auf dem Brett */
const HUE = `${GAME.id}-farbe`; let hue = 0; try { const h = +localStorage.getItem(HUE); if ([0, 1, 2, 3].includes(h)) hue = h; } catch (e) {}
const dressed = kind => `${animalOf(kind)}${hue}`;
