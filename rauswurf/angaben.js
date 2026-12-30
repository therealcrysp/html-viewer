"use strict";
/* Angaben, die gemeinsam/ über das Spiel braucht. */
const GAME = {id: "rauswurf", version: 2, seats: 4, pet: "papagei", countdown: 0, extra: () => ({}), mine: () => ({}), shows: name => { document.body.dataset.view = name; }};
