/* Rätsel des Tages ohne Browser prüfen: node --test tests/kalender.test.js */
const test = require("node:test"), assert = require("node:assert/strict"), {read} = require("./laden.js");
const {dayKey, daySeed, dayStage, streakOf} = new Function(`${read("gemeinsam/kalender.js")}; return {dayKey, daySeed, dayStage, streakOf}`)();

test("Aus dem Datum folgen Startzahl und Stufe", () => {
  assert.equal(dayKey(new Date(2027, 0, 5, 23, 59)), "2027-01-05"); assert.equal(daySeed("2026-12-26"), 20261226);
  assert.deepEqual([21, 22, 23, 24, 25, 26, 27].map(d => dayStage(`2026-12-${d}`)), [12, 20, 20, 30, 30, 60, 60]); // Montag bis Sonntag
});

test("Die Serie läuft über Monats- und Jahreswechsel und endet an einer Lücke", () => {
  const done = new Set(["2026-12-30", "2026-12-31", "2027-01-01", "2027-02-28", "2027-03-01"]);
  assert.equal(streakOf(done, "2027-01-01"), 3); assert.equal(streakOf(done, "2027-01-02"), 3, "heute noch offen");
  assert.equal(streakOf(done, "2027-01-03"), 0); assert.equal(streakOf(done, "2027-03-01"), 2); assert.equal(streakOf(new Set(), "2027-03-01"), 0);
});
