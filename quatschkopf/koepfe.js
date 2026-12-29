"use strict";
/* ---------- Köpfe ----------
   Profilbilder im Chat: zwölf Dinge mit Gesicht für die Mitspieler, acht Leute für die automatischen Kontakte, dazu ein Unbekannter. Die Bilder liegen als PNG in tiles/ (koepfe.png), hier stehen die Hintergrundfarben und welches Bild zu wem gehört.
   Jedes Bild ist 100 × 100 groß und wird rund ausgeschnitten. */
const PETS = {toast: "#5cc9bd", kaktus: "#ffc75f", ente: "#5fb3f0", donut: "#a98bf0", klorolle: "#ff8fa0", spiegelei: "#5b78e6", socke: "#ffa838", kaese: "#ff7f5c", gurke: "#ffd84f", pilz: "#76d68b", teekanne: "#f58ec6", geist: "#5d49a8"};
/* Die automatischen Kontakte. Namen, Status und Sprüche stehen im Sprachpaket. */
const BOTS = {oma: "#ffb7c5", chef: "#8fb1dc", kevin: "#ffcf3a", olga: "#7fd8c2", herbert: "#a8d86a", schmitz: "#c9a7ee", unbekannt: "#98a2b0", horst: "#7fd6ea"};
/* Solange niemand weiß, von wem eine Nachricht ist */
const STRANGER = "#b3a4b4";
const portrait = ([paint, art]) => `<svg viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" fill="${paint}"/>${art}</svg>`;
/* Wer nichts gewählt hat, bekommt ein Ding, das noch niemand hat. Die Reihenfolge der Plätze entscheidet, so sieht es auf jedem Handy gleich aus. */
const petOf = p => { const own = cleanPet(p.pet); if (own) return own; const all = seen?.cast || room?.players || [], free = Object.keys(PETS).filter(k => !all.some(q => q.pet === k)); return free[all.filter(q => !q.bot && !cleanPet(q.pet) && q.id < p.id).length % free.length]; };
/* Das Profilbild von Platz id. kind ist ein Ding aus PETS oder ein Kontakt aus BOTS. */
function face(id, kind = pet) { const e = make("span", `face p${id % 8}`), known = Object.hasOwn(BOTS, kind) ? BOTS : Object.hasOwn(PETS, kind) ? PETS : null; e.innerHTML = portrait(known ? [known[kind], inset(kind, 0, 0, 100)] : [STRANGER, inset("fremd", 0, 0, 100)]); return e; }

/* Der Quatschkopf. mood: "" streckt die Zunge heraus, "wow" lacht mit offenem Mund, "wink" zwinkert */
const MASCOT = {"": "quatsch", wow: "quatschWow", wink: "quatschWink"};
function mascot(mood = "") { return sym(inset(MASCOT[mood], 0, 0, 100), 100); }
const PET = `${GAME.id}-bild`; let pet = GAME.pet; try { pet = cleanPet(localStorage.getItem(PET)); } catch (e) {}
