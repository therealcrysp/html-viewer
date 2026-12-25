"use strict";
/* ---------- Weg ----------
   Gespeichert werden nur die Stufe, die eigene Startzahl, die Fehlversuche und das laufende Level. Geschaffte Level sind danach weg, die nächsten entstehen aus Startzahl und Stufe. */
const WAY = "steinrennen-weg", way = {stage: 1, base: 0, tries: 0, game: null}, plans = new Map(), VIEWED = 3;
{
  let w = {}; try { w = parse(localStorage.getItem(WAY)); } catch (e) {}
  way.stage = whole(w.stage) || 1; way.base = Number.isInteger(w.base) ? w.base : crypto.getRandomValues(new Int32Array(1))[0]; way.tries = whole(w.tries);
  try { const g = w.game, r = g && createRules(Math.sqrt(g.cells.length), g.level); if (g?.goals && g.stage === way.stage && r.valid(g) && !r.over(g)) way.game = g; } catch (e) {}
}
const storeWay = () => { try { localStorage.setItem(WAY, JSON.stringify(way)); } catch (e) {} };
function planOf(stage) {
  if (!plans.has(stage)) plans.set(stage, makeStage(way.base, stage)); for (const old of plans.keys()) if (old < way.stage - 1) plans.delete(old);
  return plans.get(stage);
}
/* Dasselbe in kleinen Stücken, damit die Seite dazwischen reagiert. going: ob es noch gebraucht wird */
async function buildPlan(stage, going) {
  const steps = stageSteps(way.base, stage); for (let start = performance.now(); ;) { const {done, value} = steps.next(); if (done) { if (!plans.has(stage)) plans.set(stage, value); return true; } if (performance.now() - start < 12) continue; await new Promise(done => setTimeout(done)); if (!going()) return false; start = performance.now(); }
}
const planNow = () => softer(planOf(way.stage), way.tries); // Das aktuelle Level, nach verlorenen Versuchen leichter. Angezeigt wird das nirgends
let counted = null; // Dieses Level ist schon gewertet
function saveLevel() {
  if (!Rules.over(state)) way.game = state;
  else if (counted !== state) { counted = state; way.game = null; if (Rules.won(state)) { way.stage = state.stage + 1; way.tries = 0; } else way.tries++; }
  storeWay();
}
function finishLevel() {
  if (Rules.won(state)) return state.still ? T.riddleDone(state.stage) : T.levelDone(state.stage, state.spare); if (state.still) return T.riddleLost(state.goals[0].need - state.goals[0].have);
  return T.levelLost(state.goals.filter(g => g.have < g.need).map(g => ({...g, need: g.need - g.have})), Rules.blocked(state));
}
function freshLevel() {
  const plan = planNow(); useSize(plan.size, plan.level); let next = null;
  while (!next) next = Rules.create(crypto.getRandomValues(new Int32Array(1))[0], {plan}); state = next;
}
function openLevel() {
  if (solo || net) return; solo = trail = true; settings = soloSettings;
  if (way.game) { state = way.game; useSize(Math.sqrt(state.cells.length), state.level); } else freshLevel();
  clearField(); $("over").hidden = true; view("game", "in"); scrollTo(0, 0); return dealSolo();
}
/* Was in einem Level zum ersten Mal vorkommt, wird davor vorgeführt, in den ersten drei Leveln auch die Grundlagen. Gemerkt wird nur, was man schon kennt. */
const KNOWN = "steinrennen-bekannt", known = new Set(way.stage > 9 ? ["block", "slime", "pod"] : []); try { for (const k of parse(localStorage.getItem(KNOWN)).list || []) known.add(k); } catch (e) {}
function meet() {
  const plan = planNow(), news = way.game ? [] : [Object.keys(T.basics)[way.stage - 1], plan.still && "riddle", ...partsIn(plan)].filter(k => k && !known.has(k)); if (!news.length) return openLevel();
  explain(news, () => { news.forEach(k => known.add(k)); try { localStorage.setItem(KNOWN, JSON.stringify({list: [...known]})); } catch (e) {} openLevel(); });
}
/* Kleines Bild vom Feld eines Levels */
const markOf = l => l === null ? "on" : l === EMPTY ? "no" : BLOCKS.includes(l) ? `m${l}` : {[SLIME]: "ms", [POD]: "mp", [SHIELD]: "me", [MAGMA]: "mm", [FROST]: "mf"}[l] || (CORES.includes(l) ? "mc" : IMPS.includes(l) ? "mi" : isIce(l) ? "mf" : "on");
const mini = ({size, cells, dust = []}) => `<svg class="mini" viewBox="0 0 ${size} ${size}" aria-hidden="true">${cells.map((l, c) => l === HOLE ? "" : `<rect class="${markOf(l)}" x="${c % size + .06}" y="${(c / size | 0) + .06}" width=".88" height=".88" rx=".25"/>`).join("")}${dust.map(c => `<circle class="md" cx="${c % size + .5}" cy="${(c / size | 0) + .5}" r=".24"/>`).join("")}</svg>`;
const LOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3"/></svg>';
