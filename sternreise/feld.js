"use strict";
/* Das Feld auf dem Bildschirm: Steine, Aufgaben, Fallen und Tipps */
/* Der Spielstand ist nach einem Zug sofort fertig, die Anzeige zieht Schritt für Schritt nach. busy gilt, bis alles liegt.
   Ein Zug, der währenddessen kommt, wartet in queued und beschleunigt den Rest. round zählt die Felder, damit alte Animationen nicht in ein neues greifen. */
let SIZE, Rules, state, settings, tiles = [], drag = null, chosen = -1, busy = true, queued = null, round = 0, shown = 0, sayTimer, idleTimer, hops = [];
let solo = false, trail = false, daily = null; // solo: Das Einzelspiel liegt auf dem Feld. trail: Es ist ein Level des Wegs. daily: {day, plan}, dann ist es das Rätsel des Tages
const pace = () => (queued ? .5 : 1) * (state?.wild && heat > 3 ? .75 : 1), beat = ms => pause(ms * pace());

/* Der Host stellt sie vor dem Rennen ein, sie gelten für alle. */
const YES_NO = [[true, T.yes], [false, T.no]];
const OPTIONS = {
  minutes: {label: T.minutesLabel, values: [[1, "1"], [3, "3"], [5, "5"], [10, "10"]], start: 5},
  goal: {label: T.goalLabel, values: [300, 500, 1000, 2000].map(n => [n, num(n)]), start: 1000},
  level: {label: T.levelLabel, values: Object.entries(T.levels), start: "mittel"},
  size: {label: T.sizeLabel, values: [[6, "6 × 6"], [7, "7 × 7"], [8, "8 × 8"]], start: 8, more: true},
  extras: {label: T.extras, values: YES_NO, start: true, more: true},
  tips: {label: T.tips, values: YES_NO, start: true, more: true},
  wait: {label: T.waitLabel, values: [5, 10, 20].map(n => [n, T.seconds(n)]), start: 10, more: true, only: "tips"}
};
function useSize(size, level) {
  SIZE = size; Rules = createRules(size, level); $("board").style.setProperty("--s", size);
  $("board").setAttribute("aria-label", T.fieldLabel(size));
}
function say(text = "", info = "", kind = "") {
  clearTimeout(sayTimer); $("gain").textContent = text; $("info").textContent = info;
  $("gain").style.setProperty("--n", Math.max(text.length, 1)); $("say").className = kind;
}
const hint = () => trail ? say("", state.count ? "" : state.still ? T.riddleTask(state.fuel) : state.pull ? T.pulls[state.pull] : `${sentence(state.goals)}.`) : say("", state.count ? "" : T.hint(solo && state.goal));

