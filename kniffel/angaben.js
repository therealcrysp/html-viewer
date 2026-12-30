"use strict";
/* Angaben, die gemeinsam/ über das Spiel braucht. */
const GAME = {id: "kniffel", version: 1, pet: "brille", countdown: 0, extra: () => ({}), mine: () => ({}), shows: name => { document.body.dataset.view = name; }};
