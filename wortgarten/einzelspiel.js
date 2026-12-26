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
function dealSolo() { lively = false; $("over").hidden = true; unveil(); purse = bag.coins; pot = bag[spare()]; showCoins(); save(); showGoals(); stats(); hint(); deal(); showItems(); fitWords(); if (trail && !state.count) { cheer(state.still ? T.riddle : T.stageN(state.stage), "", 1150, true); } }
function enterSolo(fresh) { path = []; drag = null; clearField(); mark(); $("over").hidden = true; $("over-text").className = ""; if (trail) drawScene(); view("game", trail && !fresh && "in"); scrollTo(0, 0); dealSolo(); }
/* Ein fertiges Spiel kommt nicht wieder, es sei denn, es zündet noch etwas. */
function openSolo() {
  if (solo || net) return; solo = true; trail = false; settings = soloSettings; state = savedSolo(); if (state) useSize(Math.sqrt(state.cells.length), state.level); if (state && (!Rules.won(state) || Rules.due(state))) Rules.shine(lex, state); else freshSolo(); enterSolo();
}
function closeSolo() { if (drag) return; wrapUp(); const from = trail && Rules.won(state) ? state.stage : 0, how = trail && "out"; wake(); clearTimeout(sayTimer); save(); clearField(); solo = trail = false; $("over").hidden = $("shuffle").hidden = $("error").hidden = true; purse = bag.coins; showCoins(); step = null; if (daily) return leaveDaily(); showPath(from, how); scrollTo(0, 0); }
function startSolo() { wake(); freshSolo(); return dealSolo(); }
/* ---------- Rätsel des Tages ----------
   Läuft wie ein Level, zählt aber weder für den Weg noch für gespeicherte Spiele. Bleibt nur der gelöste Tag. */
let building = false, homeLand;
async function openDaily(day, wanted) {
  if (solo || net || !lex || building) return; building = true; let plan = null, since = performance.now();
  for (let k = 0; !plan && wanted(); k++) { // Lässt sich aus einem Datum kein Rätsel bauen, kommt für alle dieselbe nächste Zahl dran
    const steps = puzzleSteps(lex, daySeed(day) + k * 1e8, dayStage(day)); let r = steps.next();
    for (; !r.done && wanted(); r = steps.next()) if (performance.now() - since > 30) { await new Promise(done => setTimeout(done)); since = performance.now(); }
    plan = r.done ? r.value : null;
  }
  building = false; if (!plan || !wanted() || solo || net) return; await shut(calendar.dialog);
  learn(["riddle", ...partsIn(plan)].filter(k => !known.has(k)), () => { if (solo || net) return; daily = {day, plan}; solo = trail = true; settings = soloSettings; homeLand = document.body.dataset.land; document.body.dataset.land = landOf(plan.stage).key; freshDaily(); enterSolo(true); });
}
function freshDaily() { const {day, plan} = daily; useSize(plan.size, plan.level); state = Rules.create(lex, daySeed(day), {solo: true, plan}); }
function saveDaily() { if (Rules.won(state) && calendar.solve(daily.day)) { bag.coins += DAY_COINS; state.gold = DAY_COINS; storeBag(); } }
function leaveDaily() { daily = null; if (homeLand) document.body.dataset.land = homeLand; else delete document.body.dataset.land; drawScene(); showHome(); scrollTo(0, 0); }
/* Das Ende eines Spiels: erst feiern, dann das Schlussbild. Antippen überspringt die Feier. */
async function finale() {
  const own = round, won = Rules.won(state), wide = trail && hardOf(state.stage); busy = false; frozen = true; wake(); let skip; const tapped = new Promise(done => { skip = done; }), wait = ms => Promise.race([pause(ms), tapped]); board.addEventListener("pointerdown", skip, {once: true});
  if (lively && won) {
    clearTimeout(sayTimer); say(); sound.win(); vines(3400, true); cheer(trail ? T.reached : T.atGoal, "", 2300, true); fireworks(7 + 3 * wide); await wait(2100); if (own === round) fadeVines(); await pause(240);
  } else if (lively) { sound.lose(); await wait(700); }
  if (own === round) showEnd(won);
}
/* Die Karte am Ende. Geschafft: der Garten, das längste Wort und die Münzen. Verloren: was noch gefehlt hat. */
function showEnd(won) {
  const list = $("finish-list"), row = (inner, kind = "") => { const li = make("li", kind); li.innerHTML = inner; list.append(li); return li; }, open = trail ? state.goals.filter(g => g.have < g.need) : [], near = open.length === 1 && open[0].have && (open[0].need - open[0].have) / open[0].need <= .25;
  list.replaceChildren(); $("finish-art").className = won ? "" : "gloomy"; $("finish-art").innerHTML = won ? trail ? badge(state.stage) : `<svg viewBox="-6 -6 52 52">${STARS[document.documentElement.dataset.season].replace(/^<svg[^>]*>|<\/svg>$/g, "")}</svg>` : document.querySelector("#solo-go .cloudy").outerHTML; if (!won) $("finish-art").querySelector(".face path").setAttribute("d", "M27 25q3.500-3.500 7 0");
  $("finish-title").textContent = !trail ? T.reached : won ? daily ? T.riddleDone : T.stageDone(state.stage) : Rules.blocked(state) && !state.still ? T.noMore : near ? T.soClose : state.still ? T.notSolved : T.noDrops;
  $("finish-text").textContent = !trail ? T.freeDone(Math.floor(state.score), state.count) : daily && won ? T.dailyStreak(calendar.streak()) : won ? state.still ? T.riddleDone : T.nowBlooms(gardenOf(state.stage)).replaceAll(" ", "\u00a0").replace(":\u00a0", ": ") : T.stillOpen; // Umbrochen wird nur vor dem Namen
  if (won && state.longest) { const li = row(`<small>${T.yourLongest}</small><span class="spell"></span>`, "found"); li.lastChild.append(...bricks(state.longest.word)); li.setAttribute("aria-label", `${T.yourLongest}: ${state.longest.word}`); } if (won && state.gold) { const li = row("", ""); li.innerHTML = '<span id="earned" class="coin"></span>'; countCoins(state.gold); }
  if (!won) for (const g of open) row(`${goalArt(g)}${LIST.has(g.type) ? "" : `<span>${num(g.need - g.have)}</span>`}`).setAttribute("aria-label", sentence([g]));
  $("solo-again").textContent = !trail ? T.newGame : won ? daily ? T.toCalendar : T.next : T.onceMore; $("finish-back").textContent = daily ? T.toStart : T.toWay; $("finish-back").hidden = trail && won; $("finish").hidden = false; $("game").classList.add("ended");
  if (!calm.matches) $("finish").animate([{transform: "translateY(115%)"}, {transform: "none"}], {duration: 420, easing: "cubic-bezier(.2,1.1,.4,1)"});
}
function unveil() { $("finish").hidden = true; $("game").classList.remove("ended"); }
/* Rundes Bild eines Gartens: Himmel, Rasen und sein Motiv */
const badge = stage => `<svg class="paint bloom still" data-land="${landOf(stage).key}" viewBox="-50 -50 100 100"><circle cx="24" cy="-28" r="9" fill="#ffe27a"/>${shape("M-60 6q60-22 120 0v60h-120z", "lawn2")}${shape("M-60 20q60-12 120 0v40h-120z", "lawn1")}${group(0, 26, .92, drawMotif(motifOf(stage)))}${[[-36, 36], [-20, 41], [18, 40], [34, 35]].map(([x, y], i) => flower(x, y, 3.2, tones()[i], i)).join("")}</svg>`;
$("finish-back").onclick = () => closeSolo();
