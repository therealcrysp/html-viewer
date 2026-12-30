"use strict";
/* Die Figuren: Würfel mit Gesicht, Armen und Beiwerk, im Code gezeichnet. Der Körper trägt die Platzfarbe --p. */
const PETS = {
  brille: '<g fill="none" stroke="#3a2313" stroke-width="3"><circle cx="38" cy="52" r="10"/><circle cx="62" cy="52" r="10"/><path d="M48 52h4M28 50l-9-4M72 50l9-4"/></g>',
  krone: '<path d="M28 26l-3-21 13 11 12-14 12 14 13-11-3 21z" fill="#ffd23f" stroke="#3a2313" stroke-width="3" stroke-linejoin="round"/>',
  katze: '<g stroke="#3a2313" stroke-width="3" stroke-linejoin="round" fill="var(--p)"><path d="M24 28l2-23 18 18zM76 28l-2-23-18 18z"/></g><path d="M20 62l13 2M20 70l13-2M80 62l-13 2M80 70l-13-2" stroke="#3a2313" stroke-width="2.500"/>',
  pirat: '<path d="M20 30Q50-8 80 30z" fill="#2b2b35" stroke="#3a2313" stroke-width="3"/><circle cx="50" cy="17" r="5" fill="#fff"/><path d="M22 38l56 20" stroke="#2b2b35" stroke-width="3"/><circle cx="62" cy="52" r="9" fill="#2b2b35"/>',
  koch: '<path d="M32 27V18C18 18 22-1 37 5c4-9 22-9 26 0 15-6 19 13 5 13v9z" fill="#fff" stroke="#3a2313" stroke-width="3" stroke-linejoin="round"/>',
  hase: '<g stroke="#3a2313" stroke-width="3" fill="var(--p)"><ellipse cx="37" cy="14" rx="8" ry="18" transform="rotate(-10 37 14)"/><ellipse cx="63" cy="14" rx="8" ry="18" transform="rotate(10 63 14)"/></g><path d="M45 74h10v8H45z" fill="#fff" stroke="#3a2313" stroke-width="2"/>'
};
/* Welche Figur jeder Bot trägt */
const BOT_FACE = {oma: "brille", paul: "katze", kapitaen: "pirat", zoe: "krone", opa: "koch"};
const petOf = p => cleanPet(p.pet);
function face(id, kind = pet) {
  const box = make("span", `face p${id % 10}`);
  box.innerHTML = `<svg viewBox="0 0 100 102" aria-hidden="true"><path d="M20 62Q4 66 7 80M80 62q16-6 13-22" fill="none" stroke="#3a2313" stroke-width="5" stroke-linecap="round"/>
    <path d="M36 86v11h-8M64 86v11h8" fill="none" stroke="#3a2313" stroke-width="5" stroke-linecap="round"/>
    <rect x="17" y="25" width="66" height="64" rx="16" fill="var(--p)" stroke="#3a2313" stroke-width="4"/>
    <circle cx="38" cy="52" r="5" fill="#3a2313"/><circle cx="62" cy="52" r="5" fill="#3a2313"/><path d="M36 68q14 13 28 0" fill="none" stroke="#3a2313" stroke-width="4" stroke-linecap="round"/>
    <circle cx="28" cy="38" r="3.500" fill="#fff"/><circle cx="72" cy="80" r="3.500" fill="#fff"/><circle cx="28" cy="80" r="3.500" fill="#fff"/>${PETS[kind] || PETS.brille}</svg>`;
  return box;
}
const faceOf = p => { const box = face(p.id, p.bot ? BOT_FACE[p.bot] : petOf(p)); box.className = `face p${p.id}`; return box; };
/* Professor Pasch, der Berater: die Brille in Violett mit Doktorhut. Nicht in PETS, sonst wäre er wählbar. */
const profFace = () => {
  const box = face(6, "brille");
  box.querySelector("svg").insertAdjacentHTML("beforeend", '<g stroke="#3a2313" stroke-width="3" stroke-linejoin="round" fill="#2b2b35">'
    + '<path d="M33 24v9q17 8 34 0v-9"/><path d="M50 7l36 12-36 12-36-12z"/><path d="M84 20v18" fill="none" stroke="#ffd23f"/></g>');
  return box;
};
const nameOf = p => p.bot ? T.bots[p.bot] : p.name || T.player(p.id + 1);
const isMe = p => p.id === myId();
const PET = `${GAME.id}-figur`; let pet = GAME.pet; try { pet = cleanPet(localStorage.getItem(PET)); } catch (e) {}
