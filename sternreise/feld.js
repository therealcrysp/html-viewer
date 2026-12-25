"use strict";
/* Das Feld auf dem Bildschirm: Steine, Aufgaben, Fallen und Tipps */
/* Der Spielstand ist nach einem Zug sofort fertig, die Anzeige zieht Schritt für Schritt nach. busy gilt, bis alles liegt.
   Ein Zug, der währenddessen kommt, wartet in queued und beschleunigt den Rest. round zählt die Felder, damit alte Animationen nicht in ein neues greifen. */
let SIZE, Rules, state, settings, tiles = [], drag = null, chosen = -1, busy = true, queued = null, round = 0, shown = 0, sayTimer, idleTimer, hops = [];
let solo = false, trail = false; // solo: Das Einzelspiel liegt auf dem Feld. trail: Es ist ein Level des Wegs
const pace = () => (queued ? .5 : 1) * (state?.wild && heat > 3 ? .75 : 1), beat = ms => pause(ms * pace());

/* Der Host stellt sie vor dem Rennen ein, sie gelten für alle. */
const YES_NO = [[true, T.yes], [false, T.no]], SETTINGS = "steinrennen-einstellungen";
const OPTIONS = {
  minutes: {label: T.minutesLabel, values: [[1, "1"], [3, "3"], [5, "5"], [10, "10"]], start: 5},
  goal: {label: T.goalLabel, values: [300, 500, 1000, 2000].map(n => [n, num(n)]), start: 1000},
  level: {label: T.levelLabel, values: Object.entries(T.levels), start: "mittel"},
  size: {label: T.sizeLabel, values: [[6, "6 × 6"], [7, "7 × 7"], [8, "8 × 8"]], start: 8},
  extras: {label: T.extras, values: YES_NO, start: true},
  tips: {label: T.tips, values: YES_NO, start: true},
  wait: {label: T.waitLabel, values: [5, 10, 20].map(n => [n, T.seconds(n)]), start: 10}
};
function useSize(size, level) {
  SIZE = size; Rules = createRules(size, level); $("board").style.setProperty("--s", size);
  $("board").setAttribute("aria-label", T.fieldLabel(size));
}
function say(text = "", info = "", kind = "") {
  clearTimeout(sayTimer); $("gain").textContent = text; $("info").textContent = info;
  $("gain").style.setProperty("--n", Math.max(text.length, 1)); $("say").className = kind;
}
const hint = () => trail ? say("", state.count ? "" : state.still ? T.riddleTask(state.fuel) : `${sentence(state.goals)}.`) : say("", state.count ? "" : T.hint(solo && state.goal));

