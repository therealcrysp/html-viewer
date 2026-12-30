"use strict";
/* Die Figuren: Spielkegel mit Gesicht und Beiwerk, im Code gezeichnet. Der Körper trägt die Farbe --p. */
const PETS = {
  brille: '<g fill="none" stroke="#16343a" stroke-width="3"><circle cx="38" cy="52" r="10"/><circle cx="62" cy="52" r="10"/><path d="M48 52h4M28 50l-9-4M72 50l9-4"/></g>',
  krone: '<path d="M28 26l-3-21 13 11 12-14 12 14 13-11-3 21z" fill="#ffd23f" stroke="#16343a" stroke-width="3" stroke-linejoin="round"/>',
  katze: '<g stroke="#16343a" stroke-width="3" stroke-linejoin="round" fill="var(--p)"><path d="M24 34l2-27 18 16zM76 34l-2-27-18 16z"/></g><path d="M20 62l13 2M20 70l13-2M80 62l-13 2M80 70l-13-2" stroke="#16343a" stroke-width="2.500"/>',
  pirat: '<path d="M20 32Q50-8 80 32z" fill="#2b2b35" stroke="#16343a" stroke-width="3"/><circle cx="50" cy="18" r="5" fill="#fff"/><path d="M22 38l56 20" stroke="#2b2b35" stroke-width="3"/><circle cx="62" cy="52" r="9" fill="#2b2b35"/>',
  koch: '<path d="M32 27V18C18 18 22-1 37 5c4-9 22-9 26 0 15-6 19 13 5 13v9z" fill="#fff" stroke="#16343a" stroke-width="3" stroke-linejoin="round"/>',
  hase: '<g stroke="#16343a" stroke-width="3" fill="var(--p)"><ellipse cx="37" cy="14" rx="8" ry="18" transform="rotate(-10 37 14)"/><ellipse cx="63" cy="14" rx="8" ry="18" transform="rotate(10 63 14)"/></g><path d="M45 74h10v8H45z" fill="#fff" stroke="#16343a" stroke-width="2"/>'
};
/* Welche Figur jeder Bot trägt */
const BOT_FACE = {rita: "brille", siggi: "pirat", hanne: "hase", kalle: "koch"};
const petOf = p => cleanPet(p.pet);
function face(tint, kind = pet) {
  const box = make("span", `face p${tint % 4}`);
  box.innerHTML = `<svg viewBox="0 0 100 122" aria-hidden="true"><path d="M33 70Q30 96 15 109Q12 118 24 118H76Q88 118 85 109Q70 96 67 70z" fill="var(--p)" stroke="#16343a" stroke-width="4" stroke-linejoin="round"/>
    <circle cx="50" cy="50" r="31" fill="var(--p)" stroke="#16343a" stroke-width="4"/>
    <circle cx="38" cy="52" r="5" fill="#16343a"/><circle cx="62" cy="52" r="5" fill="#16343a"/><path d="M36 64q14 13 28 0" fill="none" stroke="#16343a" stroke-width="4" stroke-linecap="round"/>
    <path d="M28 105q22 7 44 0" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".7"/><circle cx="31" cy="38" r="4" fill="#fff" opacity=".8"/>${kind === "keine" ? "" : PETS[kind] || PETS.brille}</svg>`;
  return box;
}
const faceOf = p => face(p.tint, p.bot ? BOT_FACE[p.bot] : petOf(p));
const nameOf = p => p.bot ? T.bots[p.bot] : p.name || T.player(p.id + 1);
const isMe = p => p.id === myId();
const PET = `${GAME.id}-figur`; let pet = GAME.pet; try { pet = cleanPet(localStorage.getItem(PET)); } catch (e) {}
