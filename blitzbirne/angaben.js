"use strict";
/* Was die gemeinsamen Dateien über dieses Spiel wissen müssen. version ist dieselbe Zahl wie bei STANDARD im App-Launcher. Den Rest von GAME ergänzt rennen.js. */
const GAME = {
  id: "blitzbirne", version: 10, pet: "banane", settings: "blitzbirne-einstellungen-rennen",
  /* time: Sekunden bis ins Ziel. throws zählt die Streiche, aim ist die Nummer der Person, die der letzte trifft, prank seine Art. */
  extra(m = {}, p = {}) { const last = whole(m.throws) >= whole(p.throws) ? m : p; return {time: Math.max(whole(p.time), whole(m.time)), throws: whole(last.throws), aim: whole(last.aim), prank: whole(last.prank)}; },
  mine: () => ({score: run?.score || 0, count: run?.count || 0, time: run?.time || 0}),
  shows: name => { document.body.dataset.view = name; }
};
