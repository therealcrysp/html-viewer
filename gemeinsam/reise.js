"use strict";
/* ---------- Kapitel ohne Ende ----------
   Zehn Stufen sind ein Kapitel: im Garten eine Gegend, im All ein Sektor. Die ersten zehn Kapitel sind von Hand gestaltet, jedes hat seinen eigenen Bausatz. Danach setzt das Spiel aus denselben Bausätzen immer neue zusammen.
   Hier steht, welcher Bausatz wann an der Reihe ist und wie die neuen Kapitel heißen. Ausgelost wird allein aus der Nummer des Kapitels: So ist es bei allen gleich, und gespeichert werden muss davon nichts. */
const LEG = 10, KITS = 10, legOf = stage => Math.floor((Math.max(1, stage) - 1) / LEG), spotIn = stage => (Math.max(1, stage) - 1) % LEG; // LEG: Stufen je Kapitel, KITS: Zahl der Bausätze, legOf: Nummer des Kapitels ab 0, spotIn: die wievielte Stufe darin, auch ab 0
/* Ein Würfel, der mit denselben Startzahlen immer dasselbe würfelt, jeweils zwischen 0 und 1 */
function lots(...seeds) {
  let a = 0; const next = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  for (const s of seeds) { a = Math.imul(a ^ s, 0x9E3779B1) | 0; a = next() * 4294967296 | 0; } return next;
}
const among = (dice, list) => list[Math.floor(dice() * list.length)], stirred = (dice, list) => { const all = [...list]; for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(dice() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; } return all; };
/* Der Bausatz von Kapitel i. Erst kommen alle der Reihe nach, danach in jeder Runde jeder einmal, neu gemischt. Derselbe kehrt frühestens nach vier Kapiteln wieder. */
const inTurn = Array.from({length: KITS}, (_, i) => i);
function kitOf(i) {
  while (inTurn.length <= i) { const dice = lots(inTurn.length, 17), late = inTurn.slice(-3); let round; do round = stirred(dice, inTurn.slice(0, KITS)); while (round.slice(0, 3).some(k => late.includes(k))); inTurn.push(...round); } return inTurn[i];
}
/* Der Name (name) von Kapitel i ab dem elften, aus einem Anfang (head) und einem Ende (tail). partsOf(kit) liefert beide Listen zu einem Bausatz, taken sind vergebene Namen, fits(anfang, voriger) sagt, ob ein Anfang auf den vorigen folgen darf.
   Derselbe Anfang kommt frühestens nach acht Kapiteln wieder, derselbe Name nie. Sind alle verbraucht, bekommt er eine Zahl. */
const titled = [], numeral = n => ["", "", " II", " III", " IV", " V", " VI", " VII", " VIII", " IX", " X"][n] ?? ` ${n}`;
function titleAt(i, partsOf, taken, fits = () => true) {
  for (let k = KITS + titled.length; k <= i; k++) {
    const dice = lots(k, 29), [heads, tails] = partsOf(kitOf(k)), late = titled.slice(-7); let head, tail, name, n = 0;
    do { head = among(dice, heads); tail = among(dice, tails); name = T.placeName(head, tail); } while (++n < 80 && (taken.has(name) || late.length && !fits(head, late.at(-1).head) || late.some(t => t.head === head || n < 40 && t.tail === tail)));
    const plain = name; for (let m = 2; taken.has(name); m++) name = plain + numeral(m); taken.add(name); titled.push({head, tail, name});
  }
  return titled[i - KITS];
}
