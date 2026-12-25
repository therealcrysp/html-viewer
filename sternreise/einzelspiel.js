"use strict";
/* ---------- Einzelspiel ----------
   Eigener Spielstand und eigene Einstellungen, ganz ohne Verbindung. Die mit game: true gelten erst für ein neues Spiel. */
const KEY = "steinrennen", SOLO_SETTINGS = "steinrennen-einstellungen", soloSettings = {};
const SOLO = {
  level: {...OPTIONS.level, game: true},
  size: {...OPTIONS.size, game: true}, goal: {label: T.soloGoal, values: [400, 800, 1600].map(n => [n, num(n)]), start: 800, game: true}, extras: {...OPTIONS.extras, game: true},
  tips: OPTIONS.tips, wait: OPTIONS.wait
};
const FORMER = {500: 400, 1000: 800, 2000: 1600, 1200: 400, 2400: 800, 4800: 1600}; // Punkteziele früherer Fassungen. Bis Fassung 6 krachte es seltener, danach bis Fassung 10 viel öfter als heute
{
  let saved = {}; try { saved = parse(localStorage.getItem(SOLO_SETTINGS)); } catch (e) {} saved.goal = FORMER[saved.goal] || saved.goal;
  for (const [key, o] of Object.entries(SOLO)) soloSettings[key] = o.values.some(([v]) => v === saved[key]) ? saved[key] : o.start;
}
function saveSolo() { if (trail) return saveLevel(); try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
function revive(s, rules) { s.forms ??= rules.FORMS.map(() => 0); if (!rules.valid(s, true)) return false; if (FORMER[s.goal]) { s.score = Math.round(s.score * FORMER[s.goal] / s.goal); s.goal = FORMER[s.goal]; } s.wild = true; if (rules.matches(s.cells).length) rules.shuffle(s); return true; }
function savedSolo() {
  try { const s = JSON.parse(localStorage.getItem(KEY)), size = Math.sqrt(s.cells.length); return SOLO.size.values.some(([v]) => v === size) && revive(s, createRules(size, s.level)) ? s : null; } catch (e) { return null; }
}
/* Rekord: die wenigsten Züge bis zum Ziel, je Einstellung einzeln */
const RECORDS = "steinrennen-rekorde", records = () => { try { return parse(localStorage.getItem(RECORDS)); } catch (e) { return {}; } }, recordKey = () => `${Rules.LEVEL} ${SIZE} ${state.goal} ${state.extras} wild`;
const bestSolo = () => whole(records()[recordKey()]);
function finishSolo() {
  const old = bestSolo(), better = !state.bought && (!old || state.count < old); if (better) try { localStorage.setItem(RECORDS, JSON.stringify({...records(), [recordKey()]: state.count})); } catch (e) {}
  return T.freeDone(state.score, state.count, better && old, state.bought);
}
const noteSolo = () => { $("solo-note").textContent = way.stage > 1 || way.game ? T.onward(way.stage) : T.soloNote; };
const freshSolo = () => { const {size, goal, extras, level} = soloSettings; useSize(size, level); state = Rules.create(crypto.getRandomValues(new Int32Array(1))[0], {goal, extras, wild: true}); };
function dealSolo() { $("over").hidden = true; save(); hint(); return deal(); }
function openSolo() {
  if (solo || net) return; solo = true; trail = false; settings = soloSettings; state = savedSolo(); if (state) useSize(Math.sqrt(state.cells.length), state.level); else freshSolo();
  clearField(); $("over").hidden = true; view("game"); scrollTo(0, 0); return dealSolo();
}
function closeSolo() { const out = trail && "out"; wake(); clearTimeout(sayTimer); save(); clearField(); solo = trail = false; $("over").hidden = $("solo-again").hidden = $("earned").hidden = true; $("error").hidden = true; armed = ""; purse = bag.coins; showCoins(); step = null; showPath(0, out); scrollTo(0, 0); }
function startSolo() { wake(); $("over").hidden = true; freshSolo(); return dealSolo(); }