/* Jede Farbe hat ihre eigene Form, so sind die Steine auch ohne Farben zu unterscheiden. */
const SHAPES = {
  a: "M20 33C10 26 5 20 5 13.500A7.500 7.500 0 0 1 20 10a7.500 7.500 0 0 1 15 3.500C35 20 30 26 20 33z", b: "M20 4L35 19 20 34 5 19z", c: "M13 5h14l8 8v13l-8 8H13l-8-8V13z",
  d: "M20 3.500l4.700 10.200 11.100 1.300-8.200 7.600 2.200 11L20 28.100 10.200 33.600l2.200-11L4.200 15l11.100-1.300z", e: "M20 6l15 25H5z", f: "M20 4a15 15 0 1 0 .01 0z", g: "M20 3c5 8 11.500 13 11.500 19.500a11.500 11.500 0 0 1-23 0C8.500 16 15 11 20 3z"
};
const RINGED = '<svg viewBox="0 0 40 40" aria-hidden="true"><path class="ring" transform="rotate(-18 20 20)" d="M2.500 20a17.500 5.500 0 0 1 35 0"/><circle class="edge" cx="20" cy="22" r="13.500"/><circle class="face" cx="20" cy="19.500" r="13.500"/><path class="band" d="M7.500 15q12 4 25-1M6.700 21.500q13 5 26.500-1M10.500 28.500q9 3 18.500-.500"/><path class="ring" transform="rotate(-18 20 20)" d="M2.500 20a17.500 5.500 0 0 0 35 0"/><path class="shine" d="M11 14q2.500-4.500 7-5"/></svg>';
const gemArt = l => l === "f" ? RINGED : `<svg viewBox="0 0 40 40" aria-hidden="true"><path class="edge" transform="translate(0 3)" d="${SHAPES[l]}"/><path class="face" d="${SHAPES[l]}"/><path class="glow" transform="translate(8.400 ${l === "e" ? 10 : 8}) scale(.58)" d="${SHAPES[l]}"/><path class="facet" transform="translate(8.400 ${l === "e" ? 10 : 8}) scale(.58)" d="${SHAPES[l]}"/><path class="shine" d="${{a: "M10 12q1-3 4-3", b: "M12 17l6-6", c: "M10 16v-1.500l4.500-4.500h2", d: "M17 14l3-6", e: "M14 21l4-7", g: "M14 21q1-4 4-8"}[l]}"/></svg>`;
const NAME = T.names;
const ROCKET = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 1c6 4 8 8 8 13v12c0 5-2 9-8 13-6-4-8-8-8-13V14c0-5 2-9 8-13z" fill="#8fa3bd"/><path d="M20 .5c5.500 3.500 8 7.500 8 12.500H12c0-5 2.500-9 8-12.500zM20 39.500c5.500-3.500 8-7.500 8-12.500H12c0 5 2.500 9 8 12.500z" fill="#ff4757"/><path d="M12 13h16v14H12z" fill="#f2f7fd"/><path d="M12 13l-6 7 6 7zM28 13l6 7-6 7z" fill="#ffd23c"/><path d="M15.500 17.500L20 13.500l4.500 4M15.500 22.500l4.500 4 4.500-4" fill="none" stroke="#1f45c4" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 13v14M28 13v14" stroke="#14233a" stroke-opacity=".25"/></svg>';
const ICON = {
  "-": ROCKET, "|": ROCKET,
  "%": '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M2 3l30 13-15 16z" fill="#ff6bd0"/><path d="M8 10l22 8-11 12z" fill="#ffe45c"/><circle cx="26" cy="26" r="12" fill="#0a7f8a"/><circle cx="26" cy="25" r="11" fill="#2ee0d0"/><circle cx="22.500" cy="24" r="2.300" fill="#0b3b5c"/><circle cx="30.500" cy="24" r="2.300" fill="#0b3b5c"/><path d="M23.500 29.500q3 2.500 6 0" fill="none" stroke="#0b3b5c" stroke-width="1.800" stroke-linecap="round"/><path d="M18 20q2-4 6-5" fill="none" stroke="#fff" stroke-width="2.400" stroke-linecap="round"/></svg>',
  x: '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18.500" fill="#fff"/><circle cx="20" cy="20" r="16.500" fill="#2a1263"/><path d="M9 9l22 22M31 9L9 31" stroke="#ff3da5" stroke-width="8" stroke-linecap="round"/><path d="M10 10l20 20M30 10L10 30" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>',
  "$": '<svg viewBox="0 0 40 40" aria-hidden="true"><polygon points="20.0,1.0 23.3,12.1 30.6,9.4 27.9,16.7 39.0,20.0 27.9,23.3 30.6,30.6 23.3,27.9 20.0,39.0 16.7,27.9 9.4,30.6 12.1,23.3 1.0,20.0 12.1,16.7 9.4,9.4 16.7,12.1" fill="#fff" stroke="#7b2bff" stroke-width="2.200" stroke-linejoin="round"/><circle cx="20" cy="20" r="8.500" fill="#ff3da5"/><circle cx="20" cy="20" r="5" fill="#ffe45c"/><circle cx="18.500" cy="18.500" r="1.800" fill="#fff"/></svg>',
  "*": '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M25 11q3-7 9-5" fill="none" stroke="#d99a55" stroke-width="3.500" stroke-linecap="round"/><circle cx="35" cy="6" r="4" fill="#ffb52e"/><circle cx="35" cy="6" r="1.800" fill="#fff3b0"/><circle cx="18" cy="23" r="14.500" fill="#7f8fb0"/><circle cx="18" cy="23" r="12.800" fill="#1b2438"/><path d="M9.500 21q1-6 6.500-7.500" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/></svg>',
  "@": `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18" fill="#fff"/>${["#ff4757", "#ff8b2b", "#ffd23c", "#3ccb5a", "#2e8fff", "#b06bff"].map((c, i) => `<path d="M20 20V4a16 16 0 0 1 13.860 8z" transform="rotate(${i * 60} 20 20)" fill="${c}"/>`).join("")}<circle cx="20" cy="20" r="6.500" fill="#fff"/><path d="M9.500 15q2.500-5.500 8-7" fill="none" stroke="#fff" stroke-width="2.600" stroke-linecap="round" opacity=".8"/></svg>`
};
/* Was es nur in den Leveln gibt */
const slab = (face, edge, more) => `<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="2" y="4" width="36" height="35" rx="8" fill="${edge}"/><rect x="2" y="1.500" width="36" height="34" rx="8" fill="${face}"/><path d="M8 6h20" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".55"/>${more}</svg>`;
const twinkle = (x, y, r) => `M${x} ${y - r}Q${x + r * .14} ${y - r * .14} ${x + r} ${y}Q${x + r * .14} ${y + r * .14} ${x} ${y + r}Q${x - r * .14} ${y + r * .14} ${x - r} ${y}Q${x - r * .14} ${y - r * .14} ${x} ${y - r}z`; // Stern mit vier Zacken
const engine = more => `<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="2" y="4" width="36" height="35" rx="10" fill="#33415f"/><rect x="2" y="1.500" width="36" height="35" rx="10" fill="#8494b8"/><circle cx="20" cy="19" r="12" fill="#1d2740"/><circle cx="20" cy="19" r="9" fill="#2ee0d0"/><circle cx="20" cy="19" r="5" fill="#e9ffff"/><path d="M21.500 11.500l-6 8.500h4l-1.500 6.500 6.500-9h-4z" fill="#0a7f8a"/>${more}</svg>`; // Generator
/* Frostling: Er hat so viele Eiszacken auf dem Kopf wie Leben */
const imp = lives => `<svg viewBox="0 0 40 40" aria-hidden="true">${[[20, 0], [10.500, 3.500], [29.500, 3.500]].slice(0, lives).map(([x, y]) => `<path d="M${x - 4.500} ${y + 13}L${x} ${y}l4.500 ${13}z" fill="#e8fbff" stroke="#3d8fd1" stroke-width="1.500" stroke-linejoin="round"/>`).join("")}<path d="M4 25c0-9 7-15 16-15s16 6 16 15-5 14-16 14S4 34 4 25z" fill="#3d8fd1"/><path d="M4 23.500c0-8.500 7-14 16-14s16 5.500 16 14S31 36.500 20 36.500 4 32 4 23.500z" fill="#8fdcff"/><path d="M9 19q2.500-5 8-6" fill="none" stroke="#fff" stroke-width="2.600" stroke-linecap="round"/><path d="M9.500 17.500l7 3M30.500 17.500l-7 3" stroke="#14406b" stroke-width="2.400" stroke-linecap="round"/><circle cx="14" cy="23" r="3.200" fill="#fff"/><circle cx="26" cy="23" r="3.200" fill="#fff"/><circle cx="14.700" cy="23.300" r="1.700" fill="#14406b"/><circle cx="25.300" cy="23.300" r="1.700" fill="#14406b"/><path d="M13 29.500q7 4.500 14 0z" fill="#14406b" stroke="#14406b" stroke-width="1.600" stroke-linejoin="round"/><path d="M16.500 30.300l1.500 2 1.500-1.700" fill="#fff"/></svg>`;
const ICE = '<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="1.500" y="1.500" width="37" height="37" rx="9" fill="#bfeaff" fill-opacity=".46" stroke="#f2fcff" stroke-width="2.200"/><path d="M6 14V9q0-3 3-3h7M34 27v5q0 2.500-2.500 2.500H26" fill="none" stroke="#fff" stroke-width="2.600" stroke-linecap="round"/><path d="M29 4l-5 8 4 4-6 7M8 35l6-6-2-5" fill="none" stroke="#fff" stroke-width="1.500" stroke-linecap="round" stroke-linejoin="round" opacity=".85"/></svg>';
const THING = {
  "1": slab("#bfaee6", "#6f5c9e", '<path d="M21 2l-4 9 6 6-5 8 4 10M17 11L7 15M23 17l12-3M18 25L6 29M20 27l12 5" fill="none" stroke="#4c3b78" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"/>'),
  "2": slab("#9a86cf", "#4d3b80", '<path d="M3 18h34M14 18V3M26 18v17M13 35V19" fill="none" stroke="#4d3b80" stroke-width="2.200" opacity=".75"/><path d="M26 6l4 5-3 4" fill="none" stroke="#4d3b80" stroke-width="2" stroke-linecap="round"/>'),
  "3": slab("#8ea6d6", "#2b3b63", '<rect x="7" y="6.500" width="26" height="24" rx="5" fill="#5d76ad"/><path d="M12 25L25 11M19 27L30 15" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".35"/><g fill="#eaf1ff" stroke="#2b3b63" stroke-width="1"><circle cx="7" cy="7" r="2.600"/><circle cx="33" cy="7" r="2.600"/><circle cx="7" cy="30" r="2.600"/><circle cx="33" cy="30" r="2.600"/></g>'),
  s: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M4 21C2 9 11 3 20 3s18 6 16 18c3 5 1 14-5 13-3 5-8 4-10 1-3 4-9 4-11-1-7 1-9-8-6-13z" fill="#5d9412"/><path d="M5 19C4 9 12 2.500 20 2.500S36 9 35 19c2 5 0 11-5 10-2 4-7 4-10 1-3 3-8 3-10-1-5 1-7-5-5-10z" fill="#b4ee35"/><path d="M10 12q3-5 8-5.500" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".8"/><circle cx="14" cy="17" r="4.500" fill="#fff"/><circle cx="26" cy="17" r="4.500" fill="#fff"/><circle cx="15" cy="18" r="2.200" fill="#23380a"/><circle cx="25" cy="18" r="2.200" fill="#23380a"/><path d="M15 24.500q5 4 10 0" fill="none" stroke="#23380a" stroke-width="2.200" stroke-linecap="round"/></svg>',
  "&": '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M8 31l-4 7h10zM32 31l4 7H26z" fill="#ff7a1f"/><path d="M20 1c10 0 15 8 15 18 0 9-4 16-15 16S5 28 5 19C5 9 10 1 20 1z" fill="#8c9cc7"/><path d="M20 1c10 0 15 8 15 17 0 8-4 15-15 15S5 26 5 18C5 9 10 1 20 1z" fill="#fff"/><circle cx="20" cy="17" r="10.500" fill="#1d3f8f"/><circle cx="20" cy="18.500" r="7" fill="#ffd9b0"/><path d="M13 17q1-6 7-6t7 6q-7-3-14 0z" fill="#8a4b1f"/><circle cx="17.300" cy="19.500" r="1.400" fill="#1a0a45"/><circle cx="22.700" cy="19.500" r="1.400" fill="#1a0a45"/><path d="M17.500 22.500q2.500 2 5 0" fill="none" stroke="#1a0a45" stroke-width="1.300" stroke-linecap="round"/><path d="M12.500 13q1.500-4 5-5" fill="none" stroke="#fff" stroke-width="2.200" stroke-linecap="round" opacity=".85"/></svg>',
  "=": '<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="1.500" y="1.500" width="37" height="37" rx="7" fill="#0f8fc4" fill-opacity=".5" stroke="#7ff3ff" stroke-width="2.200"/><path d="M20 7l11 6.500v13L20 33 9 26.500v-13z" fill="#7ff3ff" fill-opacity=".3" stroke="#d8fdff" stroke-width="1.800"/><path d="M20 7V2M31 13.500l6-3.500M31 26.500l6 3.500M20 33v5M9 26.500L3 30M9 13.500L3 10" stroke="#a9f6ff" stroke-width="1.600" stroke-linecap="round"/><path d="M14 16q2-3 6-3.500" fill="none" stroke="#fff" stroke-width="2.400" stroke-linecap="round"/></svg>',
  u: engine('<path d="M12 9l4 6-3 4M29 24l-4 2 1 5" fill="none" stroke="#1d2740" stroke-width="2" stroke-linecap="round"/>'),
  v: engine('<circle cx="20" cy="19" r="14.500" fill="none" stroke="#dfe8fb" stroke-width="3.600"/><path d="M20 2.500v5M20 30.500v5M3.500 19h5M31.500 19h5" stroke="#5c6d94" stroke-width="4" stroke-linecap="round"/>'),
  w: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 2.500l14 8.500v18L20 38 6 29V11z" fill="#8fa0d8"/><path d="M20 2.500L34 11v15.500L20 35 6 26.500V11z" fill="#f6f9ff"/><path d="M20 2.500L34 11l-14 7.500z" fill="#ffc2dc"/><path d="M34 11v15.500l-14-8z" fill="#ffe59a"/><path d="M34 26.500L20 35V18.500z" fill="#b9f2c4"/><path d="M20 35L6 26.500l14-8z" fill="#a8e4ff"/><path d="M6 26.500V11l14 7.500z" fill="#cfc4ff"/><path d="M6 11l14-8.500v16z" fill="#fff"/><path d="M20 2.500L34 11v15.500L20 35 6 26.500V11z" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round"/><path d="M20 11.500q.900 6.100 7 7-6.100.900-7 7-.9-6.100-7-7 6.100-.9 7-7z" fill="#fff" stroke="#7d6bd8" stroke-width="1"/></svg>',
  m: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M9 25q-1 8 2 11 3-2 3-6 2 8 6 9 4-1 6-9 0 4 3 6 3-3 2-11z" fill="#ff7a1f"/><path d="M14 27q0 6 6 9 6-3 6-9z" fill="#ffd23c"/><path d="M12 3h15l8 9-1 13-9 7H13l-8-8V11z" fill="#2a1512"/><path d="M12 3h15l8 9-1 10-9 7H13l-8-8V11z" fill="#5b2f25"/><path d="M11 9l7 5-3 6 5 3-1 5M18 14l8-4 3 4M20 23l8-2 3-4" fill="none" stroke="#ff5a1f" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path d="M11 9l7 5-3 6 5 3-1 5M18 14l8-4 3 4M20 23l8-2 3-4" fill="none" stroke="#ffd23c" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  p: imp(1), q: imp(2), r: imp(3),
  dust: `<svg viewBox="0 0 40 40" aria-hidden="true">${[[17, 22, 14], [31, 9, 8], [32, 31, 6]].map(([x, y, r]) => `<path d="${twinkle(x, y, r)}" fill="#ffd23c" stroke="#b06a00" stroke-width="1.200" stroke-linejoin="round"/>`).join("")}<circle cx="17" cy="22" r="2.400" fill="#fff"/></svg>`,
  warp: '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18" fill="#1a0a45" stroke="#2ee0d0" stroke-width="3"/><path d="M20 20q4-5 8-1t-1 10-14 1-3-16 18-4" fill="none" stroke="#2ee0d0" stroke-width="3" stroke-linecap="round"/><circle cx="20" cy="20" r="2.500" fill="#fff"/></svg>',
  riddle: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M5 12h9q-2.500-7.500 4-8t4 8h9v9q7.500-2.500 8 4t-8 4v7H5v-8q7 1 7-4t-7-4z" fill="#8a5cff"/><path d="M5 10h9q-2.500-7.500 4-8t4 8h9v9q7.500-2.500 8 4t-8 4v7H5v-8q7 1 7-4t-7-4z" fill="#b99bff" stroke="#fff" stroke-width="1.600" stroke-linejoin="round"/></svg>',
  score: '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="21.500" r="17" fill="#c07a00"/><circle cx="20" cy="19" r="17" fill="#ffd23c"/><path d="M20 8.500l3.300 7 7.700.900-5.700 5.200 1.500 7.500-6.800-3.700-6.800 3.700 1.500-7.500L9 16.400l7.700-.9z" fill="#fff"/></svg>'
};
/* Bilder zu Aufgaben, Regeln und Hinweisen */
const PICTURE = {block: THING["2"], slime: THING[SLIME], pod: THING[POD], dust: THING.dust, frost: `<span class="iced b">${gemArt("b")}${ICE}</span>`, core: THING.v, warp: THING.warp, prism: THING[PRISM], magma: THING[MAGMA], imp: THING.r, riddle: THING.riddle, score: THING.score};
const FROSTY = ["#fff", "#bfeaff", "#7cc8f5"], DUST = {"=": ["#7ff3ff", "#2ea6d8", "#fff"], u: ["#8494b8", "#2ee0d0", "#fff"], v: ["#8494b8", "#2ee0d0", "#fff"], m: ["#ff7a1f", "#ffd23c", "#5b2f25"], p: FROSTY, q: FROSTY, r: FROSTY, "1": ["#bfaee6", "#8f7cc4", "#fff"], "2": ["#9a86cf", "#6f5c9e", "#fff"], "3": ["#8ea6d6", "#5d76ad", "#fff"], s: ["#b4ee35", "#5d9412", "#eaffb0"]};
const gem = l => { const e = document.createElement("span"); e.className = `gem ${l}`; e.innerHTML = gemArt(l); return e; };

