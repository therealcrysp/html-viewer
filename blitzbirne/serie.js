"use strict";
/* ---------- Die Serie ----------
   Eine Startzahl legt den ganzen Durchgang fest: welche Minispiele kommen, in welcher Reihenfolge und mit welchen Aufgaben. So haben alle dieselbe Runde, obwohl jeder auf seinem eigenen Handy spielt. */
const GAMES = {}; // Name → {kind, plan(dice), play(stage, plan)}, gefüllt in spiele/. kind: Art der Aufgabe, plan würfelt sie aus, play spielt sie auf der Bühne

/* Zufall aus einer Startzahl. dice() liefert eine Zahl von 0 bis 1, dice(n) eine ganze Zahl unter n */
function diceOf(seed) {
  let a = seed | 0; return n => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; const r = ((t ^ t >>> 14) >>> 0) / 4294967296; return n ? Math.floor(r * n) : r; };
}
const oneOf = (dice, list) => list[dice(list.length)], range = (n, from = 0) => Array.from({length: n}, (_, i) => i + from);
function mixed(dice, list) { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = dice(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const some = (dice, list, n) => mixed(dice, list).slice(0, n);
/* Vier Zahlen zur Wahl, der Größe nach. Die richtige steht mal vorn, mal hinten, nie immer in der Mitte. */
function guesses(dice, right, {step = 1, least = 0, count = 4} = {}) {
  const below = dice(Math.min(count, Math.floor((right - least) / step) + 1)); return range(count).map(i => right + (i - below) * step);
}

/* Kein Minispiel kommt doppelt vor, und nie folgen zwei derselben Art aufeinander, solange es anders geht. */
function seriesOf(seed, n) {
  const left = mixed(diceOf(seed), Object.keys(GAMES)), list = [];
  while (left.length && list.length < n) { const last = GAMES[list.at(-1)]?.kind, i = left.findIndex(key => GAMES[key].kind !== last); list.push(...left.splice(Math.max(0, i), 1)); }
  return list;
}
/* Die Aufgabe an einer Stelle der Serie. Nach jedem Fehler kommt eine neue, für alle dieselbe. */
const planOf = (key, seed, place, tries) => GAMES[key].plan(diceOf(Math.imul(seed ^ 0x9e3779b9, 31) + place * 7919 + tries * 104729));
