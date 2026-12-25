"use strict";
/* Das Feld auf dem Bildschirm: Steine, Aufgaben, Fallen und Tipps */
let SIZE, Rules, lex, list, state, settings, tiles = [], path = [], refused = -1, drag = null, busy = true, sayTimer, idleTimer, tip = null, easy = null, hops = [];
/* Während Steine platzen und fallen, geht das Spiel weiter. Der Spielstand ist immer schon fertig, nur die Anzeige zieht nach:
   tiles[Feld] ist der Stein, der dort hingehört, tile.at das Feld, auf dem man ihn sieht. busy gilt, bis alles liegt, frozen nur beim Austeilen und Mischen. */
let frozen = true, moving = 0, holds = [], round = 0, falls = 0;
const armed = new Set(); // Angetippte Extras, die noch auf fallende Steine warten
let solo = false, trail = false; // solo: das Einzelspiel liegt auf dem Feld, trail: davon ein Level auf dem Weg

/* Der Host stellt sie vor dem Rennen ein, sie gelten für alle. */
const YES_NO = [[true, T.yes], [false, T.no]], SETTINGS = "wortrennen-einstellungen";
const OPTIONS = {
  minutes: {label: T.minutesLabel, values: [[1, "1"], [3, "3"], [5, "5"]], start: 5},
  goal: {label: T.goalLabel, values: [200, 300, 500, 1000].map(n => [n, num(n)]), start: 300},
  level: {label: T.levelLabel, values: Object.entries(T.levels), start: "mittel"},
  size: {label: T.sizeLabel, values: [[6, "6 × 6"], [7, "7 × 7"], [8, "8 × 8"]], start: 8},
  extras: {label: T.extras, values: YES_NO, start: true},
  tips: {label: T.tips, values: YES_NO, start: true},
  wait: {label: T.waitLabel, values: [15, 30, 60].map(n => [n, T.seconds(n)]), start: 15},
  blue: {label: T.blue, values: YES_NO, start: true}
};

/* Alle gültigen Wörter. mine: die lesbaren Listen, ein dort ergänztes Wort gilt auch, wenn es in der großen fehlt. */
async function loadWords(mine) {
  const raw = Uint8Array.from(atob(WORDS.all), c => c.charCodeAt(0));
  const text = new TextDecoder(WORDS.charset || "utf-8").decode(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer());
  const words = [], extra = new Set(mine); let last = ""; // Je Wort: Großbuchstabe = Länge des gemeinsamen Anfangs mit dem Wort davor, dann der Rest
  for (const [, n, rest] of text.matchAll(/([A-P])([^A-P]*)/g)) { words.push(last = last.slice(0, n.charCodeAt(0) - 65) + rest); extra.delete(last); }
  return extra.size ? [...words, ...extra].sort() : words;
}
let freeAt = 0, drawnAt = 0; // Seit wann der Spieler sucht und wann er das Wort zu ziehen begann
let queue = []; // Je Spalte der nächste Stein, er wartet über dem Feld
function useSize(size, level) {
  SIZE = size; Rules = createRules(size, level); if (lex) lex.tips = lex.deal[Rules.LEVEL].tips;
  $("board").style.setProperty("--s", size); for (const id of ["trail", "ground"]) $(id).setAttribute("viewBox", `0 0 ${size} ${size}`);
  $("board").setAttribute("aria-label", T.fieldLabel(size));
}