function place(tile, cell, ms = 0, ease = "") {
  tile.style.setProperty("--t", `${ms}ms`); tile.style.setProperty("--ease", ease || "cubic-bezier(.45,.05,.55,1.18)"); tile.style.setProperty("--c", (cell % SIZE + SIZE) % SIZE); tile.style.setProperty("--r", Math.floor(cell / SIZE));
}
function makeTile(kind, cell) {
  const tile = document.createElement("div"); dress(tile, kind); place(tile, cell); $("field").append(tile); return tile;
}
const KINDS = {[SLIME]: "wall slime", [POD]: "pod", [SHIELD]: "wall shield", [PRISM]: "pod prism", [MAGMA]: "pod magma"};
function dress(tile, kind) {
  tile.kind = kind; tile.className = `tile ${kind in ICON ? `extra${kind === "-" ? " lying" : ""}` : isIce(kind) ? `${melt(kind)} ice` : KINDS[kind] || (IMPS.includes(kind) ? "wall imp" : THING[kind] ? "wall" : kind)}`;
  tile.innerHTML = `<i>${kind in ICON ? ICON[kind] : THING[kind] || gemArt(melt(kind)) + (isIce(kind) ? ICE : "")}</i>`;
}
/* Feldform und Mulden eines Levels. Eine Ecke ist rund, wenn dort kein Nachbar liegt. In #gates liegt, was über den Steinen zu sehen ist: Wurmlöcher und das Glitzern des Sternenstaubs. */
const GATE = ["#2ee0d0", "#ff6bd0", "#ffd23c", "#a78bff"];
function layGround() {
  const {cells, goals, warps, dust} = state; $("board").classList.toggle("shaped", !!goals); for (const id of ["ground", "gates"]) $(id).setAttribute("viewBox", `0 0 ${SIZE} ${SIZE}`);
  [$("ground").innerHTML, $("gates").innerHTML] = goals ? groundArt(SIZE, cells, {warps, dust, exits: goals.some(g => g.type === "pod") ? cells.flatMap((l, c) => l !== HOLE && Rules.lowest(cells, c, warps) ? [c] : []) : []}) : ["", ""];
}
/* Zeichnet Boden und Tore. exits: Hier verlassen Kapseln das Feld */
function groundArt(size, cells, {warps = [], dust = [], exits = []}) {
  const all = [...cells.keys()].filter(c => cells[c] !== HOLE), on = (r, c) => r >= 0 && c >= 0 && r < size && c < size && cells[r * size + c] !== HOLE;
  const plate = (c, by, radius) => {
    const r = c / size | 0, k = c % size, [n, e, s, w] = [on(r - 1, k), on(r, k + 1), on(r + 1, k), on(r, k - 1)], a = r - by, b = k + 1 + by, d = r + 1 + by, f = k - by, q = (x, y) => x || y ? 0 : radius, [nw, ne, se, sw] = [q(n, w), q(n, e), q(s, e), q(s, w)];
    return `M${f + nw} ${a}H${b - ne}Q${b} ${a} ${b} ${a + ne}V${d - se}Q${b} ${d} ${b - se} ${d}H${f + sw}Q${f} ${d} ${f} ${d - sw}V${a + nw}Q${f} ${a} ${f + nw} ${a}z`;
  };
  /* Ein Wurmloch: unten der Eingang, oben der Ausgang in derselben Farbe und mit gleich vielen Punkten */
  const gate = (c, y, i) => { const x = c % size + .5, h = (c / size | 0) + y; return `<g style="--c:${GATE[i % 4]}"><ellipse cx="${x}" cy="${h}" rx=".47" ry=".2"/>${Array.from({length: i % 4 + 1}, (_, k) => `<circle cx="${x + (k - (i % 4) / 2) * .16}" cy="${h}" r=".045"/>`).join("")}</g>`; };
  return [`<path class="rim" d="${all.map(c => plate(c, .09, .32)).join("")}"/><path class="floor" d="${all.map(c => plate(c, .015, .26)).join("")}"/><path class="dent" d="${all.map(c => `M${c % size + .06} ${(c / size | 0) + .5}a.44.44 0 1 0 .88 0a.44.44 0 1 0-.88 0z`).join("")}"/>`
    + dust.map(c => `<path class="dust" data-c="${c}" d="${plate(c, -.04, .2)}"/>`).join("") + (exits.length ? `<path class="exit" d="${exits.map(c => `M${c % size + .12} ${(c / size | 0) + 1.03}h.76l-.38.2z`).join("")}"/>` : ""),
  dust.map(c => `<path class="star" data-c="${c}" d="${[[.14, .14, .13], [.87, .86, .13], [.87, .15, .08], [.13, .86, .08]].map(([x, y, r]) => twinkle(c % size + x, (c / size | 0) + y, r)).join("")}"/>`).join("") + warps.map(([a, b], i) => gate(a, .97, i) + gate(b, .06, i)).join("")];
}
/* Aufgaben eines Levels: Bild, Zahl und Satz */
const FORM_KIND = ["%", "-", "*", "x", "@", "$"];
const goalArt = (g, from = g.have || 0) => g.type === "code" ? `<span class="pic folge">${[...g.what.slice(from, from + 3)].map(l => `<i class="${l}">${gemArt(l)}</i>`).join("")}</span>` : g.type === "color" ? `<span class="pic ${g.what}">${gemArt(g.what)}</span>` : `<span class="pic">${g.type === "form" ? ICON[FORM_KIND[g.what]] : g.type === "energy" ? ENERGY : PICTURE[g.type]}</span>`;
const sentence = goals => { const t = T.tasks(goals); return t[0].toUpperCase() + t.slice(1); }, goalText = g => T.tasks([g]);
let have = [], gauge = 0; // So weit sind Aufgaben und Treibstoff in der Anzeige
function showGoals() {
  $("stage").textContent = num(state.stage); $("where").textContent = nameOf(state.stage); have = state.goals.map(g => g.have); gauge = state.fuel;
  $("goals").replaceChildren(...state.goals.map(g => {
    const li = make("li"); li.innerHTML = `${goalArt(g)}<b></b>`; // Antippen sagt in einem Satz, was hier noch fehlt
    li.onclick = () => { if (drag) return; clearTimeout(sayTimer); say("", g.have < g.need ? `${sentence([{...g, need: g.need - g.have}])}.` : T.goalDone); sayTimer = setTimeout(hint, 4000); }; return li;
  })); countGoals(); fitRow($("goals"));
}
function countGoals() {
  state.goals.forEach((g, i) => {
    const li = $("goals").children[i], left = Math.max(0, g.need - have[i]); if (!li) return; if (g.type === "code" && li.at !== have[i]) { li.at = have[i]; li.firstChild.outerHTML = goalArt(g, left ? have[i] : g.need - 1); }
    li.lastChild.textContent = left ? num(left) : "✓"; li.classList.toggle("done", !left); li.setAttribute("aria-label", left ? goalText({...g, need: left}) : T.goalDone);
  });
}
/* Der Tank ist ein Ring mit einem Strich je Treibstoff, im Rätsel mit einem je Zug. Was noch da ist, leuchtet. In der Lücke unten steht, was gezählt wird. */
function showTank() {
  const box = $("tank"), n = Math.max(state.tank, gauge, 1), key = `${n} ${!!state.still}`, step = 270 / n, gap = Math.min(5, step * .32), at = a => `${(32 + 26.5 * Math.cos(a * Math.PI / 180)).toFixed(2)} ${(32 + 26.5 * Math.sin(a * Math.PI / 180)).toFixed(2)}`;
  if (box.dataset.key !== key) {
    box.dataset.key = key; box.querySelector("svg")?.remove(); const lines = Array.from({length: n}, (_, i) => `<path class="tick" d="M${at(135 + i * step + gap / 2)}A26.5 26.5 0 ${step - gap > 180 ? 1 : 0} 1 ${at(135 + (i + 1) * step - gap / 2)}"/>`).join("");
    box.insertAdjacentHTML("afterbegin", `<svg viewBox="0 0 64 64" aria-hidden="true">${lines}${state.still ? '<path class="turns" transform="translate(24 47.500) scale(.66)" d="M4 8.500h14l-4-4M20 16.500H6l4 4"/>' : '<path class="bolt" transform="translate(23.500 46.900) scale(.72)" d="M13.500 3.500L6 13.500h4.500L9 20.500l8.500-10.500H13z"/>'}</svg>`);
  }
  box.querySelectorAll(".tick").forEach((e, i) => e.classList.toggle("lit", i < gauge)); box.classList.toggle("few", gauge <= 3 && !state.still && playing()); $("fuel").textContent = num(gauge); box.setAttribute("aria-label", state.still ? T.moves(gauge) : T.fuelN(gauge));
}
/* Etwas Eingesammeltes fliegt zu seiner Aufgabe */
function carry(cell, i, art, wait = 0) {
  const li = $("goals").children[i]; if (calm.matches || !li) return; const f = $("field").getBoundingClientRect(), w = f.width / SIZE, b = li.firstChild.getBoundingClientRect(), e = make("div", "flying"), x = f.left + (cell % SIZE + .5) * w, y = f.top + ((cell / SIZE | 0) + .5) * w;
  e.innerHTML = art; e.style.cssText = `left:${x - 17}px;top:${y - 17}px`; $("game").append(e); const dx = b.left + b.width / 2 - x, dy = b.top + b.height / 2 - y;
  e.animate([{transform: "scale(.9)", opacity: 1}, {transform: `translate(${dx * .2 + around(-24, 24)}px,${dy * .15 + 14}px) scale(1.35)`, opacity: 1, offset: .35, easing: "ease-in"}, {transform: `translate(${dx}px,${dy}px) scale(.7)`, opacity: 1}], {duration: 620, delay: wait, easing: "ease-out", fill: "backwards"}).onfinish = () => { e.remove(); li.animate([{transform: "none"}, {transform: "scale(1.16)"}, {transform: "none"}], 200); };
}
function stats() {
  showLongest(); if (state.goals) { showTank(); return countGoals(); }
  countUp(shown); $("plate").style.setProperty("--part", Math.min(1, shown / state.goal)); $("goal").textContent = ` / ${num(state.goal)}`; $("count").textContent = num(state.count); renderRace();
  const best = solo && !!bestSolo(); $("record-few").hidden = !best; if (best) $("few").textContent = T.moves(bestSolo());
  $("top").textContent = state.top ? `+${state.top}` : "–"; $("chain").textContent = state.chain > 1 ? `×${state.chain}` : "–";
}
/* Punkte zählen hoch, statt zu springen */
let counter = 0;
function countUp(to) {
  const e = $("score"), from = Number(e.dataset.at) || 0; cancelAnimationFrame(counter); e.dataset.at = to; if (calm.matches || to <= from || to - from > 5000) return void (e.textContent = num(to)); const start = performance.now(), run = now => { const p = Math.min(1, (now - start) / 420); e.textContent = num(Math.round(from + (to - from) * (1 - (1 - p) ** 2))); if (p < 1) counter = requestAnimationFrame(run); }; run(start);
}
/* Die längste Reihe als kleine Steine. Eine neue Bestmarke springt Stein für Stein herein. */
function showLongest(n = record[0], hue = record[1]) {
  const key = `${n} ${hue}`, box = $("chainlet"); if (box.dataset.key === key) return; const old = parseInt(box.dataset.key) || 0; box.dataset.key = key; $("longest").lastChild.textContent = n || "–"; $("longest").setAttribute("aria-label", T.longestLabel(n));
  box.replaceChildren(...(n ? Array.from({length: Math.min(7, n)}, () => gem(hue)) : [0, 1, 2].map(() => make("span", "free")))); if (n <= old || calm.matches) return;
  if (n > 3) sound.long(n); [...box.children].forEach((g, i) => g.animate([{transform: "scale(0) rotate(-90deg)"}, {transform: "scale(1.5)", offset: .6}, {transform: "none"}], {duration: 340, delay: i * 55, easing: "ease-out", fill: "backwards"}));
}
let record = [0, "a"]; // Längste Reihe in der Anzeige
function clearField() { round++; queued = null; drag = null; chosen = -1; $("field").replaceChildren(); clearBits(); document.querySelector(".cheer")?.remove(); tiles = []; busy = true; }
/* moves: {from, to}. Je weiter der Weg, desto länger der Fall. */
async function drop(moves, cells) {
  const next = [], falling = [], winding = []; let longest = 0;
  for (const {from, to, path} of moves) { const t = next[to] = from < 0 ? makeTile(cells[to], path ? to : from) : tiles[from]; if (path) { if (path.length) winding.push([t, from, to, path]); } else if (from !== to) falling.push([t, to, (to - from) / SIZE]); }
  tiles = next; if (winding.length) return wind(winding); if (!falling.length) return;
  $("field").offsetWidth; const speed = pace();
  for (const [t, to, rows] of falling) { const ms = (150 + 42 * rows) * speed; longest = Math.max(longest, ms); place(t, to, calm.matches ? 0 : ms); }
  await pause(longest); sound.land();
}
/* In Leveln mit Löchern und Blöcken geht jeder Stein seinen eigenen Weg, Takt für Takt. So überholt keiner den anderen. */
async function wind(list) {
  const beat = 66 * pace(); let longest = 0; if (list.some(([, , , path]) => path.some(p => p.warp))) sound.warp();
  for (const [t, from, to, path] of list) { place(t, to); if (!calm.matches) { longest = Math.max(longest, path.at(-1).at); travel(t, from, path, SIZE, beat); } }
  await pause(longest * beat + 40); sound.land();
}
/* Bewegt einen Stein auf seinem Weg. path: siehe flow in den Regeln, beat: Dauer eines Takts */
function travel(tile, from, path, size, beat) {
  const at = (c, by = 0) => `translate(${c % size * 100}%,${(Math.floor(c / size) + by) * 100}%)`, end = path.at(-1).at, first = path[0], frames = []; let old = from < 0 ? first.cell - size : from;
  frames.push({transform: at(old), offset: 0, ...(from < 0 && {opacity: 0})}); if (from < 0 && !first.start) frames[0].opacity = .3;
  for (const p of path) {
    if (p.start) frames.push({transform: at(old), offset: p.start / end, opacity: from < 0 && p === first ? 0 : 1});
    if (p.warp) { const offset = (p.start + p.at) / 2 / end; frames.push({transform: at(old, .6), offset, opacity: 0}, {transform: at(p.cell, -.6), offset, opacity: 0}); } // Hinein in das Wurmloch und am anderen Ende heraus
    frames.push({transform: at(p.cell), offset: p.at / end, opacity: 1}); old = p.cell;
  }
  tile.animate(frames, {duration: end * beat, fill: "backwards"}); tile.firstChild.animate([{transform: "none"}, {transform: "translateY(6%) scale(1.07,.9)"}, {transform: "none"}], {duration: 150, delay: end * beat});
}
/* Austeilen: Alle Steine fallen gestaffelt von oben herein. */
async function deal() {
  clearField(); const own = round; shown = state.score; record = [state.long || 0, Rules.COLORS.includes(state.hue) ? state.hue : "a"]; purse = bag.coins; pot = bag[spare()]; armed = ""; $("score").dataset.at = shown; $("chainlet").dataset.key = ""; if (record[0]) $("chainlet").dataset.key = record[0]; showCoins(); showItems(); fitUnder(); layGround(); if (state.goals) showGoals(); stats();
  if (trail && !state.count) cheer(state.still ? T.riddle : T.stageN(state.stage));
  state.cells.forEach((l, c) => { if (l && Rules.stays(l)) tiles[c] = makeTile(l, c); }); // Blöcke und Eis liegen schon da
  await drop(state.cells.flatMap((l, to) => l === null || l === HOLE ? [] : [{from: tiles[to] ? to : to - SIZE * SIZE, to}]), state.cells); if (own !== round) return;
  showHay(state.hay); await settle(true);
}
const playing = () => solo ? !Rules.over(state) : !!race?.dealt && room?.phase === "race" && Date.now() < room.endsAt && !Rules.won(state);
/* Alles liegt: mischen, wenn nichts mehr geht, sonst den wartenden Zug spielen. fresh: Es wurde gerade erst ausgeteilt, da gibt es nichts zu feiern. */
async function settle(fresh = false) {
  const own = round; showHay(state.hay); shown = state.score; record = [state.long || 0, state.hue || "a"]; purse = bag.coins; pot = bag[spare()]; showCoins(); stats();
  if (playing() && Rules.stuck(state)) { say(T.noMove, T.mixing); await pause(700); if (own !== round) return; await mix(); if (own !== round) return; hint(); }
  const on = playing(), won = Rules.won(state); if (!on) { queued = null; select(-1); if (armed) arm(""); }
  if (!on && !fresh) {
    if (won) { fireworks(); sound.win(); if (solo && !calm.matches) { cheer(trail ? T.reached : T.atGoal); await pause(1050); } }
    else if (solo) { sound.lose(); if (!calm.matches) { tiles.forEach(t => t?.firstChild.animate([{transform: "none", filter: "none"}, {transform: `translateY(${around(4, 12)}%) rotate(${around(-14, 14)}deg) scale(.9)`, filter: "grayscale(.8)"}], {duration: 480, delay: around(0, 260), easing: "ease-in", fill: "forwards"})); await pause(620); } }
    if (own !== round) return;
  }
  if (solo) { if (!on) showEnd(won); } else { $("over").hidden = on; if (!on) { $("over-text").className = ""; $("over-text").textContent = won ? homeText() : T.timeUp; if (!calm.matches) $("over").animate([{opacity: 0}, {opacity: 1}], 260); } }
  stats();
  busy = false; const wish = queued; queued = null;
  if (wish?.kind) { const c = tiles.indexOf(wish[0]); if (c >= 0) return insert(c, wish.kind); } else if (wish) { const [a, b] = wish.map(t => tiles.indexOf(t)); if (a >= 0 && (wish.length < 2 || b >= 0 && Rules.near(a, b))) return act(a, wish.length < 2 ? undefined : b); }
  idle(); if (!solo && net) apply();
}
/* Die Münzen dieses Spiels zählen im Schlussbild hoch */
function countCoins(n) { const e = $("earned"), text = i => `+${num(i)}`; if (calm.matches) return void (e.textContent = text(n)); const own = round; for (let i = 0; i <= Math.min(n, 12); i++) setTimeout(() => { if (own !== round) return; e.textContent = text(Math.round(n * i / Math.min(n, 12))); if (i) { clink(); e.classList.remove("bump"); e.offsetWidth; e.classList.add("bump"); } }, 260 + i * 75); e.textContent = text(0); }
async function mix() {
  const order = Rules.shuffle(state), own = round; save();
  tiles = order.map((from, to) => { const t = tiles[from]; if (!t || t.kind === state.cells[to]) return t; t.remove(); return makeTile(state.cells[to], from); });
  $("field").offsetWidth; tiles.forEach((t, to) => { if (t) place(t, to, calm.matches ? 0 : 450); }); await pause(470); if (own === round) showHay(state.hay);
}

