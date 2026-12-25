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
  clearField(); $("over").hidden = true; view("game"); scrollTo(0, 0); return dealSolo();
}
/* Was in einem Level zum ersten Mal vorkommt, wird davor kurz erklärt. Gemerkt wird nur, was man schon kennt. */
const KNOWN = "steinrennen-bekannt", known = new Set(way.stage > 9 ? ["block", "slime", "pod"] : []); try { for (const k of parse(localStorage.getItem(KNOWN)).list || []) known.add(k); } catch (e) {}
function hurdleRow(key) { const row = make("div", "gift hurdle"), p = make("p"), [title, text] = T.hurdles[key]; row.innerHTML = `<span>${PICTURE[key]}</span>`; p.append(make("b", "", title), make("br"), text); row.append(p); return row; }
function meet() {
  const plan = planNow(), news = way.game ? [] : [...partsIn(plan), ...(plan.still ? ["riddle"] : [])].filter(k => !known.has(k)).sort((a, b) => (b === "riddle") - (a === "riddle")); if (!news.length) return openLevel();
  $("news-list").replaceChildren(...news.map(hurdleRow)); $("news").onclose = () => { news.forEach(k => known.add(k)); try { localStorage.setItem(KNOWN, JSON.stringify({list: [...known]})); } catch (e) {} openLevel(); }; $("news").showModal(); $("news").scrollTop = 0;
}
$("news").onclick = e => { if (e.target === $("news") || e.target.closest("[data-close]")) shut($("news")); };
/* Kleines Bild vom Feld eines Levels */
const markOf = l => l === null ? "on" : l === EMPTY ? "no" : BLOCKS.includes(l) ? `m${l}` : {[SLIME]: "ms", [POD]: "mp", [SHIELD]: "me", [MAGMA]: "mm", [FROST]: "mf"}[l] || (CORES.includes(l) ? "mc" : IMPS.includes(l) ? "mi" : isIce(l) ? "mf" : "on");
const mini = ({size, cells, dust = []}) => `<svg class="mini" viewBox="0 0 ${size} ${size}" aria-hidden="true">${cells.map((l, c) => l === HOLE ? "" : `<rect class="${markOf(l)}" x="${c % size + .06}" y="${(c / size | 0) + .06}" width=".88" height=".88" rx=".25"/>`).join("")}${dust.map(c => `<circle class="md" cx="${c % size + .5}" cy="${(c / size | 0) + .5}" r=".24"/>`).join("")}</svg>`;
const LOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3"/></svg>', DONE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l5 5L19.500 7"/></svg>';
/* Jede Stufe hat ihren eigenen Planeten, ausgelost aus Startzahl und Stufe. Schwere Level haben einen Ring, sehr schwere zwei. Je Boden: Grund, dunkel, hell. */
const SOILS = [["#c79f78", "#94704f", "#e2c8a5"], ["#6f93b8", "#456487", "#a8c3dc"], ["#b57f6b", "#7f5142", "#d6a893"], ["#78a59b", "#4b766e", "#aecfc6"], ["#8d86b5", "#5e5785", "#bbb5d8"], ["#a3a878", "#717649", "#cdd1a8"], ["#b08a9d", "#7b5a6b", "#d4b6c5"], ["#929cae", "#626c7e", "#c0c8d6"]];
function globe(stage, rings) {
  const dice = diceOf(way.base, stage, 4711), roll = (a, b) => +between(dice, a, b).toFixed(1), [ground, dark, light] = SOILS[(stage * 3 + (way.base >>> 0)) % SOILS.length], tilt = roll(-24, 24), kind = Math.floor(between(dice, 0, 4)); let face = "";
  const bands = n => { for (let i = 0, y = 14; i < n; i++) { const h = roll(5, 12); face += `<path d="M5 ${y}q22 ${roll(-6, 6)} 45 0t45 0v${h}q-22 ${roll(-6, 6)}-45 0t-45 0z" fill="${i % 2 ? dark : light}" opacity="${roll(.35, .75)}"/>`; y += h + roll(5, 10); } };
  if (kind === 0) bands(5);
  if (kind === 1) for (let i = 0; i < 9; i++) { const x = roll(16, 84), y = roll(16, 84), r = roll(3, 9); face += `<circle cx="${x}" cy="${y}" r="${r}" fill="${light}" opacity=".6"/><circle cx="${x - r * .14}" cy="${y - r * .14}" r="${r * .82}" fill="${dark}" opacity=".7"/>`; }
  if (kind === 2) { for (let i = 0; i < 4; i++) { const x = roll(18, 82), y = roll(26, 80); face += [0, 1, 2].map(() => `<ellipse cx="${x + roll(-10, 10)}" cy="${y + roll(-7, 7)}" rx="${roll(7, 15)}" ry="${roll(5, 10)}" fill="${i % 2 ? dark : light}"/>`).join(""); } face += `<ellipse cx="50" cy="11" rx="${roll(18, 28)}" ry="7" fill="#eef3f7" opacity=".85"/>`; }
  if (kind === 3) { bands(4); face += `<ellipse cx="${roll(35, 65)}" cy="${roll(52, 68)}" rx="13" ry="7.500" fill="${dark}"/>`; }
  const ring = way => [[54, 14, light], [64, 21, "#ffb45c"]].slice(0, rings).map(([a, b, c]) => `<path d="M${50 - a} 50a${a} ${b} 0 0 ${way} ${2 * a} 0" transform="rotate(-18 50 50)" fill="none" stroke="${c}" stroke-width="4.500" opacity=".9"/>`).join("");
  return `<svg class="globe" viewBox="0 0 100 100" aria-hidden="true"><clipPath id="disc${stage}"><circle cx="50" cy="50" r="40"/></clipPath>${ring(1)}<circle cx="50" cy="50" r="40" fill="${ground}"/><g clip-path="url(#disc${stage})"><g transform="rotate(${tilt} 50 50)">${face}</g></g><circle cx="50" cy="50" r="40.500" fill="url(#shade)"/>${ring(0)}</svg>`;
}
/* Zeile k: 0 ist das aktuelle Level ganz unten. Ungerade Stufen liegen links, gerade rechts. */
const sideOf = stage => stage % 2 ? 25 : 75, rowOf = k => (2.5 - k) * 100 / 3;
const curve = (stage, k) => { const y = 350 - 100 * k, a = sideOf(stage + k), b = sideOf(stage + k + 1); return `M${a} ${y}C${a} ${y - 55} ${b} ${y - 45} ${b} ${y - 100}`; };
function stop(stage, k, plan) {
  const e = make("div", `stop${sideOf(stage + k) > 50 ? " right" : ""}${k ? "" : " now"}`), planet = make("div", "planet"), tell = make("div", "tell"); e.style.top = `${(2 - k) * 100 / 3}%`; e.dataset.stage = stage + k;
  planet.innerHTML = `${globe(stage + k, hardOf(stage + k))}<b>${num(stage + k)}</b>${k ? LOCK : ""}`; e.append(planet, tell); if (!plan) { tell.innerHTML = `<small>${T.building}</small>`; return e; }
  if (!k) plan = planNow(); const running = !k && way.game, goals = running ? way.game.goals : plan.goals, fuel = running ? way.game.fuel : plan.fuel, still = running ? way.game.still : plan.still, hard = T.hard[plan.hard], tank = still ? T.moves(fuel) : T.fuelN(fuel);
  const info = hard || still ? tank : running ? T.left : T.fields(plan.cells.filter(l => l !== HOLE).length);
  tell.innerHTML = `<div>${mini(running ? {...way.game, size: Math.sqrt(way.game.cells.length)} : plan)}<span><b${hard && ` class="hard${plan.hard}"`}>${hard || (still ? T.riddle : tank)}</b><small>${info}</small></span></div><div class="chips">${goals.map(g => `<span>${goalArt(g)}${g.type === "slime" ? "" : num(g.need)}</span>`).join("")}</div>`;
  tell.lastChild.setAttribute("aria-label", sentence(goals)); if (!k) { const go = make("button", "", running ? T.next : T.go); go.type = "button"; go.id = "level-go"; go.onclick = meet; tell.append(go); }
  return e;
}
let walking = 0; // Zählt mit, damit nur der letzte Aufbau weiterläuft
function drawPath(stage) {
  $("rank").lastChild.textContent = num(stage); const ways = [-1, 0, 1, 2, 3].map(k => curve(stage, k)).join(""), rover = make("div"); rover.id = "rover"; rover.append(racer(0)); rover.style.left = `${sideOf(stage)}%`; rover.style.top = `${rowOf(0)}%`;
  $("hill").innerHTML = `<svg id="lane" viewBox="0 0 100 500" preserveAspectRatio="none" aria-hidden="true"><path class="way1" d="${ways}"/>${stage > 1 ? `<path class="way3" d="${curve(stage, -1)}"/>` : ""}</svg>`;
  for (let k = 0; k <= VIEWED; k++) $("hill").append(stop(stage, k, plans.get(stage + k))); $("hill").append(rover);
}
/* Baut fehlende Level nacheinander, damit die Seite dazwischen reagiert */
async function buildPlans(own) {
  for (let k = 0; k <= VIEWED; k++) {
    const stage = way.stage + k; if (plans.has(stage)) continue; await new Promise(done => setTimeout(done, k < VIEWED ? 30 : 500)); const going = () => own === walking && (!k || !$("path").hidden); if (!going() || !await buildPlan(stage, going) || $("path").hidden) return; // Das aktuelle wird auch fertig, wenn man schon spielt
    const old = $("hill").querySelector(`[data-stage="${stage}"]`); for (const n of plans.keys()) if (n < way.stage - 1) plans.delete(n); old?.replaceWith(stop(way.stage, k, plans.get(stage)));
  }
}
async function showPath(from) {
  const own = ++walking; storeWay(); view("path"); drawPath(from || way.stage); if (!from) { await pause(360); return buildPlans(own); }
  /* Geschafft: Die Figur fliegt zum nächsten Level, dann rückt der Weg eine Zeile nach unten. */
  const hill = $("hill"), rover = $("rover"), first = hill.querySelector(".stop.now"); $("level-go")?.remove(); first.querySelector(".planet").insertAdjacentHTML("beforeend", DONE); first.querySelector(".tell").innerHTML = `<b>${T.reached}</b>`;
  await pause(520); if (own !== walking) return;
  if (!calm.matches) {
    const lane = document.createElementNS("http://www.w3.org/2000/svg", "path"); lane.setAttribute("class", "way3"); lane.setAttribute("d", curve(from, 0)); lane.setAttribute("pathLength", 1); $("lane").append(lane);
    lane.animate([{strokeDasharray: "0 1"}, {strokeDasharray: "1 1"}], {duration: 1100, easing: "ease-in-out", fill: "both"}); rover.firstChild.classList.add("run"); sound.fly(); const a = sideOf(from), b = sideOf(from + 1);
    await rover.animate(Array.from({length: 21}, (_, i) => { const t = i / 20, u = 1 - t, x = a * (u ** 3 + 3 * u * u * t) + b * (3 * u * t * t + t ** 3), y = 165 * u * u * t + 165 * u * t * t + 100 * t ** 3; return {left: `${x}%`, top: `${rowOf(0) - y / 3}%`}; }), {duration: 1100, easing: "ease-in-out", fill: "forwards"}).finished; if (own !== walking) return;
    glitz(rover, 12); sound.goal(); $("rank").lastChild.textContent = num(way.stage); $("rank").animate([{transform: "none"}, {transform: "scale(1.35) rotate(-4deg)"}, {transform: "none"}], {duration: 520, easing: "ease-out"});
    await hill.animate([{transform: "none"}, {transform: "translateY(33.333%)"}], {duration: 620, delay: 180, easing: "cubic-bezier(.4,0,.2,1)", fill: "forwards"}).finished; if (own !== walking) return; hill.getAnimations().forEach(x => x.cancel());
  }
  drawPath(way.stage); return buildPlans(own);
}
function glitz(at, n) {
  for (let i = 0; i < n; i++) { const e = make("i", "pop"), a = i / n * 6.283, far = around(50, 120); e.style.setProperty("--c", PARTY[i % 8]); $("hill").append(e); const s = getComputedStyle(at); e.style.left = s.left; e.style.top = `calc(${s.top} - 60px)`;
    e.animate([{transform: "scale(1.4)", opacity: 1}, {transform: `translate(${Math.cos(a) * far}px,${Math.sin(a) * far + 30}px) rotate(${around(-400, 400)}deg) scale(.4)`, opacity: 0}], {duration: around(600, 1000), easing: "cubic-bezier(.1,.7,.4,1)", fill: "forwards"}).onfinish = () => e.remove(); }
}
$("path-back").onclick = () => { walking++; $("error").hidden = true; step = null; showHome(); scrollTo(0, 0); };