function say(word = "", info = "", kind = "") {
  clearTimeout(sayTimer); $("word").textContent = word; $("info").textContent = info;
  $("word").style.setProperty("--n", Math.max(word.length, 1)); $("say").className = kind;
}
const hint = () => lens ? caption() : say("", state.still && !state.count ? T.riddleTask(state.fuel) : state.goals ? brief(state.goals) : state.count ? "" : T.hint(solo && state.goal));
/* Kurz, was als Nächstes zu tun ist. Bei mehreren Aufgaben kommt nach jedem Wort die nächste dran, gesuchte Buchstaben stehen zusammen. */
function brief(goals) { const open = goals.filter(g => g.have < g.need), letters = open.filter(g => g.type === "letter"), list = [...open.filter(g => g.type !== "letter").map(g => [g]), ...letters.length ? [letters] : []]; return list.length ? sentence(list[state.count % list.length]) : ""; }
const shake = () => { if (!calm.matches) $("word").animate([0, -8, 7, -5, 3, 0].map(x => ({transform: `translateX(${x}px)`})), 280); };
const sum = (p, short) => { const hay = p.hay ? T.sumHay(p.hay, T.pets[pet].food) : ""; return state.goals || p.help ? T.pts(p.total) : p.factor > 1 ? `(${p.length} + ${p.values}) × ${p.factor}${hay} = ${T.pts(p.total)}` : short ? `${p.length} + ${p.values}${hay} = ${T.pts(p.total)}` : T.sumLong(p); };
const NAME = T.names;
const ICON = {
  "%": '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M25 11q3-7 9-5" fill="none" stroke="#a8713a" stroke-width="3" stroke-linecap="round"/><circle cx="35" cy="6" r="3.500" fill="#ffb52e"/><circle cx="18" cy="23" r="14" fill="#1b2438"/><circle cx="13" cy="18" r="3.500" fill="#fff" opacity=".5"/></svg>',  "*": '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M25 11q3-7 9-5" fill="none" stroke="#a8713a" stroke-width="3" stroke-linecap="round"/><circle cx="35" cy="6" r="3.500" fill="#ffb52e"/><circle cx="18" cy="23" r="14" fill="#1b2438"/><circle cx="13" cy="18" r="3.500" fill="#fff" opacity=".5"/></svg>',
  "^": '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M16 29h8l-4 11z" fill="#ffb52e"/><path d="M13 19l-5 10 6-1zM27 19l5 10-6-1z" fill="#b3261e"/><path d="M20 1c6 5 8 11 8 17v11H12V18c0-6 2-12 8-17z" fill="#1f45c4" stroke="#fff" stroke-width="1.500"/><circle cx="20" cy="15" r="3.500" fill="#ffd75e"/></svg>',
  "!": '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M11 25a8 8 0 0 1-1-16 11 11 0 0 1 20-1 8.500 8.500 0 0 1 0 17z" fill="#4c5d86"/><path d="M22 15l-9 13h6l-3 11 11-15h-6l4-9z" fill="#ffc42e" stroke="#fff" stroke-width="1.200" stroke-linejoin="round"/></svg>',
  "?": '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M26 26l10 10" stroke="#a8713a" stroke-width="7" stroke-linecap="round"/><path d="M25 25l3.500 3.500" stroke="#ffc42e" stroke-width="5"/><circle cx="16" cy="16" r="12.500" fill="#cfeeff" fill-opacity=".62" stroke="#3d5688" stroke-width="4"/><path d="M8.500 15a8 8 0 0 1 6-6.500" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>'
};
/* Hindernisse und Zeichen der Level */
const ice = (...lines) => `<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="1.500" y="1.500" width="37" height="37" rx="10" fill="#8fd2f7"/><rect x="1.500" y="1.500" width="37" height="33" rx="10" fill="#c9ecff"/><path d="M8 13l7-7M8 21L23 6" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".9"/><path d="${lines.join("")}" fill="none" stroke="#3f8fc4" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const DROP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.500C15 7 20 10.500 20 15.500a8 8 0 0 1-16 0C4 10.500 9 7 12 1.500z" fill="#2b8cf5" stroke="#fff" stroke-width="1.800"/><path d="M8 15.500a4 4 0 0 0 3 4" fill="none" stroke="#fff" stroke-width="1.800" stroke-linecap="round" opacity=".85"/></svg>';
const blossom = (color, heart = "#ffd23c") => `<g fill="${color}" stroke="#0b14242b" stroke-width=".8">${[0, 72, 144, 216, 288].map(a => `<ellipse cx="20" cy="9.500" rx="7" ry="8.500" transform="rotate(${a} 20 20)"/>`).join("")}</g><circle cx="20" cy="20" r="6" fill="${heart}"/>`;
const RIME = '<rect x="1.700" y="1.700" width="37.200" height="36.600" rx="8.500" fill="#cfeafc" stroke="#8cc8f0" stroke-width="1.400"/><path d="M2 30V17L5 23 7.500 13 11 27 15 23.500 19 30 24 25 28 29 32.500 16 35 24 38 19V30Q38 38 30 38H10Q2 38 2 30z" fill="#a3d5f6"/><path d="M2 30V26L6 30.500 9.500 26 14 33 19 29.500 23 33.500 28 28.500 32 32 35 26.500 38 29V30Q38 38 30 38H10Q2 38 2 30z" fill="#74bdec"/><path d="M7.500 13L8 21M32.500 16L32.300 23" fill="none" stroke="#f2fbff" stroke-width="1.200" stroke-linecap="round"/>'; // Eis über einem Buchstaben: Zacken wachsen von unten an ihm hoch, außen am höchsten, damit man ihn gut lesen kann
const GLASS = '<rect x="1" y="1" width="38" height="38" rx="9" fill="#b4e1ff" stroke="#2b8fe0" stroke-width="2"/><g stroke-linejoin="round"><path d="M0 36V14L3 19 5.500-2 10.500 24 14 31H27L31 22 35 1 37.500 16 40 11V36z" fill="#63b9f7" stroke="#2b8fe0" stroke-width="1"/><path d="M5.500-2L6 24 10.500 24zM35 1L34 24 31 22z" fill="#d9f2ff"/><path d="M0 34V25L4 30 8 22 12 33 16.500 28 20 34 24 29 28 34 33 23 36 30 40 26V34Q40 41 33 41H7Q0 41 0 34z" fill="#2389dc" stroke="#e8f8ff" stroke-width="1.400"/></g>'; // So scheint das Eis durch, solange der Buchstabe gewählt ist
const stump = more => `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M11 12Q8 5 3 4M29 12q3-7 8-7M10 28q-2 6-7 8M30 28q2 6 7 7M20 8V2M20 32v6" fill="none" stroke="#6b4220" stroke-width="5.500" stroke-linecap="round"/><circle cx="20" cy="21" r="15" fill="#6b4220"/><circle cx="20" cy="19.500" r="13.500" fill="#e0ad6c"/><circle cx="20" cy="19.500" r="9" fill="none" stroke="#b17a42" stroke-width="2"/><circle cx="20" cy="19.500" r="4" fill="none" stroke="#b17a42" stroke-width="2"/>${more}</svg>`;
/* Frostwichtel: So viele Sterne wie auf seiner Mütze sind, so oft muss man ihn noch treffen */
const gnome = lives => `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M6 27q0 12 14 12t14-12z" fill="#fff" stroke="#9fb6d4" stroke-width="1.400"/><path d="M9 24q0-5 11-5t11 5-4 7H13q-4-2-4-7z" fill="#ffd9b8"/><path d="M8 29q5 3 9-1l3-1 3 1q4 4 9 1-1 10-12 10T8 29z" fill="#fff"/><circle cx="15" cy="24.500" r="1.900" fill="#14233a"/><circle cx="25" cy="24.500" r="1.900" fill="#14233a"/><ellipse cx="20" cy="27.500" rx="3" ry="2.400" fill="#ff9d7d"/><path d="M5 20Q9 4 24 1q3 0 3 3l-1 2q7 5 9 14z" fill="#2f6fd6" stroke="#fff" stroke-width="1.400" stroke-linejoin="round"/><rect x="3" y="17.500" width="34" height="5.500" rx="2.750" fill="#fff" stroke="#9fb6d4" stroke-width="1.200"/><circle cx="25" cy="3.500" r="3.200" fill="#fff" stroke="#9fb6d4" stroke-width="1.200"/>${[[20, 11.500], [13, 13.500], [27.500, 13]].slice(0, lives).map(([x, y]) => `<path d="M${x} ${y - 3.800}l1.100 2.500 2.700.300-2 1.800.600 2.700-2.400-1.400-2.400 1.400.600-2.700-2-1.800 2.700-.300z" fill="#ffe27a"/>`).join("")}</svg>`;
const THING = {
  1: ice("M27 14l-6 5 3 5-8 4 1 6M21 19l-8-1M24 24l8 2"), 2: ice("M29 12l-5 5 2 5-5 4"), 3: ice("M20 10v20M11.300 15l17.400 10M28.700 15L11.300 25M17 12l3 3 3-3M17 28l3-3 3 3"),
  "&": '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 16C19 9 14 5 7 6c1 7 6 10 13 10z" fill="#5cb84a" stroke="#fff" stroke-width="1.600"/><path d="M20 15c1-6 5-10 12-10 0 7-5 11-12 11z" fill="#7fd067" stroke="#fff" stroke-width="1.600"/><path d="M20 12c8 0 13 7 13 14s-6 12-13 12S7 33 7 26s5-14 13-14z" fill="#8a5526" stroke="#fff" stroke-width="2.400"/><path d="M20 12c7 0 11 6 11 13 0 6-5 10-11 10S9 31 9 25c0-7 4-13 11-13z" fill="#b87838"/><path d="M14 20q-2 4-1 9" fill="none" stroke="#fff" stroke-width="2.400" stroke-linecap="round" opacity=".5"/></svg>',
  "+": `<svg viewBox="0 0 40 40" aria-hidden="true">${blossom("#ff6b9d")}</svg>`,
  "#": '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 38C9 38 4 30 3 20c5 1 8 3 10 7C11 18 12 9 16 3c5 4 7 10 7 16 2-6 6-10 12-12 1 9-1 15-5 20 3-2 5-2 8-1-3 8-9 12-18 12z" fill="#3f8a37" stroke="#d6f5bf" stroke-width="1.800" stroke-linejoin="round"/><path d="M17 8c2 8 3 16 3 26M32 12c-6 6-9 13-11 21M7 23c5 3 9 7 11 11" fill="none" stroke="#8ccb6b" stroke-width="1.800" stroke-linecap="round"/></svg>',
  [VINE]: '<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="1.500" y="1.500" width="37" height="37" rx="10" fill="#23502f"/><rect x="1.500" y="1.500" width="37" height="34" rx="10" fill="#356f3f"/><path d="M3 9c9-3 9 9 17 10s8-10 17-7M4 30c8 3 8-9 16-10s8 11 16 8M12 3c-3 9 8 10 8 17s-9 8-6 16M29 3c3 8-9 9-9 17s8 8 6 15" fill="none" stroke="#b07a43" stroke-width="3.200" stroke-linecap="round"/><g fill="#93d873" stroke="#23502f" stroke-width=".8"><path d="M8 17q-5-1-5-6 6 0 5 6zM32 17q0-6 6-6-1 6-6 6zM11 33q-6 0-7-5 6-1 7 5zM30 33q1-6 7-5-1 5-7 5zM20 12q-4-3-1-8 5 3 1 8zM21 29q4 3 1 8-5-3-1-8z"/></g></svg>',
  5: stump('<path d="M21 5l-4 8 6 5-5 6 4 9" fill="none" stroke="#4a2c12" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>'), 6: stump('<path d="M30 9c-1-4 1-7 6-7 0 5-2 7-6 7z" fill="#93d873" stroke="#23502f" stroke-width=".8"/><path d="M9 31c0 4-2 6-7 6 0-4 3-6 7-6z" fill="#93d873" stroke="#23502f" stroke-width=".8"/>'),
  7: gnome(1), 8: gnome(2), 9: gnome(3),
  [WORM]: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M27 10q0-6 5-7M32 10q3-5 6-4" fill="none" stroke="#2f7a33" stroke-width="2" stroke-linecap="round"/><g stroke="#fff" stroke-width="1.600"><circle cx="7" cy="29" r="6" fill="#4fa84a"/><circle cx="14" cy="24" r="7" fill="#8fdc5a"/><circle cx="21" cy="28" r="7.500" fill="#4fa84a"/><circle cx="29" cy="18" r="10" fill="#a5e86c"/></g><circle cx="26" cy="17" r="2.700" fill="#fff"/><circle cx="33" cy="17" r="2.700" fill="#fff"/><circle cx="26.500" cy="17.500" r="1.400" fill="#14233a"/><circle cx="33" cy="17.500" r="1.400" fill="#14233a"/><path d="M26 22.500q3.500 3 7 0" fill="none" stroke="#14233a" stroke-width="1.800" stroke-linecap="round"/><circle cx="32" cy="3" r="1.800" fill="#ff922b"/><circle cx="38" cy="6" r="1.800" fill="#ff922b"/><g fill="#2f7a33"><circle cx="5" cy="36" r="1.600"/><circle cx="13" cy="33" r="1.600"/><circle cx="21" cy="37" r="1.600"/></g></svg>',
  dry: '<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="1.500" y="1.500" width="37" height="37" rx="9" fill="#a8743f"/><rect x="1.500" y="1.500" width="37" height="34" rx="9" fill="#dcb478"/><path d="M2 14l9 3 5-7-2-8M11 17l3 9-6 9M14 26l10 1 4 8M24 27l3-9 11-3M27 18l-6-6 5-10" fill="none" stroke="#8a5a2c" stroke-width="2.200" stroke-linejoin="round" stroke-linecap="round"/><path d="M29 18c3 5 7 8 7 13a7 7 0 0 1-14 0c0-5 4-8 7-13z" fill="#2b8cf5" stroke="#fff" stroke-width="1.800"/></svg>',
  frost: `<svg viewBox="0 0 40 40" aria-hidden="true">${RIME}<path d="M12.500 29L20 9l7.500 20M15 23h10" fill="none" stroke="#0d3352" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  riddle: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M5 12h9q-2.500-7.500 4-8t4 8h9v9q7.500-2.500 8 4t-8 4v7H5v-8q7 1 7-4t-7-4z" fill="#c9640c"/><path d="M5 10h9q-2.500-7.500 4-8t4 8h9v9q7.500-2.500 8 4t-8 4v7H5v-8q7 1 7-4t-7-4z" fill="#ffb03b" stroke="#fff" stroke-width="1.600" stroke-linejoin="round"/></svg>',
  star: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 3l5.200 10.800 11.800 1.600-8.600 8.200 2.100 11.800L20 29.700 9.500 35.400l2.100-11.800L3 15.400l11.800-1.600z" fill="#ffc93c" stroke="#cf9210" stroke-width="1.800" stroke-linejoin="round"/></svg>'
};
/* Aufgaben: Bild, Satz und Zähler */
const GOAL_ART = {block: "2", weed: WEED, seed: SEED, score: "star", dry: "dry", frost: "frost", root: "6", gnome: "9"}, PICTURE = {block: "3", seed: SEED, weed: WEED, dry: "dry", frost: "frost", root: "6", worm: WORM, gnome: "9", riddle: "riddle"}, // PICTURE: die Hindernisse in den Regeln
  frail = l => l === WEED || layersOf(l)?.[0] === l,  LIST = new Set(["start", "ladder"]);
const goalArt = g => g.type === "letter" ? `<span class="pic"><i style="--face:var(--t${tintOf(g.what)})">${g.what}</i></span>` : g.type === "long" ? `<span class="pic long"><i>${g.what}+</i></span>` : LIST.has(g.type) ? `<span class="pic list">${[...g.what].map((l, i) => `<i${g.done?.[i] ? ' class="got"' : ""}>${l}</i>`).join("")}</span>` : `<span class="pic">${g.type === "boom" ? ICON["*"] : THING[GOAL_ART[g.type]]}</span>`;
const openOf = g => LIST.has(g.type) ? [...g.what].filter((_, i) => !g.done?.[i]) : [], goalText = g => T.goal[g.type](g, openOf(g));
const sentence = goals => { if (!goals.length) return ""; const letters = goals.filter(g => g.type === "letter"), t = [...letters.length ? [T.collect(letters.map(g => `${g.need - (g.have || 0)} × ${g.what}`))] : [], ...goals.filter(g => g.type !== "letter").map(g => goalText(LIST.has(g.type) ? g : {...g, need: g.need - (g.have || 0)}))].join(T.then); return `${t[0].toUpperCase()}${t.slice(1)}.`; };
const tintOf = l => { const t = BASE[l]; return t < 2 ? 1 : t < 4 ? 2 : t < 6 ? 3 : 4; };
let have = [], gauge = 0, tide = 0; // So weit sind Aufgaben und Tropfen in der Anzeige. Sie zählen erst, wenn das Eingesammelte ankommt
function showGoals() {
  if (!state.goals) return; have = state.goals.map(g => g.have); gauge = state.fuel;
  $("goals").classList.toggle("tight", state.goals.length > 1 && state.goals.some(g => LIST.has(g.type) && g.what.length > 5) || state.goals.length > 3);
  $("goals").replaceChildren(...state.goals.map(g => { const li = make("li", LIST.has(g.type) ? "listed" : ""); li.innerHTML = `${goalArt(g)}<span></span>`; li.onclick = () => { if (!drag) { say("", sentence([g.have < g.need ? g : {...g, have: 0}])); sayTimer = setTimeout(hint, 4000); } }; return li; })); countGoals();
}
function countGoals() {
  state.goals.forEach((g, i) => {
    const li = $("goals").children[i], left = Math.max(0, g.need - have[i]); if (!li) return; li.lastChild.textContent = LIST.has(g.type) ? "" : left || "✓"; li.setAttribute("aria-label", left ? sentence([{...g, have: have[i]}]) : T.goalDone);
    if (LIST.has(g.type)) li.querySelectorAll(".pic i").forEach((e, n) => e.classList.toggle("got", g.done[n])); li.classList.toggle("done", !left); li.classList.toggle("near", left === 1 && g.need > 1);
  });
  $("fuel").textContent = gauge; $("tank").style.setProperty("--full", Math.min(1, gauge / state.tank)); $("tank").classList.toggle("few", gauge <= 3 && !state.still && playing()); $("tank").setAttribute("aria-label", T.dropsN(gauge)); $("stage").textContent = num(state.stage); $("where").textContent = gardenOf(state.stage);
}
/* Etwas Eingesammeltes fliegt vom Feld cell zu einer Aufgabe oder zur Wolke */
function carry(cell, to, art, wait = 0, landed = () => {}) {
  const own = round, wave = tide, land = () => { if (own === round && wave === tide && state.goals) { landed(); countGoals(); } }; /* Ist das Feld inzwischen zur Ruhe gekommen, ist schon alles gezählt */ if (calm.matches || !to) return land();
  const f = $("field").getBoundingClientRect(), w = f.width / SIZE, b = to.getBoundingClientRect(), e = make("div", "flying dewy"), x = f.left + (cell % SIZE + .5) * w, y = f.top + ((cell / SIZE | 0) + .5) * w, dx = b.left + b.width / 2 - x, dy = b.top + b.height / 2 - y;
  e.innerHTML = art; e.style.cssText = `left:${x - 16}px;top:${y - 16}px`; $("game").append(e);
  e.animate([{transform: "scale(.8)", opacity: 0}, {transform: `translate(${around(-20, 20)}px,-10px) scale(1.5)`, opacity: 1, offset: .3, easing: "ease-in"}, {transform: `translate(${dx}px,${dy}px) scale(.75)`, opacity: 1}], {duration: 620, delay: wait, easing: "ease-out", fill: "backwards"}).onfinish = () => { e.remove(); land(); to.animate([{transform: "none"}, {transform: "scale(1.18)"}, {transform: "none"}], 220); };
}
/* Verteilt auf die Aufgaben, was ein Wort oder Extra gebracht hat. was: Stand vorher, letters: Feld → was dort lag, cells: abgeräumte Felder, hits: getroffene Hindernisse, cold: davon im Eis, wet: gegossene Felder, time: wann das Feld platzt */
function collect(was, {letters, cells, hits, cold, wet, last, time = () => 0}) {
  state.goals.forEach((g, i) => {
    let more = g.have - was[i]; if (more <= 0 || g.type === "seed") return; const li = $("goals").children[i], art = g.type === "dry" ? DROP : goalArt({...g, done: null});
    const from = g.type === "letter" ? cells.filter(c => letters[c] === g.what) : g.type === "dry" ? [...wet] : g.type === "frost" ? [...cold] : g.type === "weed" ? [...hits, ...cells].filter(c => letters[c] === WEED) : hits.filter(c => g.type === "block" ? letters[c] === ICE[0] : g.type === "root" ? letters[c] === ROOTS[0] : g.type === "gnome" && GNOMES.includes(letters[c]));
    if (!from.length) return carry(last, li, LIST.has(g.type) || g.type === "long" ? THING.star : art, time(last), () => { have[i] += more; }); from.length = Math.min(from.length, more, 8);
    from.forEach((c, n) => { const part = n < from.length - 1 ? 1 : more; more -= part; carry(c, li, art, time(c), () => { have[i] += part; chime(12 + n); }); });
  });
}
function place(tile, cell, ms = 0) {
  tile.style.setProperty("--t", `${ms}ms`); tile.style.setProperty("--c", (cell % SIZE + SIZE) % SIZE); tile.style.setProperty("--r", Math.floor(cell / SIZE));
}
function makeTile(letter) { const tile = tileOf(letter, Rules.VALUES[letter]); $("field").append(tile); return tile; }
/* Zeichnet einen Stein: Buchstabe mit Wert, Extra oder Hindernis */
function tileOf(letter, value) {
  const thing = letter in ICON ? ICON[letter] : THING[letter], tile = make("div", thing ? `tile ${letter in ICON ? "extra" : "thing"}` : `tile v${tintOf(letter)}`), face = make("i"); tile.kind = letter;
  if (thing) face.innerHTML = thing; else face.append(letter, make("small", "", value)); tile.append(face); return tile;
}
let shownScore = 0, scoreRun = 0;
function countUp(to) {
  cancelAnimationFrame(scoreRun); const from = shownScore, start = performance.now(), write = n => { shownScore = n; $("score").textContent = num(n); }; if (calm.matches || to <= from || $("game").hidden) return write(to);
  const step = now => { const p = Math.min(1, (now - start) / 600); write(Math.round(from + (to - from) * (1 - (1 - p) ** 3))); if (p < 1) scoreRun = requestAnimationFrame(step); }; scoreRun = requestAnimationFrame(step);
}
function stats() {
  countUp(Math.floor(state.score)); if (state.goals) countGoals(); $("goal").textContent = ` / ${num(state.goal)}`; $("count").textContent = num(state.count); $("plate").style.setProperty("--part", Math.min(1, state.score / state.goal) || 0); renderRace();
  const {longest, best} = state, chip = (tag, l) => { const e = document.createElement(tag), b = document.createElement("b"); b.textContent = l.points; e.append(l.word, b); return e; };
  $("records").hidden = !longest && !solo; $("records").classList.toggle("same", longest?.n === best?.n); if (!longest) { $("longest").textContent = "–"; $("longest").style.setProperty("--n", 1); $("longest-points").textContent = $("best").textContent = $("best-points").textContent = ""; }
  if (longest) for (const [id, l] of [["longest", longest], ["best", best]]) {
    if (id === "longest" && solo && lively && $(id).textContent !== l.word && !calm.matches) $(id).animate([{transform: "none"}, {transform: "scale(1.18)"}, {transform: "none"}], {duration: 460, delay: 300, easing: "ease-out"});
    $(id).textContent = l.word; $(id).style.setProperty("--n", l.word.length); $(`${id}-points`).textContent = l.points;
  }
  const rest = state.last.filter(l => l.n !== longest?.n && l.n !== best?.n).slice(0, 10); if (solo && best && best.n !== longest.n) rest.unshift(best);
  $("last").replaceChildren(...rest.flatMap(l => { const e = chip("li", l); if (l === best) { e.className = "best"; e.setAttribute("aria-label", T.bestLabel(l)); } return [e, " "]; })); // Leerzeichen für den Blocksatz
}
/* Eis auf einem Buchstaben: kommt mit dem Frostwichtel und schmilzt, wenn der Buchstabe in einem Wort vorkommt. tile.cold merkt es sich. */
function freeze(tile, show = false) {
  if (tile.cold) return; tile.cold = true; const e = make("span", "rime"); e.innerHTML = `<svg viewBox="0 0 40 40" aria-hidden="true"><g class="hoar">${RIME}</g><g class="sheer">${GLASS}</g></svg>`; tile.firstChild.append(e); if (!show) return;
  sound.freeze(); const [x, y] = spotOf(tile); spray(x, y, 9, ["#fff", "#c9ecff"], {speed: 3, size: .11, life: 700, kinds: ["flake", "dot"]}); if (!calm.matches) e.animate([{transform: "scale(.9,0)", opacity: .4}, {transform: "scale(1,1.06)", opacity: 1, offset: .75}, {transform: "none"}], {duration: 480, easing: "ease-out"});
}
function melt(tile, delay = 0) {
  if (!tile?.cold) return; tile.cold = false; const e = tile.querySelector(".rime"), own = round;
  setTimeout(() => { if (own !== round) return e.remove(); const [x, y] = spotOf(tile); sound.thaw(); spray(x, y, 12, DUST.ice, {speed: 4.500, size: .11, life: 700, kinds: ["strip", "drop", "twinkle"]}); if (calm.matches) return e.remove(); e.animate([{transform: "none"}, {transform: "scale(1.3) rotate(5deg)", opacity: 0}], {duration: 240, easing: "ease-out", fill: "forwards"}).onfinish = () => e.remove(); }, calm.matches ? 0 : delay);
}
/* Trockene Erde liegt unter den Buchstaben. Ist sie gegossen, wird sie zu normalem Boden. */
function soak(cells, time) {
  const own = round; cells.forEach(c => setTimeout(() => { const e = $("ground").querySelector(`[data-c="${c}"]`); if (own !== round || !e) return; delete e.dataset.c; e.classList.add("wet"); setTimeout(() => e.remove(), 500); sound.soak(); spray(c % SIZE + .5, (c / SIZE | 0) + .5, 7, ["#2b8cf5", "#8fd2f7"], {speed: 3.500, size: .1, life: 600, kinds: ["drop"]}); }, calm.matches ? 0 : time(c)));
}
/* Sind alle Wurzeln weg, welken die Ranken */
const wither = (list, start) => list.forEach((t, i) => crack(t, true, start + i * 45));
const lies = cell => { const t = tiles[cell]; return !!t && t.at === cell && !t.lock && !t.fall; };
function clearField() { dim(); round++; moving = 0; chosen = ""; wish = null; $("board").classList.remove("aim"); holds = Array(SIZE).fill(0); armed.clear(); jumps = []; [...tiles, ...queue].forEach(t => t?.remove()); tiles = []; queue = []; busy = frozen = true; streak = 0; clearBits(); document.querySelectorAll(".cheer,.plus,.flying").forEach(e => e.remove()); }
/* moves: {from, to}. Ordnet die Steine sofort neu, gefallen wird erst nach release. Der unterste neue Stein einer Spalte ist der, der schon über dem Feld wartet,
   die übrigen bleiben unsichtbar, bis sie an der Reihe sind. */
function shift(moves) {
  const next = [], hide = (t, col) => { t.at = -1; place(t, col - 3 * SIZE); return t; };
  for (const m of moves) {
    const col = m.to % SIZE;
    if (m.from >= 0) next[m.to] = tiles[m.from];
    else if (m.from === col - SIZE && queue[col]) { // Den Buchstaben sieht man noch nicht, er steht erst jetzt fest
      const t = next[m.to] = queue[col], as = makeTile(state.cells[m.to]); queue[col] = null; as.remove();
      t.className = as.className; t.kind = as.kind; t.firstChild.replaceChildren(...as.firstChild.childNodes); t.removeAttribute("aria-hidden"); if (state.goals) hide(t, col);
    }
    else { const t = next[m.to] = hide(makeTile(state.cells[m.to]), col); t.grow = m.grow; }
  }
  if (!state.still) for (let col = 0; col < SIZE; col++) if (!queue[col]) { queue[col] = hide(makeTile(state.next[col]), col); queue[col].setAttribute("aria-hidden", "true"); }
  tiles = next; showHay(); if (playing()) for (const c of state.fuse || []) if (tiles[c]) { armed.add(tiles[c]); tiles[c].classList.add("armed"); } // Diese Extras brennen schon und zünden, sobald alles liegt
}
/* Der Boden unter den Steinen. In Leveln zeigt er die Form des Felds. */
function layGround() {
  const {cells, goals, dry} = state, used = [...cells.keys()].filter(c => cells[c] !== HOLE).map(c => c % SIZE); $("board").classList.toggle("shaped", !!goals); $("ground").innerHTML = groundArt(SIZE, cells, dry, !!goals);
  $("board").classList.toggle("dusty", !!dry?.length); $("field").style.translate = `${(SIZE - 1 - Math.min(...used) - Math.max(...used)) * 50 / SIZE}% 0`; // Schmale Formen stehen in der Mitte
}
/* shaped: mit Rand und Fläche in der Form des Felds, sonst nur die Mulden und die trockene Erde */
function groundArt(size, cells, dry = [], shaped = false) {
  const all = [...cells.keys()].filter(c => cells[c] !== HOLE), on = (r, c) => r >= 0 && c >= 0 && r < size && c < size && cells[r * size + c] !== HOLE;
  const plate = (c, by, radius) => {
    const r = c / size | 0, k = c % size, [n, e, s, w] = [on(r - 1, k), on(r, k + 1), on(r + 1, k), on(r, k - 1)], a = r - by, b = k + 1 + by, d = r + 1 + by, f = k - by, q = (x, y) => x || y ? 0 : radius, [nw, ne, se, sw] = [q(n, w), q(n, e), q(s, e), q(s, w)];
    return `M${f + nw} ${a}H${b - ne}Q${b} ${a} ${b} ${a + ne}V${d - se}Q${b} ${d} ${b - se} ${d}H${f + sw}Q${f} ${d} ${f} ${d - sw}V${a + nw}Q${f} ${a} ${f + nw} ${a}z`;
  };
  return (shaped ? `<defs><linearGradient id="gr" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${size}"><stop style="stop-color:var(--b1)"/><stop offset="1" style="stop-color:var(--b2)"/></linearGradient></defs><path class="rim" d="${all.map(c => plate(c, .1, .34)).join("")}"/><path class="floor" d="${all.map(c => plate(c, .05, .3)).join("")}"/>` : "") + `<path class="dent" d="${all.map(c => { const x = c % size + .07, y = (c / size | 0) + .07; return `M${x + .22} ${y}h.42q.22 0 .22.22v.42q0 .22-.22.22h-.42q-.22 0-.22-.22v-.42q0-.22.22-.22z`; }).join("")}"/>` + dry.map(c => `<g class="arid" data-c="${c}" transform="translate(${c % size} ${c / size | 0}) scale(${c % 2 ? -1 : 1} ${c / size & 1 ? -1 : 1}) translate(${c % 2 ? -1 : 0} ${c / size & 1 ? -1 : 0})"><rect width="1" height="1" rx=".2"/><path d="M0 .3L.3 .36.4 0M.3 .36L.36 .7 .1 1M.36 .7L.7 .66 .8 1M.7 .66L.74 .4 1 .3M.74 .4L.6 .2 .72 0"/></g>`).join("");
}
/* Hält Spalten an, bis alles in ihnen geplatzt ist. Erst wenn die letzte Sperre weg ist, fällt die Spalte. */
const columns = cells => [...new Set(cells.map(c => c % SIZE))], topRow = col => { let n = 0; while (n < SIZE && state.cells[n * SIZE + col] === HOLE) n++; return n; }; // Oberste Zeile, die zum Feld gehört
function hold(cols) { dim(); busy = true; moving++; for (const c of cols) holds[c]++; }
function release(cols) { moving--; drop(cols.filter(c => !--holds[c])); rest(); }
/* Je weiter der Weg, desto länger der Fall. */
function drop(cols) {
  const own = round, falling = cols.map(col => Array.from({length: SIZE}, (_, r) => r * SIZE + col).filter(c => tiles[c] && tiles[c].at !== c)).filter(l => l.length);
  for (const cells of falling) {
    const col = cells[0] % SIZE, top = topRow(col), fresh = cells.filter(c => tiles[c].at < 0 && !tiles[c].grow), n = fresh.length; if (!n) continue;
    fresh.forEach((c, i) => { tiles[c].at = (i - n + top) * SIZE + col; place(tiles[c], tiles[c].at); if (top && !calm.matches) tiles[c].firstChild.animate([{opacity: 0}, {opacity: 1}], 170 + 45 * n); }); // Beginnt das Feld weiter unten, tauchen sie aus dem Himmel auf
    if (queue[col]) place(queue[col], col - (n + 1) * SIZE); // Der nächste Stein rückt mit nach
  }
  if (falling.length) $("field").offsetWidth;
  for (const cells of falling) {
    const id = ++falls, own2 = cells.map(c => tiles[c]), col = cells[0] % SIZE, n = cells.filter(c => tiles[c].at < topRow(col) * SIZE && !tiles[c].grow).length; let longest = 0; moving++;
    if (n && queue[col]) place(queue[col], col - SIZE, 170 + 45 * n);
    for (const c of cells) {
      const t = tiles[c]; t.fall = id;
      if (t.grow) { t.grow = false; t.at = c; place(t, c); longest = Math.max(longest, 260); if (!calm.matches) t.firstChild.animate([{transform: "translateY(45%) scale(0)"}, {transform: "translateY(-6%) scale(1.12)", offset: .7}, {transform: "none"}], {duration: 260, easing: "ease-out"}); continue; } // Unter Eis fällt nichts nach, dort wächst es aus dem Boden
      const ms = 170 + 45 * Math.floor((c - t.at) / SIZE); longest = Math.max(longest, ms); place(t, c, ms); t.at = c;
    }
    pause(longest).then(() => { if (own !== round) return; for (const t of own2) if (t.fall === id) t.fall = 0; moving--; rest(); });
  }
}
/* Was sich auf dem Feld verwandelt hat, sieht man erst, wenn es liegt: Samen blühen auf, Unkraut breitet sich aus, Raupen werden zu Schmetterlingen, Wichtel springen, Buchstaben frieren ein oder tauen auf. */
let jumps = []; // Sprünge der Wichtel, die noch zu zeigen sind: {from, to}
function polish() {
  if (!state?.goals) return; const waiting = jumps.filter(j => !lies(j.from) || !lies(j.to)), later = new Set(waiting.flatMap(j => [j.from, j.to])), landing = jumps.filter(j => !waiting.includes(j)); jumps = waiting;
  tiles.forEach((t, c) => {
    if (!lies(c) || later.has(c)) return; const now = state.cells[c]; if (t.kind !== now) change(t, c, now, landing.find(j => j.to === c)); if (Rules.isCold(state, c)) freeze(tiles[c], true); else melt(tiles[c]);
  });
}
function change(t, c, now, jump) {
  const next = makeTile(now); next.at = c; place(next, c); tiles[c] = next; t.remove();
  if (now === BLOOM) { spray(c % SIZE + .5, (c / SIZE | 0) + .5, 16, ["#ff6b9d", "#ffb3cf", "#ffd23c"], {speed: 4.500, size: .1, life: 800}); chime(9); chime(14, .1); const i = state.goals.findIndex(g => g.type === "seed"); if (i >= 0) carry(c, $("goals").children[i], THING[BLOOM], 180, () => { have[i] = Math.min(state.goals[i].have, have[i] + 1); }); }
  if (now === WEED) { sound.weed(); countGoals(); }
  if (t.kind === WORM) { sound.flit(); for (let i = 0; i < 5; i++) bit("moth", c % SIZE + .5, (c / SIZE | 0) + .4, ["#ff922b", "#ffc91f", "#ff6b9d", "#1fb6dd", "#a05bff"][i], {vx: around(-2.500, 2.500), vy: around(-3.500, -1.500), g: -.6, drag: .8, size: around(.16, .26), life: around(1300, 2000), turn: around(-.5, .5), spin: around(-.6, .6)}); sparks(c); }
  if (jump && GNOMES.includes(now)) { sound.hop(); if (!calm.matches) { next.style.zIndex = 3; const x = (jump.from % SIZE - c % SIZE) * 100, y = ((jump.from / SIZE | 0) - (c / SIZE | 0)) * 100; next.firstChild.animate([{transform: `translate(${x}%,${y}%)`}, {transform: `translate(${x / 2}%,${y / 2 - 90}%) scale(1.25) rotate(${x > 0 ? -14 : 14}deg)`, offset: .5}, {transform: "none", offset: .86}, {transform: "scale(1.12,.85)", offset: .93}, {transform: "none"}], {duration: 520, easing: "ease-in-out"}).onfinish = () => { next.style.zIndex = ""; }; } return; }
  if (!calm.matches) next.firstChild.animate([{transform: "scale(0) rotate(-40deg)"}, {transform: "scale(1.2) rotate(8deg)", offset: .7}, {transform: "none"}], {duration: 360, easing: "ease-out"});
}
/* Nach jeder Bewegung: wartende Extras zünden, und wenn alles liegt, aufräumen */
function rest() {
  polish(); if (drag) return;
  if (!playing()) armed.clear();
  for (const t of [...armed]) ignite(t);
  if (wish) { const {tile, kind} = wish, cell = tiles.indexOf(tile); if (cell < 0 || !playing()) wish = null; else if (lies(cell)) { wish = null; insert(cell, kind); } }
  if (busy && !moving) settle();
}
/* Der Stein in der Mitte eines toten Flecks dreht sich um, auf der Rückseite ist die kleine Bombe. */
async function turn(cell, kind = Rules.MINI) {
  const old = tiles[cell], own = round, cols = [cell % SIZE], flip = "perspective(400px) rotateY("; old.lock = true; hold(cols);
  if (!calm.matches) await old.firstChild.animate([{transform: `${flip}0deg)`}, {transform: `${flip}90deg)`}], {duration: 230, fill: "forwards", easing: "ease-in"}).finished;
  else await pause(0);
  if (own !== round) return;
  sound.pop(5); const tile = makeTile(kind); tile.at = old.at; tile.lock = true; place(tile, old.at); tiles[tiles.indexOf(old)] = tile; old.remove();
  if (!calm.matches) await tile.firstChild.animate([{transform: `${flip}-90deg)`}, {transform: `${flip}0deg)`}], {duration: 260, easing: "ease-out"}).finished;
  if (own !== round) return;
  tile.lock = false; release(cols);
}
function deal() {
  clearField(); layGround(); shift(state.cells.map((_, to) => ({from: -Infinity, to})).filter(m => state.cells[m.to] !== HOLE && state.cells[m.to] !== EMPTY)); tiles.forEach((t, c) => { if (Rules.isCold(state, c)) freeze(t); }); const cols = [...Array(SIZE).keys()].filter(col => topRow(col) < SIZE); hold(cols); release(cols);
}
function settle() {
  showHay();
  const swapped = playing() ? Rules.offer(lex, state) : []; if (swapped.length) { save(); frozen = false; say("", T.newLetters); for (const c of swapped) turn(c, state.cells[c]); return; } // Danach ist settle noch einmal dran
  const dead = playing() ? Rules.mend(lex, state) : -1;
  if (dead >= 0) { save(); frozen = false; turn(dead); return; } // Danach ist settle noch einmal dran
  if (Rules.due(state)) return outro();
  const on = playing(); if (!on && chosen) equip(""); if (state.goals) { tide++; have = state.goals.map(g => g.have); gauge = state.fuel; countGoals(); } if (solo && !on) return finale();
  $("over").hidden = on && (state.cells.some(Rules.isExtra) || !!Rules.findWord(list, state.cells)); // Ein Extra ist immer noch ein Zug
  $("shuffle").hidden = !on; if (chosen) $("over").hidden = true;
  $("over-text").textContent = on ? T.noWord : Rules.won(state) ? homeText() : T.timeUp;
  if (frozen) freeAt = performance.now();
  busy = frozen = false; tip = easy = null; idle();
}
/* Nach der eingestellten Zeit ohne Eingabe hüpft ein kurzes Wort dreimal schnell hintereinander. Dann ist wieder so lange Ruhe wie eingestellt, und es kommt ein um einen Buchstaben längeres,
   solange es eins gibt, das gerade verläuft oder nur einmal abknickt. */