const NAME = T.names;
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
  [$("ground").innerHTML, $("gates").innerHTML] = goals ? groundArt(SIZE, cells, {warps, dust, pull: state.pull, exits: goals.some(g => g.type === "pod") ? cells.flatMap((l, c) => l !== HOLE && Rules.lowest(cells, c, warps) ? [c] : []) : []}) : ["", ""];
}
/* Zeichnet Boden und Tore. exits: Hier verlassen Kapseln das Feld. pull: Zieht die Schwerkraft nicht nach unten, zeigen Pfeile, wo die Steine hereinkommen */
function groundArt(size, cells, {warps = [], dust = [], exits = [], pull = 0}) {
  const all = [...cells.keys()].filter(c => cells[c] !== HOLE), on = (r, c) => r >= 0 && c >= 0 && r < size && c < size && cells[r * size + c] !== HOLE;
  const plate = (c, by, radius) => {
    const r = c / size | 0, k = c % size, [n, e, s, w] = [on(r - 1, k), on(r, k + 1), on(r + 1, k), on(r, k - 1)], a = r - by, b = k + 1 + by, d = r + 1 + by, f = k - by, q = (x, y) => x || y ? 0 : radius, [nw, ne, se, sw] = [q(n, w), q(n, e), q(s, e), q(s, w)];
    return `M${f + nw} ${a}H${b - ne}Q${b} ${a} ${b} ${a + ne}V${d - se}Q${b} ${d} ${b - se} ${d}H${f + sw}Q${f} ${d} ${f} ${d - sw}V${a + nw}Q${f} ${a} ${f + nw} ${a}z`;
  };
  /* Ein Wurmloch: unten der Eingang, oben der Ausgang in derselben Farbe und mit gleich vielen Punkten */
  const gate = (c, y, i) => { const x = c % size + .5, h = (c / size | 0) + y; return `<g style="--c:${GATE[i % 4]}"><ellipse cx="${x}" cy="${h}" rx=".47" ry=".2"/>${Array.from({length: i % 4 + 1}, (_, k) => `<circle cx="${x + (k - (i % 4) / 2) * .16}" cy="${h}" r=".045"/>`).join("")}</g>`; };
  const [dx, dy] = PULL[pull], inlets = !pull ? "" : all.filter(c => cells.every((_, n) => !n || !on((c / size | 0) - n * dy, c % size - n * dx))).map(c => { const x = c % size + .5 - dx * .74, y = (c / size | 0) + .5 - dy * .74; return `M${x - dx * .07 - dy * .13} ${y - dy * .07 - dx * .13}L${x + dx * .07} ${y + dy * .07}L${x - dx * .07 + dy * .13} ${y - dy * .07 + dx * .13}`; }).join("");
  return [`<path class="rim" d="${all.map(c => plate(c, .09, .32)).join("")}"/><path class="floor" d="${all.map(c => plate(c, .015, .26)).join("")}"/><path class="dent" d="${all.map(c => `M${c % size + .06} ${(c / size | 0) + .5}a.44.44 0 1 0 .88 0a.44.44 0 1 0-.88 0z`).join("")}"/>`
    + dust.map(c => `<path class="dust" data-c="${c}" d="${plate(c, -.04, .2)}"/>`).join("") + (exits.length ? `<path class="exit" d="${exits.map(c => `M${c % size + .12} ${(c / size | 0) + 1.03}h.76l-.38.2z`).join("")}"/>` : "") + (inlets && `<path class="inlet" d="${inlets}"/>`),
  dust.map(c => `<path class="star" data-c="${c}" d="${[[.14, .14, .13], [.87, .86, .13], [.87, .15, .08], [.13, .86, .08]].map(([x, y, r]) => twinkle(c % size + x, (c / size | 0) + y, r)).join("")}"/>`).join("") + warps.map(([a, b], i) => gate(a, .97, i) + gate(b, .06, i)).join("")];
}
/* Aufgaben eines Levels: Bild, Zahl und Satz */
const FORM_KIND = ["%", "-", "*", "x", "@", "$"];
const goalArt = (g, from = g.have || 0) => g.type === "code" ? `<span class="pic folge">${[...g.what.slice(from, from + 3)].map(l => `<i class="${l}">${gemArt(l)}</i>`).join("")}</span>` : g.type === "color" ? `<span class="pic ${g.what}">${gemArt(g.what)}</span>` : `<span class="pic">${g.type === "form" ? ICON[FORM_KIND[g.what]] : g.type === "energy" ? ENERGY : PICTURE[g.type]}</span>`;
const sentence = goals => { const t = T.tasks(goals); return t[0].toUpperCase() + t.slice(1); }, goalText = g => T.tasks([g]);
let have = [], need = [], sent = [], gauge = 0; // So weit sind Aufgaben und Treibstoff in der Anzeige. Sie zählen erst, wenn das Eingesammelte ankommt. sent: was davon schon unterwegs oder da ist
function showGoals() {
  $("stage").parentNode.firstChild.data = daily ? "" : `${T.stage} `; $("stage").textContent = daily ? T.dailyShort : num(state.stage); $("where").textContent = daily ? dayDate(daily.day).toLocaleDateString(LOCALE, {day: "numeric", month: "long"}) : nameOf(state.stage); have = state.goals.map(g => g.have); sent = [...have]; need = state.goals.map(g => g.need); gauge = state.fuel;
  $("goals").replaceChildren(...state.goals.map(g => {
    const li = make("li"); li.innerHTML = `${goalArt(g)}<b></b>`; // Antippen sagt in einem Satz, was hier noch fehlt
    li.onclick = () => { if (drag) return; clearTimeout(sayTimer); say("", g.have < g.need ? `${sentence([{...g, need: g.need - g.have}])}.` : T.goalDone); sayTimer = setTimeout(hint, 4000); }; return li;
  })); countGoals(); fitRow($("goals"));
}
function countGoals() {
  state.goals.forEach((g, i) => {
    const li = $("goals").children[i], left = Math.max(0, need[i] - have[i]); if (!li) return; if (g.type === "code" && li.at !== have[i]) { li.at = have[i]; li.firstChild.outerHTML = goalArt(g, left ? have[i] : need[i] - 1); }
    li.lastChild.textContent = left ? num(left) : "✓"; li.classList.toggle("done", !left); li.setAttribute("aria-label", left ? goalText({...g, need: left}) : T.goalDone);
  });
}
/* Der Tank ist ein Ring mit einem Strich je Treibstoff, im Rätsel mit einem je Zug. Was noch da ist, leuchtet. In der Lücke unten steht, was gezählt wird. */
function showTank() {
  const box = $("tank"), fuel = Math.max(0, gauge), n = Math.max(state.tank, fuel, 1), key = `${n} ${!!state.still}`, step = 270 / n, gap = Math.min(5, step * .32), at = a => `${(32 + 26.5 * Math.cos(a * Math.PI / 180)).toFixed(2)} ${(32 + 26.5 * Math.sin(a * Math.PI / 180)).toFixed(2)}`;
  if (box.dataset.key !== key) {
    box.dataset.key = key; box.querySelector("svg")?.remove(); const lines = Array.from({length: n}, (_, i) => `<path class="tick" d="M${at(135 + i * step + gap / 2)}A26.5 26.5 0 ${step - gap > 180 ? 1 : 0} 1 ${at(135 + (i + 1) * step - gap / 2)}"/>`).join("");
    box.insertAdjacentHTML("afterbegin", `<svg viewBox="0 0 64 64" aria-hidden="true">${lines}${state.still ? '<path class="turns" transform="translate(24 47.500) scale(.66)" d="M4 8.500h14l-4-4M20 16.500H6l4 4"/>' : '<path class="bolt" transform="translate(23.500 46.900) scale(.72)" d="M13.500 3.500L6 13.500h4.500L9 20.500l8.500-10.500H13z"/>'}</svg>`);
  }
  box.querySelectorAll(".tick").forEach((e, i) => e.classList.toggle("lit", i < fuel)); box.classList.toggle("few", fuel <= 3 && !state.still && playing()); $("fuel").textContent = num(fuel); box.setAttribute("aria-label", state.still ? T.moves(fuel) : T.fuelN(fuel));
}
/* Lässt e fliegen. land läuft erst bei der Ankunft, und das Ende eines Spiels wartet, bis alles gelandet ist. */
const aloft = new Set(), arrived = () => Promise.all(aloft);
function soar(e, frames, options, land) {
  const own = round, trip = e.animate(frames, options).finished.then(() => { aloft.delete(trip); e.remove(); if (own === round) land(); }); aloft.add(trip);
}
function gain(i, n) { const open = have[i] < need[i]; have[i] += n; countGoals(); if (open && have[i] >= need[i]) reached($("goals").children[i]); }
/* Etwas Eingesammeltes fliegt zu seiner Aufgabe und zählt dort n */
function carry(cell, i, art, n, wait = 0) {
  const li = $("goals").children[i]; if (calm.matches || !li) return gain(i, n); const f = $("field").getBoundingClientRect(), w = f.width / SIZE, b = li.firstChild.getBoundingClientRect(), e = make("div", "flying"), x = f.left + (cell % SIZE + .5) * w, y = f.top + ((cell / SIZE | 0) + .5) * w;
  e.innerHTML = art; e.style.cssText = `left:${x - 17}px;top:${y - 17}px`; $("game").append(e); const dx = b.left + b.width / 2 - x, dy = b.top + b.height / 2 - y;
  soar(e, [{transform: "scale(.9)", opacity: 1}, {transform: `translate(${dx * .2 + around(-24, 24)}px,${dy * .15 + 14}px) scale(1.35)`, opacity: 1, offset: .35, easing: "ease-in"}, {transform: `translate(${dx}px,${dy}px) scale(.7)`, opacity: 1}], {duration: 620, delay: wait, easing: "ease-out", fill: "backwards"}, () => { gain(i, n); li.animate([{transform: "none"}, {transform: "scale(1.16)"}, {transform: "none"}], 200); });
}
function stats() {
  showLongest(); if (state.goals) { showTank(); return countGoals(); }
  const at = state.goal ? shown : pot, of = state.goal || perCoin(); // Endlos (goal 0): nur der Stand bis zur nächsten Münze
  countUp(at); $("plate").style.setProperty("--part", Math.min(1, at / of)); $("goal").textContent = ` / ${num(of)}`; $("count").textContent = num(state.count); renderRace();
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
function clearField() { round++; queued = null; drag = null; chosen = -1; rolling = 0; aloft.clear(); $("field").replaceChildren(); clearBits(); document.querySelector(".cheer")?.remove(); tiles = []; busy = true; }
/* moves: {from, to}. Je weiter der Weg, desto länger der Fall. */
async function drop(moves, cells) {
  const next = [], falling = [], winding = []; let longest = 0;
  for (const {from, to, path} of moves) { const t = next[to] = from < 0 ? makeTile(cells[to], path ? to : from) : tiles[from]; if (from < 0 && !path && state.pull) { const [dx, dy] = PULL[state.pull]; t.style.setProperty("--c", to % SIZE - dx * SIZE); t.style.setProperty("--r", (to / SIZE | 0) - dy * SIZE); } if (path) { if (path.length) winding.push([t, from, to, path]); } else if (from !== to) falling.push([t, to, (to - from) / SIZE]); }
  tiles = next; if (winding.length) return wind(winding); if (!falling.length) return;
  $("field").offsetWidth; const speed = pace();
  for (const [t, to, rows] of falling) { const ms = (150 + 42 * rows) * speed; longest = Math.max(longest, ms); place(t, to, calm.matches ? 0 : ms); }
  await pause(longest); sound.land();
}
/* In Leveln mit Löchern und Blöcken geht jeder Stein seinen eigenen Weg, Takt für Takt. So überholt keiner den anderen. */
async function wind(list) {
  const beat = 66 * pace(); let longest = 0; if (list.some(([, , , path]) => path.some(p => p.warp))) sound.warp();
  for (const [t, from, to, path] of list) { place(t, to); if (!calm.matches) { longest = Math.max(longest, path.at(-1).at); travel(t, from, path, SIZE, beat, state.pull); } }
  await pause(longest * beat + 40); sound.land();
}
/* Bewegt einen Stein auf seinem Weg. path: siehe flow in den Regeln, beat: Dauer eines Takts */
function travel(tile, from, path, size, beat, pull = 0) {
  const [dx, dy] = PULL[pull], at = (c, by = 0) => `translate(${(c % size + by * dx) * 100}%,${((c / size | 0) + by * dy) * 100}%)`, end = path.at(-1).at, first = path[0], frames = []; let last = from, old = from < 0 ? at(first.cell, -1) : at(from);
  frames.push({transform: old, offset: 0, ...(from < 0 && {opacity: first.start ? 0 : .3})});
  for (const p of path) {
    if (p.start) frames.push({transform: old, offset: p.start / end, opacity: from < 0 && p === first ? 0 : 1});
    if (p.warp) { const offset = (p.start + p.at) / 2 / end; frames.push({transform: at(last, .6), offset, opacity: 0}, {transform: at(p.cell, -.6), offset, opacity: 0}); } // Hinein in das Wurmloch und am anderen Ende heraus
    last = p.cell; old = at(last); frames.push({transform: old, offset: p.at / end, opacity: 1});
  }
  tile.animate(frames, {duration: end * beat, fill: "backwards"}); tile.firstChild.animate([{transform: "none"}, {transform: `translate(${6 * dx}%,${6 * dy}%) scale(${dx ? "0.9,1.07" : "1.07,0.9"})`}, {transform: "none"}], {duration: 150, delay: end * beat});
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
  const own = round; showHay(state.hay); shown = state.score; record = [state.long || 0, state.hue || "a"]; if (!rolling) purse = bag.coins; pot = bag[spare()]; showCoins(); stats(); if (!playing()) { await arrived(); if (own !== round) return; }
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
  if (daily) return null;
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
