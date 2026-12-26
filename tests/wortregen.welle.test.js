/* Wie die Schwierigkeit in Wortgarten von Stufe zu Stufe steigt. Eigene Datei, damit sie neben wortregen.schwer.test.js laufen kann */
const test = require("node:test"), assert = require("node:assert/strict"), {trend, rise, rate} = require("./laden.js").beginner();

test("Die Grundschwierigkeit ist eine Welle, die immer weiter steigt", () => {
  for (let s = 1; s < 1000; s++) { assert.ok(trend(s + 1) > trend(s)); assert.ok(rise(s + 5) > rise(s), `Stufe ${s + 5} liegt höher als Stufe ${s}`); assert.ok(rise(s) >= 0); }
  for (let s = 15; s < 500; s += 5) { assert.ok(rise(s) > rise(s - 1) && rise(s - 1) > rise(s - 2), "Zum schweren Level steigt sie an"); assert.ok(rise(s) > rise(s + 1) && rise(s + 1) > rise(s + 2), "Danach fällt sie ab"); }
  /* Normale Level am Anfang, um Stufe 100 und um Stufe 300 */
  const [start, middle, high] = [[1, 2, 3, 4], [101, 102, 103, 104, 106, 107, 108], [301, 302, 303, 304, 306, 307, 308]].map(list => rate([21, 22, 23, 24], list)), all = [start, middle, high].map(n => n.toFixed(2)).join(" "); assert.ok(start > .85 && start > middle + .1 && middle > high + .02 && high > .2, all);
});
