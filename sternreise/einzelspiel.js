"use strict";
/* ---------- Einzelspiel ----------
   Eigener Spielstand und eigene Einstellungen, ganz ohne Verbindung. Die mit game: true gelten erst für ein neues Spiel. */
const KEY = "steinrennen", SOLO_SETTINGS = "steinrennen-einstellungen", soloSettings = {};
const SOLO = {
  level: {...OPTIONS.level, game: true},
  size: {...OPTIONS.size, game: true}, goal: {label: T.soloGoal, values: [...[400, 800, 1600].map(n => [n, num(n)]), [0, T.endless]], start: 800, game: true}, extras: {...OPTIONS.extras, game: true},
  tips: OPTIONS.tips, wait: OPTIONS.wait
};
const FORMER = {500: 400, 1000: 800, 2000: 1600, 1200: 400, 2400: 800, 4800: 1600}; // Punkteziele früherer Fassungen. Bis Fassung 6 krachte es seltener, danach bis Fassung 10 viel öfter als heute
{
  let saved = {}; try { saved = parse(localStorage.getItem(SOLO_SETTINGS)); } catch (e) {} saved.goal = FORMER[saved.goal] || saved.goal;
  for (const [key, o] of Object.entries(SOLO)) soloSettings[key] = o.values.some(([v]) => v === saved[key]) ? saved[key] : o.start;
}
function saveSolo() { if (daily) return saveDaily(); if (trail) return saveLevel(); try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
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
function dealSolo() { $("over").hidden = true; unveil(); save(); hint(); return deal(); }
/* Ein fertiges Spiel kommt nicht wieder. Wurde es vor dem Schlussbild verlassen, zählt es noch als Rekord. */
function openSolo() {
  if (solo || net) return; solo = true; trail = false; settings = soloSettings; state = savedSolo(); if (state) { useSize(Math.sqrt(state.cells.length), state.level); if (Rules.won(state)) { finishSolo(); state = null; } } if (!state) freshSolo();
  clearField(); view("game"); scrollTo(0, 0); return dealSolo();
}
/* Zurück zum Weg. Ist das Level geschafft, geht es dort gleich zum nächsten Planeten. */
function closeSolo() {
  if (drag) return; const from = trail && Rules.won(state) ? state.stage : 0, how = trail && "out"; wake(); clearTimeout(sayTimer); save(); clearField(); solo = trail = false; $("error").hidden = true; armed = ""; purse = bag.coins; showCoins(); step = null; if (daily) return leaveDaily(); showPath(from, how); scrollTo(0, 0);
}
function startSolo() { wake(); freshSolo(); return dealSolo(); }
/* ---------- Rätsel des Tages ----------
   Läuft wie ein Level, zählt aber weder für den Weg noch für gespeicherte Spiele. Bleibt nur der gelöste Tag. */
let plotting = false;
async function openDaily(day, wanted) {
  if (solo || net || plotting) return; plotting = true; const plan = await dayPlan(day, wanted, puzzleSteps);
  plotting = false; if (!plan || !wanted() || solo || net) return; await shut(calendar.dialog);
  learn(["riddle", ...partsIn(plan)].filter(k => !known.has(k)), () => { if (solo || net) return; daily = {day, plan}; solo = trail = true; settings = soloSettings; freshDaily(); clearField(); view("game"); scrollTo(0, 0); dealSolo(); });
}
function freshDaily() { const {plan} = daily; useSize(plan.size, plan.level); state = Rules.create(0, {plan}); }
function saveDaily() { if (Rules.won(state) && calendar.solve(daily.day)) { bag.coins += DAY_COINS; state.gold = DAY_COINS; storeBag(); } }
function leaveDaily() { daily = null; showHome(); scrollTo(0, 0); }
/* Die Karte am Ende. Geschafft: der Planet mit Fahne, die längste Reihe und die Münzen. Verloren: was noch gefehlt hat. */
function showEnd(won) {
  const list = $("finish-list"), row = (label, kind, ...parts) => { const li = make("li", kind); li.append(...parts); if (label) li.setAttribute("aria-label", label); list.append(li); return li; };
  const open = trail ? state.goals.filter(g => g.have < g.need).map(g => ({...g, need: g.need - g.have, all: g.need})) : [], near = open.length === 1 && open[0].need / open[0].all <= .25;
  list.replaceChildren(); $("finish-art").className = won ? "" : "gloomy"; $("finish-art").innerHTML = trail && !daily ? badge(state.stage, won) : trophy();
  $("finish-title").textContent = !trail ? T.reached : won ? daily ? T.riddleDone : T.stageDone(state.stage) : Rules.blocked(state) && !state.still ? T.noMove : near ? T.soClose : state.still ? T.notSolved : T.tankEmpty;
  $("finish-text").textContent = !trail ? finishSolo() : !won ? T.stillOpen : daily ? T.dailyStreak(calendar.streak()) : state.still ? T.riddleDone : T.logged(nameOf(state.stage).replaceAll(" ", "\u00a0"));
  if (won && state.long) row(`${T.yourLongest}: ${num(state.long)}`, "chain", make("small", "", T.yourLongest), ...Array.from({length: Math.min(7, state.long)}, () => gem(state.hue)), make("b", "", num(state.long)));
  if (won && state.gold) { const e = make("span", "coin"); e.id = "earned"; row("", "", e); countCoins(state.gold); }
  for (const g of won ? [] : open) row(goalText(g), "").innerHTML = `${goalArt(g)}<b>${num(g.need)}</b>`;
  $("solo-again").textContent = !trail ? T.newGame : won ? daily ? T.toCalendar : T.next : T.onceMore; $("finish-back").textContent = daily ? T.toStart : T.toWay; $("finish-back").hidden = trail && won; $("finish").hidden = false; $("game").classList.add("ended");
  if (!calm.matches) $("finish").animate([{transform: "translateY(115%)"}, {transform: "none"}], {duration: 420, easing: "cubic-bezier(.2,1.1,.4,1)"});
}
function unveil() { $("finish").hidden = true; $("game").classList.remove("ended"); }
$("finish-back").onclick = closeSolo;
