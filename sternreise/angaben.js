"use strict";
/* Was die gemeinsamen Dateien über dieses Spiel wissen müssen. version ist dieselbe Zahl wie bei STANDARD im App-Launcher. */
const GAME = {
  id: "steinrennen", version: 17, pet: "ufo",
  extra: (m = {}, p = {}) => ({top: Math.max(whole(p.top), whole(m.top))}), // Der beste Zug jedes Mitspielers
  mine: () => ({score: state.score, count: state.count, top: state.top}),
  shows: name => { document.body.classList.toggle("level", solo && trail); document.body.dataset.view = name; if (name !== "path") drawSky(); }
};
