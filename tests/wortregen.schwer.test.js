/* Wie schwer die Level von Wortgarten sind. Eigene Datei, weil dafür viele Level gebaut und zur Probe gespielt werden, siehe auch wortregen.welle.test.js */
const test = require("node:test"), assert = require("node:assert/strict"), {hardOf, isPuzzle, made, rate} = require("./laden.js").beginner(), BASES = [21, 22, 23, 24];

test("Jedes fünfte Level ist schwer, jedes zehnte sehr schwer", () => {
  for (let stage = 1; stage <= 400; stage++) { assert.equal(hardOf(stage), stage % 10 === 0 ? 2 : stage % 5 === 0 ? 1 : 0); if (hardOf(stage)) assert.ok(!isPuzzle(3, stage)); }
  const usual = rate(BASES, [9, 18, 27, 36]), hard = rate(BASES, [15, 25, 35, 45]), top = rate(BASES, [10, 20, 30, 40]), helped = rate(BASES, [10, 20, 30, 40], 6), all = [usual, hard, top, helped].map(n => n.toFixed(2)).join(" "); assert.equal(made["21 10"].hard, 2);
  assert.ok(usual > hard + .04 && hard > top + .1 && top > .2, all); assert.ok(helped > top + .05 && helped < usual, `Hilfe macht sehr schwere Level etwas leichter, aber nicht leicht: ${all}`);
});
