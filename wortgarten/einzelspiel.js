"use strict";
/* ---------- Einzelspiel ----------
   Eigener Spielstand und eigene Einstellungen, ganz ohne Verbindung. Die mit game: true gelten erst für ein neues Spiel. */
const KEY = "wortregen", SOLO_SETTINGS = "wortregen-einstellungen", soloSettings = {};
const SOLO = {
  level: {...OPTIONS.level, game: true},
  size: {...OPTIONS.size, game: true}, goal: {label: T.soloGoal, values: [600, 1200, 2400].map(n => [n, num(n)]), start: 1200, game: true}, extras: {...OPTIONS.extras, game: true},
  tips: OPTIONS.tips, wait: OPTIONS.wait, blue: OPTIONS.blue
};
const FORMER = {200: 600, 500: 1200, 1000: 2400}; // Punkteziele bis Fassung 18. Seit es ständig kracht, gibt es je Wort etwa das Doppelte
{
  let saved = {}; try { saved = parse(localStorage.getItem(SOLO_SETTINGS)); } catch (e) {} saved.goal = FORMER[saved.goal] || saved.goal;
  for (const [key, o] of Object.entries(SOLO)) soloSettings[key] = o.values.some(([v]) => v === saved[key]) ? saved[key] : o.start;
}
function saveSolo() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
/* Spielstände der früheren Fassung kennen solo und hay noch nicht. */
function savedSolo() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY)), size = Math.sqrt(s.cells.length); if (!SOLO.size.values.some(([v]) => v === size)) return null;
    Object.assign(s, {solo: true, hay: []}); const rules = createRules(size, s.level); if (!rules.valid(s)) return null; rules.upgrade(s);
    if (!s.wild && FORMER[s.goal]) { s.score = Math.round(s.score * FORMER[s.goal] / s.goal * 100) / 100; s.goal = FORMER[s.goal]; } s.wild = true; return s;
  } catch (e) { return null; }
}
const noteSolo = () => { $("solo-note").textContent = way.stage > 1 || way.game ? T.onward(way.stage) : T.soloNote; };
const freshSolo = () => { const {size, goal, extras, level} = soloSettings; useSize(size, level); state = Rules.create(lex, dice32(), {goal, extras, solo: true, wild: true}); };
const dice32 = () => crypto.getRandomValues(new Int32Array(1))[0];
let lively = false; // Es wurde schon gespielt, seit das Feld liegt. Nur dann wird am Ende gefeiert
function dealSolo() { lively = false; $("over").hidden = $("earned").hidden = true; purse = bag.coins; pot = bag[spare()]; showCoins(); save(); showGoals(); stats(); hint(); deal(); showItems(); fitWords(); if (trail && !state.count) { cheer(state.still ? T.riddle : T.stageN(state.stage)); } }
function enterSolo() { path = []; drag = null; clearField(); mark(); $("over").hidden = true; $("over-text").className = ""; view("game"); scrollTo(0, 0); dealSolo(); }
function openSolo() {
  if (solo || net) return; solo = true; trail = false; settings = soloSettings; state = savedSolo(); if (state) { useSize(Math.sqrt(state.cells.length), state.level); Rules.shine(lex, state); } else freshSolo(); enterSolo();
}
function closeSolo() { if (drag) return; wrapUp(); const from = trail && Rules.won(state) ? state.stage : 0; wake(); clearTimeout(sayTimer); save(); clearField(); solo = trail = false; $("over").hidden = $("shuffle").hidden = $("solo-again").hidden = $("earned").hidden = true; $("error").hidden = true; purse = bag.coins; showCoins(); step = null; showPath(from); scrollTo(0, 0); }
function startSolo() { wake(); freshSolo(); return dealSolo(); }
/* Das Ende eines Spiels: erst feiern, dann das Schlussbild. Antippen überspringt die Feier. */
async function finale() {
  const own = round, won = Rules.won(state); busy = false; frozen = true; wake(); let skip; const tapped = new Promise(done => { skip = done; }), wait = ms => Promise.race([pause(ms), tapped]); board.addEventListener("pointerdown", skip, {once: true});
  if (lively && won) {
    clearTimeout(sayTimer); say(); sound.win(); arch(2900); cheer(trail ? T.reached : T.atGoal, "", 2300, true); fireworks(8 + 3 * hardOf(trail ? state.stage : 1)); await wait(1500);
    await wait(500);
  } else if (lively) { sound.lose(); await wait(700); }
  if (own !== round) return; const open = trail ? state.goals.filter(g => g.have < g.need) : [], near = open.length === 1 && open[0].have && (open[0].need - open[0].have) / open[0].need <= .25;
  $("over-text").textContent = !trail ? T.freeDone(Math.floor(state.score), state.count) : won ? state.still ? T.riddleDone(state.stage) : T.levelDone(state.stage, state.spare) : state.still ? T.riddleLost(state.dry.length) : T.levelLost(near, open.map(missing), Rules.blocked(state));
  $("solo-again").textContent = !trail ? T.newGame : won ? T.next : T.onceMore; $("shuffle").hidden = true; $("solo-again").hidden = $("over").hidden = false; $("earned").hidden = !state.gold; if (state.gold) countCoins(state.gold); if (!calm.matches) $("over").animate([{opacity: 0}, {opacity: 1}], 260);
}
const missing = g => T.missing[g.type](g.need - g.have, g, openOf(g));