/* Nach der eingestellten Zeit ohne Eingabe hüpft ein möglicher Zug dreimal kurz hintereinander: Die beiden Steine zeigen, wohin sie getauscht werden. Dann ist wieder so lange Ruhe wie eingestellt. Math.random, weil der Tipp den Zufall des Spiels nicht verändern darf. */
function wake() { clearTimeout(idleTimer); hops.forEach(h => h.cancel()); hops = []; }
function idle() { wake(); if (settings.tips && playing() && !busy && !armed) idleTimer = setTimeout(nudge, settings.wait * 1000); }
/* Im Rätsel hüpft erst nach einigen Versuchen etwas, und zwar der nächste Zug der Lösung, solange man auf ihrem Weg ist. */
function clue() {
  const plan = planNow(), dry = way.tries > 1 && plan.way && Rules.create(0, {plan}); if (!dry || !plan.way[state.count]) return null;
  for (const [a, b] of plan.way.slice(0, state.count)) if (b === undefined) Rules.tap(dry, a); else Rules.play(dry, a, b); const [a, b = a] = plan.way[state.count]; return dry.cells.every((l, c) => l === state.cells[c]) ? {a, b, cells: [a, b], size: 1} : null;
}
function nudge() {
  if (busy || drag || !playing()) return; if (document.querySelector("dialog[open]")) return idle();
  if (state.still && !clue()) return; const all = state.still ? [clue()] : Rules.options(state.cells), some = all.filter(o => o.size); if (!all.length) return; const {a, b, cells} = (some.length ? some : all)[Math.floor(Math.random() * (some.length || all.length))];
  const go = (cell, other) => { const move = `translate(${(other % SIZE - cell % SIZE) * 24}%,${((other / SIZE | 0) - (cell / SIZE | 0)) * 24}%)`; return calm.matches ? [{opacity: 1}, {opacity: .45}, {opacity: 1}] : [{transform: "none"}, {transform: move, offset: .4}, {transform: "none", offset: .8}, {transform: "none"}]; };
  const pulse = calm.matches ? [{opacity: 1}, {opacity: .45}, {opacity: 1}] : [{transform: "none"}, {transform: "scale(1.13)", offset: .4}, {transform: "none", offset: .8}, {transform: "none"}];
  hops = [...new Set([...cells, a, b])].filter(c => tiles[c]).map(c => tiles[c].firstChild.animate(c === a ? go(a, b) : c === b ? go(b, a) : pulse, {duration: 600, iterations: 3, easing: "ease-in-out"}));
  idleTimer = setTimeout(nudge, 1800 + settings.wait * 1000);
}

/* Die sechs Formen. rows: das Muster für Leiste und Regeln, in der Reihenfolge von Rules.FORMS */
const SHAPE = [
  {kind: "%", rows: ["##", "##"]},
  {kind: "|", rows: ["####"]},
  {kind: "*", rows: ["#..", "#..", "###"]},
  {kind: "x", rows: ["###", ".#.", ".#."]},
  {kind: "@", rows: ["#####"]},
  {kind: "$", rows: [".#.", "###", ".#."]}
].map(s => ({...s, title: T.shapes[s.kind][0], text: T.shapes[s.kind][1]}));
const formOf = kind => SHAPE.find(f => f.kind === kind) || SHAPE[1];
const pattern = rows => { const w = rows[0].length, h = rows.length; return `<svg viewBox="${(w - 5) * 4} ${(h - 4) * 4} 40 32" aria-hidden="true">${rows.flatMap((r, y) => [...r].map((l, x) => l === "#" ? `<rect class="form" x="${x * 8 + .6}" y="${y * 8 + .6}" width="6.800" height="6.800" rx="2.200"/>` : "")).join("")}</svg>`; };
