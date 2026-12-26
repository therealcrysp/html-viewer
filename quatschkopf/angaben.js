"use strict";
/* Was die gemeinsamen Dateien über dieses Spiel wissen müssen. version ist dieselbe Zahl wie bei STANDARD im App-Launcher. Den Rest von GAME ergänzt gruppe.js.
   pet: leer heißt, noch nichts gewählt, siehe petOf in koepfe.js. seats: so viele Plätze hat ein Raum. countdown: Es geht sofort los. late: Wer später kommt, darf in das laufende Spiel hinein. */
const GAME = {id: "quatschkopf", version: 2, pet: "", seats: 8, countdown: 0, late: true, extra: () => ({}), mine: () => ({}), shows: name => { document.body.dataset.view = name; }};
