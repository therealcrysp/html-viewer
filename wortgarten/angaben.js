"use strict";
/* Was die gemeinsamen Dateien über dieses Spiel wissen müssen. version ist dieselbe Zahl wie bei STANDARD im App-Launcher. */
const cleanWord = l => l && typeof l.word === "string" ? {word: l.word.slice(0, 64), points: whole(l.points)} : null;
const GAME = {
  id: "wortrennen", version: 24, lang: LANG, pet: "pferd", // lang: Gemeinsam spielen nur Geräte mit denselben Wörtern
  extra: (m = {}) => ({longest: cleanWord(m.longest)}), // Das längste Wort jedes Mitspielers
  mine: () => ({score: Math.floor(state.score), count: state.count, longest: state.longest}),
  shows: name => { document.body.classList.toggle("level", solo && trail); document.body.dataset.view = name; }
};
