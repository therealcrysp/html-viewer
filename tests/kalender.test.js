/* Rätsel des Tages ohne Browser prüfen: node --test tests/kalender.test.js */
const test = require("node:test"), assert = require("node:assert/strict"), {read, rulesOf} = require("./laden.js");
const {dayKey, daySeed, dayStage, daysInRow, dayPlan} = new Function(`${read("gemeinsam/kalender.js")}; return {dayKey, daySeed, dayStage, daysInRow, dayPlan}`)();

test("Aus dem Datum folgen Startzahl und Stufe", () => {
  assert.equal(dayKey(new Date(2027, 0, 5, 23, 59)), "2027-01-05"); assert.equal(daySeed("2026-12-26"), 20261226);
  assert.deepEqual([21, 22, 23, 24, 25, 26, 27].map(d => dayStage(`2026-12-${d}`)), [12, 20, 20, 30, 30, 60, 60]); // Montag bis Sonntag
});

test("Die Serie läuft über Monats- und Jahreswechsel und endet an einer Lücke", () => {
  const done = new Set(["2026-12-30", "2026-12-31", "2027-01-01", "2027-02-28", "2027-03-01"]);
  assert.equal(daysInRow(done, "2027-01-01"), 3); assert.equal(daysInRow(done, "2027-01-02"), 3, "heute noch offen");
  assert.equal(daysInRow(done, "2027-01-03"), 0); assert.equal(daysInRow(done, "2027-03-01"), 2); assert.equal(daysInRow(new Set(), "2027-03-01"), 0);
});

test("Sternreise: Zum Datum gehört für alle dasselbe lösbare Rätsel, und ein geschlossenes Fenster bricht den Bau ab", async () => {
  const {puzzleSteps, createRules} = rulesOf("sternreise", "puzzleSteps, createRules");
  for (const d of [21, 22, 23, 24, 25, 26, 27]) {
    const day = `2026-12-${d}`, plan = await dayPlan(day, () => true, puzzleSteps), R = createRules(plan.size, plan.level), s = R.create(0, {plan}); assert.deepEqual(plan, await dayPlan(day, () => true, puzzleSteps)); assert.equal(plan.stage, dayStage(day));
    assert.deepEqual(s, R.create(99, {plan})); for (const [a, b] of plan.way) assert.ok((b === undefined ? R.tap(s, a) : R.play(s, a, b)).ok); assert.ok(R.won(s), day);
  }
  assert.equal(await dayPlan("2026-12-26", () => false, puzzleSteps), null); let n = 0; const plan = {}; assert.equal(await dayPlan("2026-12-26", () => true, function* (base) { n++; assert.equal(base % 1e8, 20261226); yield; return n > 2 ? plan : null; }), plan); // Ohne Rätsel kommt die nächste Zahl dran
});
