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
/* Was in einem Level zum ersten Mal vorkommt, wird davor kurz erklärt. Gemerkt wird nur, was man schon kennt. */
const KNOWN = "wortregen-bekannt", known = new Set(way.stage > 9 ? ["block", "seed", "weed"] : []); try { for (const k of parse(localStorage.getItem(KNOWN)).list || []) known.add(k); } catch (e) {}
function hurdleRow(key) { const row = make("div", "gift hurdle"), p = make("p"), [title, text] = T.hurdles[key]; row.innerHTML = THING[PICTURE[key]]; p.append(make("b", "", title), make("br"), text); row.append(p); return row; }
function meet() {
  if (!lex) return; const plan = planNow(), news = way.game ? [] : [...plan.still ? ["riddle"] : [], ...partsIn(plan)].filter(k => !known.has(k)); if (!news.length) return openLevel();
  $("news-list").replaceChildren(...news.map(hurdleRow)); $("news").onclose = () => { news.forEach(k => known.add(k)); try { localStorage.setItem(KNOWN, JSON.stringify({list: [...known]})); } catch (e) {} openLevel(); }; $("news").showModal(); $("news").scrollTop = 0;
}
$("news").onclick = e => { if (e.target === $("news") || e.target.closest("[data-close]")) shut($("news")); };
/* Baut fehlende Level in kleinen Schritten, solange kein Spiel läuft. So ruckelt nichts, und die nächsten Gärten sind meist schon fertig. */
let sowing = false;
async function sow() {
  if (sowing || !lex) return; sowing = true; const free = () => $("game").hidden && !net; for (const old of plans.keys()) if (old < way.stage - 1) plans.delete(old);
  for (let k = 0; k <= VIEWED && free(); k++) {
    const stage = way.stage + k; if (plans.has(stage)) continue; const steps = stageSteps(lex, way.base, stage); let r = {};
    while (!r.done && free() && stage <= way.stage + VIEWED) { await new Promise(done => setTimeout(done, 12)); if (free()) r = steps.next(); }
    if (!r.done) break; plans.set(stage, r.value); $("hill").querySelector(`[data-stage="${stage}"]`)?.replaceWith(stop(stage, stage - shownStage, r.value)); k = -1;
  }
  sowing = false;
}
/* Kleines Bild vom Feld eines Levels */
const markOf = l => l === EMPTY ? "no" : ICE.includes(l) ? "mi" : ROOTS.includes(l) ? "mr" : GNOMES.includes(l) ? "mg" : {[SEED]: "ms", [WEED]: "mw", [VINE]: "mv", [WORM]: "mo", [FROST]: "mf"}[l] || "on";
const mini = ({size, cells, dry = [], frost = []}) => `<svg class="mini" viewBox="0 0 ${size} ${size}" aria-hidden="true">${cells.map((l, c) => l === HOLE ? "" : `<rect class="${frost.includes(c) ? "mf" : markOf(l)}${dry.includes(c) ? " md" : ""}" x="${c % size + .06}" y="${(c / size | 0) + .06}" width=".88" height=".88" rx=".25"/>`).join("")}</svg>`;
const LOCK = '<svg class="badge" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3"/></svg>', TICK = '<svg class="badge" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l5 5L19.500 7"/></svg>';
/* In der Mitte jedes Gartens liegt ein Beet auf einem kleinen Platz, ausgelost aus Startzahl und Stufe. dry sieht man, bis das Level geschafft ist, fresh danach. Pflanzen je Thema: erst die großen hinten, dann die kleinen vorn. */
const stem = (h, bend = 0, c = "#4f9a45") => `<path d="M0 0q${bend} ${-h / 2} ${bend / 2} ${-h}" fill="none" stroke="${c}" stroke-width="2.200" stroke-linecap="round"/>`, bare = '<path d="M0 0v-15M0-11l-7-8M0-14l6-9M-4-15.500l-5-1" fill="none" stroke="#8a6a4c" stroke-width="2.600" stroke-linecap="round"/>', twig = '<path d="M0 0q1-6-1-10M-.500-6l4-4" fill="none" stroke="#a3835c" stroke-width="1.800" stroke-linecap="round"/>', heap = '<path d="M-8 0q1-7 8-7t8 7z" fill="#fff" stroke="#b9cadb" stroke-width="1"/>';
const crown = (c, dots) => `<path d="M-2.500 0h5l-1-14h-3z" fill="#8a5f3c"/><circle cx="-8" cy="-19" r="8.500" fill="${c}"/><circle cx="8" cy="-19" r="8.500" fill="${c}"/><circle cy="-27" r="10" fill="${c}"/><circle cy="-17" r="8" fill="${c}"/>${dots.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="2.200" fill="${["#ff4d4d", "#ffc91f", "#fff"][i % 3]}"/>`).join("")}`;
const bloomAt = (h, c, heart) => `${stem(h)}<g transform="translate(0 ${-h}) scale(.36) translate(-20 -20)">${blossom(c, heart)}</g>`, fir = lit => `<path d="M-2.500 0h5v-6h-5z" fill="#8a5f3c"/><path d="M0-40l10 14h-5l8 11h-5l7 11h-30l7-11h-5l8-11h-5z" fill="${lit ? "#2f8f5b" : "#8fb0a4"}"/><path d="M0-40l5 7q-2.500 2.500-5 0t-5 0z" fill="#fff"/>${lit ? '<path d="M0-47l2 4 4.500.600-3.200 3.100.800 4.400L0-37l-4.100 2.100.800-4.400-3.200-3.100 4.500-.600z" fill="#ffc91f"/>' + [[-5, -25, 0], [4, -21, 2], [-8, -13, 3], [1, -12, 5], [8, -9, 1], [-3, -7, 6]].map(([x, y, n]) => `<circle cx="${x}" cy="${y}" r="2" fill="${["#ff4d4d", "#ffc91f", "#ffe27a", "#3d7bff", "", "#ff922b", "#ff6b9d"][n]}"/>`).join("") : ""}`;
const pumpkin = '<path d="M-1-14q0-4 3-5" fill="none" stroke="#3f7d3a" stroke-width="2.400" stroke-linecap="round"/><ellipse cx="0" cy="-7" rx="10" ry="7.500" fill="#ff8f26"/><path d="M-4-13.500q-4 6.500 0 13M4-13.500q4 6.500 0 13" fill="none" stroke="#c9640c" stroke-width="1.200"/><path d="M-6-8l3-3 2 3zM1-8l2-3 3 3zM-6-4.500q6 4.500 12 0l-2 3q-4 2-8 0z" fill="#ffe27a"/>';
const gift3 = c => `<rect x="-6.500" y="-11" width="13" height="11" rx="1.500" fill="${c}"/><path d="M0-11v11M-6.500-6h13" stroke="#fff" stroke-width="2"/><path d="M0-11q-6-6-5-1M0-11q6-6 5-1" fill="none" stroke="${c}" stroke-width="2"/>`, snowman = '<circle cy="-6" r="7" fill="#fff" stroke="#b9cadb"/><circle cy="-16.500" r="5" fill="#fff" stroke="#b9cadb"/><circle cx="-1.700" cy="-17.500" r=".9" fill="#14233a"/><circle cx="1.700" cy="-17.500" r=".9" fill="#14233a"/><path d="M0-16l4.500 1" stroke="#ff8f26" stroke-width="1.800" stroke-linecap="round"/><path d="M-4.500-21h9M-3-21.500v-5h6v5z" fill="#14233a" stroke="#14233a" stroke-width="1.200"/>';
const PLANTS = {
  sommer: {big: [[bare, crown("#4fa84a", [[-8, -20], [6, -26], [2, -16]])]], small: [[twig, bloomAt(17, "#ffc91f", "#8a5526")], [twig, bloomAt(11, "#ff4d4d")], [twig, bloomAt(12, "#a05bff")], [twig, bloomAt(10, "#fff")]]},
  fruehling: {big: [[bare, crown("#ffb3d0", [[-9, -22], [5, -30], [8, -17]])]], small: [[twig, `${stem(12)}<path d="M-4-19q4 3 4 0 0 3 4 0v6q-4 5-8 0z" fill="#ff5c8a"/>`], [twig, `${stem(11)}<path d="M-4-18q4 3 4 0 0 3 4 0v6q-4 5-8 0z" fill="#ffc91f"/>`], [twig, bloomAt(10, "#a05bff")], [twig, bloomAt(9, "#fff")]]},
  halloween: {big: [[bare, crown("#e07b28", [[-8, -20], [6, -26]])]], small: [[twig, pumpkin], [twig, pumpkin], [twig, bloomAt(11, "#a05bff")], [twig, `${stem(3, 0, "#f3e3cf")}<path d="M-7-3q0-8 7-8t7 8z" fill="#d8453c"/><circle cx="-2" cy="-7" r="1.300" fill="#fff"/><circle cx="3" cy="-6" r="1.300" fill="#fff"/>`]]},
  weihnachten: {big: [[fir(false), fir(true)]], small: [[heap, gift3("#d8323c")], [heap, gift3("#3d7bff")], [heap, snowman], [heap, gift3("#a05bff")], [heap, '<path d="M0 0v-15q0-6 5-6t5 5" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M0 0v-15q0-6 5-6t5 5" fill="none" stroke="#d8323c" stroke-width="4" stroke-dasharray="3 3.500"/>']]}
};
function isle(stage) {
  const dice = diceOf(way.base, stage, 4711), between = (a, b) => +(a + roll(dice) * (b - a)).toFixed(1), {big, small} = PLANTS[document.documentElement.dataset.season], some = mingle(dice, small), flip = roll(dice) < .5 ? -1 : 1, plants = [];
  const put = ([dry, fresh], x, y, size) => plants.push(`<g transform="translate(${+(60 + flip * x).toFixed(1)} ${y}) scale(${size})"><g class="dry">${dry}</g><g class="fresh" style="--i:${plants.length}">${fresh}</g></g>`);
  put(big[0], between(-30, -20), 43, between(.95, 1.2)); if (roll(dice) < .55) put(big[0], between(20, 30), 42, between(.6, .85)); else put(some[3], between(16, 28), 43, 1.1); put(some[0], between(-4, 6), 45, 1.15); put(some[1], between(-40, -30), 51, 1); put(some[2], between(28, 38), 50, 1.1);
  return `<svg class="isle" viewBox="0 0 120 108" aria-hidden="true"><ellipse class="sand2" cx="60" cy="59" rx="62" ry="29"/><ellipse class="sand" cx="60" cy="57" rx="60" ry="27"/><ellipse class="rim" cx="60" cy="54" rx="50" ry="20"/><ellipse class="soil" cx="60" cy="52" rx="45" ry="16"/><ellipse class="turf" cx="60" cy="52" rx="45" ry="16"/>${plants.join("")}</svg>`;
}
