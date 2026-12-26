/* Wie schwer die Level von Sternreise sind. Eigene Datei, weil dafür viele Level gebaut und zur Probe gespielt werden */
const test = require("node:test"), assert = require("node:assert/strict"), {rulesOf} = require("./laden.js"), {makeStage, rehearse, softer, trend, rise, hardOf, isPuzzle} = rulesOf("sternreise", "makeStage, rehearse, softer, trend, rise, hardOf, isPuzzle");
/* Anteil der Probespiele, die mit dem Treibstoff des Levels gelingen */
const made = {}, rate = (bases, stages, tries = 0, games = 8) => { let won = 0, all = 0; for (const base of bases) for (const stage of stages) { if (isPuzzle(base, stage)) continue; const p = softer(made[`${base} ${stage}`] ??= makeStage(base, stage), tries); for (let i = 0; i < games; i++, all++) { const n = rehearse(p, 500 + i, 45); won += !!n && n.fuel <= p.fuel; } } return won / all; };

test("Jedes fünfte Level ist schwer, jedes zehnte sehr schwer", () => {
  for (let stage = 1; stage <= 400; stage++) { assert.equal(hardOf(stage), stage % 10 === 0 ? 2 : stage % 5 === 0 ? 1 : 0); if (hardOf(stage)) assert.ok(!isPuzzle(3, stage)); }
  const some = [21, 22, 23, 24], usual = rate(some, [9, 18, 27, 36], 0, 6), hard = rate(some, [15, 25, 35, 45], 0, 6), top = rate(some, [10, 20, 30, 40], 0, 6), helped = rate(some, [10, 20, 30, 40], 4, 6), all = [usual, hard, top, helped].map(n => n.toFixed(2)).join(" "); assert.equal(made["21 10"].hard, 2);
  assert.ok(usual > hard + .1 && hard > top + .03, all); assert.ok(helped > top + .08 && helped < usual, `Hilfe macht sehr schwere Level etwas leichter, aber nicht leicht: ${all}`);
});

test("Die Grundschwierigkeit ist eine Welle, die immer weiter steigt", () => {
  for (let s = 1; s < 1000; s++) { assert.ok(trend(s + 1) > trend(s)); assert.ok(rise(s + 5) > rise(s), `Stufe ${s + 5} liegt höher als Stufe ${s}`); assert.ok(rise(s) >= 0); }
  for (let s = 15; s < 500; s += 5) { assert.ok(rise(s) > rise(s - 1) && rise(s - 1) > rise(s - 2), "Zum schweren Level steigt sie an"); assert.ok(rise(s) > rise(s + 1) && rise(s + 1) > rise(s + 2), "Danach fällt sie ab"); }
  /* Normale Level am Anfang, um Stufe 100 und um Stufe 300 */
  const [start, middle, high] = [[1, 2, 3, 4], [101, 102, 103, 104, 106, 107, 108, 109], [301, 302, 303, 304, 306, 307, 308, 309]].map(list => rate([31, 32, 33], list, 0, 6)), all = [start, middle, high].map(n => n.toFixed(2)).join(" "); assert.ok(start > .85 && start > middle + .08 && middle > high + .03 && high > .25, all);
});