let leaps = 0; // So oft ist der aktuelle Tipp schon gehüpft
function wake() { leaps = 0; clearTimeout(idleTimer); hops.forEach(h => h.cancel()); hops = []; }
function idle() { wake(); if (state?.lens && playing() && !busy) return magnify(); if (settings.tips && playing() && !chosen && $("over").hidden) idleTimer = setTimeout(nudge, settings.wait * 1000); }
/* Am liebsten gerade Wörter, rückwärts kommt keins vor. Math.random, weil der Tipp den gemeinsamen Zufall des Spiels nicht verändern darf. */
function pickTip(length) {
  const prefer = (paths, test) => { const some = paths.filter(test); return some.length ? some : paths; };
  const fits = prefer(easy.filter(p => p.length === length), p => p.every((c, i) => i < 2 || c - p[i - 1] === p[1] - p[0]));
  return fits[Math.floor(Math.random() * fits.length)];
}
/* Im Rätsel hüpft erst nach einigen Versuchen etwas, und zwar der nächste Zug der Lösung, solange man auf ihrem Weg ist. */
function clue() {
  const plan = planNow(); if (way.tries < 2 || !plan.way) return null; const dry = Rules.create(lex, 0, {solo: true, plan}), same = () => dry.cells.every((l, c) => l === state.cells[c]);
  for (const move of plan.way) { if (same()) return move; if (move.length < 2) Rules.trigger(lex, dry, move[0]); else Rules.play(lex, dry, move); } return null;
}
function nudge() {
  if (busy || drag || !playing() || document.querySelector("dialog[open]")) return;
  if (!leaps) {
    if (!easy?.length) easy = Rules.readable(lex.tips, state.cells).filter(p => p.length >= Rules.MIN_LENGTH);
    const unused = easy.filter(p => !Rules.isRecent(state, p.map(c => state.cells[c]))); if (unused.length) easy = unused; // Lieber ein neues Wort zeigen
    if (state.goals && easy.length) { const rate = p => Rules.promise(state, p) - (p.length > 5 ? .1 : 0); tip = easy.reduce((a, b) => rate(b) > rate(a) ? b : a); }
    else tip = tip && pickTip(tip.length + 1) || pickTip(LEVELS[Rules.LEVEL].tip) || pickTip(LEVELS[Rules.LEVEL].tip + 1) || pickTip(5) || pickTip(4) || Rules.findWord(list, state.cells, Math.max(4, Rules.MIN_LENGTH), true) || Rules.findWord(list, state.cells, Rules.MIN_LENGTH, true) || [];
    if (state.still) tip = clue() || []; easy = easy.filter(p => p !== tip); // Jedes Wort nur einmal zeigen, solange es andere gibt
  }
  if (!tip.length) { tip = null; return; }
  const frames = calm.matches ? [{opacity: 1}, {opacity: .45}, {opacity: 1}] : [{transform: "none"}, {transform: "translateY(-26%)", offset: .42}, {transform: "translateY(4%)", offset: .82}, {transform: "none"}];
  hops = tip.map((c, i) => tiles[c].firstChild.animate(frames, {duration: 420, delay: i * 120, easing: "ease-in-out"})); // Der nächste springt los, kurz bevor der vorige oben ist
  leaps = (leaps + 1) % 3; idleTimer = setTimeout(nudge, tip.length * 120 + 300 + (leaps ? 200 : settings.wait * 1000));
}
