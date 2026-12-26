"use strict";
/* ---------- Weg ----------
   Gespeichert werden nur die Stufe, die eigene Startzahl, die Fehlversuche und das laufende Level. Geschaffte Level sind danach weg, die nächsten entstehen aus Startzahl und Stufe. */
const WAY = "wortregen-weg", way = {stage: 1, base: 0, tries: 0, game: null}, plans = new Map(), VIEWED = 3, natural = n => Number.isInteger(n) && n > 0 ? n : 0;
{
  let w = {}; try { w = parse(localStorage.getItem(WAY)); } catch (e) {}
  way.stage = natural(w.stage) || 1; way.base = Number.isInteger(w.base) ? w.base : dice32(); way.tries = natural(w.tries);
  try { const g = w.game, rules = g && createRules(Math.sqrt(g.cells.length), g.level); if (g?.goals && g.stage === way.stage && rules.valid(g) && !(rules.over(g) && !rules.due(g))) way.game = g; } catch (e) {}
}
const storeWay = () => { try { localStorage.setItem(WAY, JSON.stringify(way)); } catch (e) {} };
function planOf(stage) { if (!plans.has(stage)) plans.set(stage, makeStage(lex, way.base, stage)); return plans.get(stage); }
const planNow = () => softer(planOf(way.stage), way.tries); // Das aktuelle Level, nach verlorenen Versuchen leichter. Angezeigt wird das nirgends
let counted = null; // Dieses Level ist schon gewertet
function saveLevel() {
  if (!Rules.over(state) || Rules.due(state)) way.game = state; // Übrige Extras und Tropfen zünden noch, erst danach steht das Ergebnis fest
  else if (counted !== state) { counted = state; way.game = null; if (Rules.won(state)) { way.stage = state.stage + 1; way.tries = 0; } else way.tries++; }
  storeWay();
}
function freshLevel() { const plan = planNow(); useSize(plan.size, plan.level); state = Rules.create(lex, dice32(), {solo: true, plan}); }
function openLevel() {
  if (solo || net || !lex) return; solo = trail = true; settings = soloSettings; if (way.game) { state = way.game; useSize(Math.sqrt(state.cells.length), state.level); Rules.shine(lex, state); } else freshLevel(); enterSolo();
}
/* Was in einem Level zum ersten Mal vorkommt, wird davor vorgeführt, in den ersten drei Leveln auch die Grundlagen. Gemerkt wird nur, was man schon kennt. */
const KNOWN = "wortregen-bekannt", known = new Set(way.stage > 9 ? ["block", "seed", "weed"] : []); try { for (const k of parse(localStorage.getItem(KNOWN)).list || []) known.add(k); } catch (e) {}
function meet() {
  if (!lex) return; const plan = planNow(), news = way.game ? [] : [Object.keys(T.basics)[way.stage - 1], plan.still && "riddle", ...partsIn(plan)].filter(k => k && !known.has(k)); learn(news, openLevel);
}
function learn(news, then) {
  if (!news.length) return then();
  explain(news, () => { news.forEach(k => known.add(k)); try { localStorage.setItem(KNOWN, JSON.stringify({list: [...known]})); } catch (e) {} then(); });
}
/* Baut fehlende Level in kleinen Schritten, solange kein Spiel läuft. So ruckelt nichts, und die nächsten Gärten sind meist schon fertig. */
let sowing = false;
async function sow() {
  if (sowing || !lex) return; sowing = true; const free = () => $("game").hidden && !net; for (const old of plans.keys()) if (old < way.stage - 1) plans.delete(old);
  for (let k = 0; k <= VIEWED && free(); k++) {
    const stage = way.stage + k; if (plans.has(stage)) continue; const steps = stageSteps(lex, way.base, stage); let r = {};
    while (!r.done && free() && stage <= way.stage + VIEWED) { await new Promise(done => setTimeout(done, 12)); if (free()) r = steps.next(); }
    if (!r.done) break; plans.set(stage, r.value); if (stage === way.stage && !$("path").hidden) { drawPlan(); fitMap(); } k = -1;
  }
  sowing = false;
}
/* Kleines Bild vom Feld eines Levels */
const markOf = l => l === EMPTY ? "no" : ICE.includes(l) ? "mi" : ROOTS.includes(l) ? "mr" : GNOMES.includes(l) ? "mg" : BUDS.includes(l) ? "mb" : {[SEED]: "ms", [WEED]: "mw", [VINE]: "mv", [WORM]: "mo", [FROST]: "mf"}[l] || "on";
const mini = ({size, cells, dry = [], frost = []}) => `<svg class="mini" viewBox="0 0 ${size} ${size}" aria-hidden="true">${cells.map((l, c) => l === HOLE ? "" : `<rect class="${frost.includes(c) ? "mf" : markOf(l)}${dry.includes(c) ? " md" : ""}" x="${c % size + .06}" y="${(c / size | 0) + .06}" width=".88" height=".88" rx=".25"/>`).join("")}</svg>`;
const LOCK = '<svg class="badge" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3"/></svg>', TICK = '<svg class="badge" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l5 5L19.500 7"/></svg>';
