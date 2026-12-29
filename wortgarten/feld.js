"use strict";
/* Das Feld auf dem Bildschirm: Steine, Aufgaben, Fallen und Tipps */
let SIZE, Rules, lex, list, state, settings, tiles = [], path = [], refused = -1, drag = null, busy = true, sayTimer, idleTimer, tip = null, easy = null, hops = [];
/* Während Steine platzen und fallen, geht das Spiel weiter. Der Spielstand ist immer schon fertig, nur die Anzeige zieht nach:
   tiles[Feld] ist der Stein, der dort hingehört, tile.at das Feld, auf dem man ihn sieht. busy gilt, bis alles liegt, frozen nur beim Austeilen und Mischen. */
let frozen = true, moving = 0, holds = [], round = 0, falls = 0;
const armed = new Set(); // Angetippte Extras, die noch auf fallende Steine warten
let solo = false, trail = false, daily = null; // solo: das Einzelspiel liegt auf dem Feld, trail: davon ein Level auf dem Weg. daily: {day, plan}, dann ist es das Rätsel des Tages

/* Der Host stellt sie vor dem Rennen ein, sie gelten für alle. */
const YES_NO = [[true, T.yes], [false, T.no]];
const OPTIONS = {
  minutes: {label: T.minutesLabel, values: [[1, "1"], [3, "3"], [5, "5"]], start: 5},
  goal: {label: T.goalLabel, values: [200, 300, 500, 1000].map(n => [n, num(n)]), start: 300},
  level: {label: T.levelLabel, values: Object.entries(T.levels), start: "mittel"},
  size: {label: T.sizeLabel, values: [[6, "6 × 6"], [7, "7 × 7"], [8, "8 × 8"]], start: 8, more: true},
  extras: {label: T.extras, values: YES_NO, start: true, more: true},
  tips: {label: T.tips, values: YES_NO, start: true, more: true},
  wait: {label: T.waitLabel, values: [15, 30, 60].map(n => [n, T.seconds(n)]), start: 15, more: true, only: "tips"},
  blue: {label: T.blue, values: YES_NO, start: true, more: true}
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
/* Aufgaben: Bild, Satz und Zähler */
const GOAL_ART = {block: "2", weed: WEED, seed: SEED, score: "star", dry: "dry", frost: "frost", root: "6", gnome: "9", bud: BUDS[1], bee: "bee", chain: "chain"}, PICTURE = {block: "3", seed: SEED, bee: "bee", weed: WEED, dry: "dry", bud: BUDS[0], frost: "frost", root: "6", worm: WORM, chain: "chain", gnome: "9", riddle: "riddle"}, // PICTURE: die Hindernisse in den Regeln
  frail = l => l === WEED || !BUDS.includes(l) && layersOf(l)?.[0] === l, thinner = l => layersOf(l)?.[layersOf(l).indexOf(l) - 1], LIST = new Set(["start", "ladder", "name"]); // frail: ist beim nächsten Treffer weg. Eine Knospe bleibt, aus ihr wird ein Extra. thinner: So sieht es nach dem nächsten Treffer aus
const goalArt = g => g.type === "letter" ? `<span class="pic"><i style="--face:var(--t${tintOf(g.what)})">${g.what}</i></span>` : g.type === "long" ? `<span class="pic long"><i>${g.what}+</i></span>` : LIST.has(g.type) ? `<span class="pic list${g.type === "name" ? " plaque" : ""}">${[...g.what].map((l, i) => `<i${g.done?.[i] ? ' class="got"' : ""}>${l}</i>`).join("")}</span>` : `<span class="pic">${g.type === "boom" ? ICON["*"] : THING[GOAL_ART[g.type]]}${g.type === "chain" && g.last ? `<i style="--face:var(--sun)">${g.last}</i>` : ""}</span>`; // Bei der Wortkette steht daneben, womit das nächste Wort beginnt
const openOf = g => LIST.has(g.type) ? [...g.what].filter((_, i) => !g.done?.[i]) : [], goalText = g => T.goal[g.type](g, openOf(g));
const sentence = goals => { if (!goals.length) return ""; const letters = goals.filter(g => g.type === "letter"), t = [...letters.length ? [T.collect(letters.map(g => `${g.need - (g.have || 0)} × ${g.what}`))] : [], ...goals.filter(g => g.type !== "letter").map(g => goalText(LIST.has(g.type) ? g : {...g, need: g.need - (g.have || 0)}))].join(T.then); return `${t[0].toUpperCase()}${t.slice(1)}.`; };
const tintOf = l => { const t = BASE[l]; return t < 2 ? 1 : t < 4 ? 2 : t < 6 ? 3 : 4; };
let have = [], gauge = 0, aloft = 0; const onWay = new Set(); // So weit sind Aufgaben und Tropfen in der Anzeige. Sie zählen erst, wenn das Eingesammelte ankommt. aloft: so viel davon fliegt noch. onWay: Für diese Stellen einer Liste ist noch etwas unterwegs, „Aufgabe:Stelle“
const tally = () => { have = state.goals.map(g => g.have); gauge = state.fuel; onWay.clear(); countGoals(); };
function showGoals() {
  if (!state.goals) return; tally();
  $("goals").replaceChildren(...state.goals.map(g => { const li = make("li", LIST.has(g.type) ? "listed" : ""); li.innerHTML = `${goalArt(g)}<span></span>`; li.onclick = () => { if (!drag) { say("", sentence([g.have < g.need ? g : {...g, have: 0}])); sayTimer = setTimeout(hint, 4000); } }; return li; })); countGoals(); fitRow($("goals"));
}
function countGoals() {
  state.goals.forEach((g, i) => {
    const li = $("goals").children[i], left = Math.max(0, g.need - have[i]); if (!li) return; li.lastChild.textContent = LIST.has(g.type) ? "" : left || "✓"; li.setAttribute("aria-label", left ? sentence([{...g, have: have[i]}]) : T.goalDone);
    if (LIST.has(g.type)) li.querySelectorAll(".pic i").forEach((e, n) => e.classList.toggle("got", g.done[n] && !onWay.has(`${i}:${n}`))); if (g.type === "chain" && li.dataset.last !== (g.last || "")) { li.dataset.last = g.last || ""; li.firstChild.outerHTML = goalArt(g); if (g.last && lively && !calm.matches) li.querySelector("i").animate([{transform: "scale(0)"}, {transform: "scale(1.35)", offset: .6}, {transform: "none"}], {duration: 380, easing: "ease-out"}); fitRow($("goals")); } li.classList.toggle("done", !left); li.classList.toggle("almost", left === 1 && g.need > 1);
  });
  const fuel = Math.max(0, gauge); $("fuel").textContent = fuel; $("tank").style.setProperty("--full", Math.min(1, fuel / state.tank)); $("tank").classList.toggle("few", fuel <= 3 && !state.still && playing()); $("tank").setAttribute("aria-label", T.dropsN(fuel)); $("stage").parentNode.firstChild.data = daily ? "" : `${T.stage} `; $("stage").textContent = daily ? T.dailyShort : num(state.stage); $("where").textContent = daily ? dayDate(daily.day).toLocaleDateString(LOCALE, {day: "numeric", month: "long"}) : gardenOf(state.stage); tend();
}
/* Etwas Eingesammeltes fliegt vom Feld cell zu einer Aufgabe oder zur Wolke */
function carry(cell, to, art, wait = 0, landed = () => {}) {
  const own = round, land = () => { landed(); countGoals(); }; if (!state.goals) return; if (calm.matches || !to) return land();
  const f = $("field").getBoundingClientRect(), w = f.width / SIZE, b = to.getBoundingClientRect(), e = make("div", "flying dewy"), x = f.left + (cell % SIZE + .5) * w, y = f.top + ((cell / SIZE | 0) + .5) * w, dx = b.left + b.width / 2 - x, dy = b.top + b.height / 2 - y;
  e.innerHTML = art; e.style.cssText = `left:${x - 16}px;top:${y - 16}px`; $("game").append(e); aloft++;
  e.animate([{transform: "scale(.8)", opacity: 0}, {transform: `translate(${around(-20, 20)}px,-10px) scale(1.5)`, opacity: 1, offset: .3, easing: "ease-in"}, {transform: `translate(${dx}px,${dy}px) scale(.75)`, opacity: 1}], {duration: 620, delay: wait, easing: "ease-out", fill: "backwards"}).onfinish = () => {
    e.remove(); if (own !== round) return; aloft--; land(); to.animate([{transform: "none"}, {transform: "scale(1.18)"}, {transform: "none"}], 220);
    if (!aloft && !playing()) rest(); // Darauf hat das Ende gewartet
  };
}
const progress = () => state.goals?.map(g => ({have: g.have, done: [...g.done || []]}));
/* Verteilt auf die Aufgaben, was ein Wort oder Extra gebracht hat. was: Stand vorher aus progress(), letters: Feld → was dort lag, cells: abgeräumte Felder, hits: getroffene Hindernisse, cold: davon im Eis, wet: gegossene Felder, bee: Hier saß die Biene, time: wann das Feld platzt */
function collect(was, {letters, cells, hits, cold, wet, last, bee, time = () => 0}) {
  state.goals.forEach((g, i) => {
    let more = g.have - was[i].have; if (more <= 0 || g.type === "seed") return; const li = $("goals").children[i], art = g.type === "dry" ? DROP : g.type === "bee" ? THING.honey : g.type === "chain" ? THING[BLOOM] : goalArt({...g, done: null});
    if (LIST.has(g.type)) { // Auf einer Liste hat jeder Fund seine Stelle
      const left = [...cells]; return g.done.forEach((d, n) => {
        if (!d || was[i].done[n]) return; const k = g.type === "name" ? left.findIndex(c => letters[c] === g.what[n]) : -1, c = k < 0 ? last : left.splice(k, 1)[0], key = `${i}:${n}`; onWay.add(key); countGoals();
        carry(c, li.querySelectorAll(".pic i")[n], g.type === "name" ? goalArt({type: "letter", what: g.what[n]}) : THING.star, time(c), () => { onWay.delete(key); have[i]++; chime(12 + n); });
      });
    }
    const from = g.type === "letter" ? cells.filter(c => letters[c] === g.what) : g.type === "dry" ? [...wet] : g.type === "frost" ? [...cold] : g.type === "weed" ? [...hits, ...cells].filter(c => letters[c] === WEED) : hits.filter(c => g.type === "block" ? letters[c] === ICE[0] : g.type === "root" ? letters[c] === ROOTS[0] : g.type === "gnome" ? GNOMES.includes(letters[c]) : g.type === "bud" && letters[c] === BUDS[0]);
    if (!from.length) return carry(g.type === "bee" ? bee : last, li, g.type === "long" ? THING.star : art, time(last), () => { have[i] += more; }); from.length = Math.min(from.length, more, 8);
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
  const at = Math.floor(state.goal === 0 ? pot : state.score), of = state.goal === 0 ? perCoin() : state.goal; // Endlos (goal 0): nur der Stand bis zur nächsten Münze
  countUp(at); if (state.goals) countGoals(); $("goal").textContent = ` / ${num(of)}`; $("count").textContent = num(state.count); $("plate").style.setProperty("--part", Math.min(1, at / of) || 0); renderRace();
  const {longest, best} = state, chip = (tag, l) => { const e = document.createElement(tag), b = document.createElement("b"); b.textContent = l.points; e.append(l.word, b); return e; };
  $("records").hidden = !longest && !solo; $("records").classList.toggle("same", longest?.n === best?.n); if (!longest) { $("longest").textContent = "–"; $("longest").style.setProperty("--n", 1); $("longest-points").textContent = $("best").textContent = $("best-points").textContent = ""; }
  if (longest) for (const [id, l] of [["longest", longest], ["best", best]]) {
    if (id === "longest" && solo && lively && $(id).textContent !== l.word && !calm.matches) $(id).animate([{transform: "none"}, {transform: "scale(1.18)"}, {transform: "none"}], {duration: 460, delay: 300, easing: "ease-out"});
    $(id).textContent = l.word; $(id).style.setProperty("--n", l.word.length); $(`${id}-points`).textContent = l.points;
  }
  const rest = state.last.filter(l => l.n !== longest?.n && l.n !== best?.n).slice(0, 10); if (solo && best && best.n !== longest.n) rest.unshift(best);
  $("last").replaceChildren(...rest.flatMap(l => { const e = chip("li", l); if (l === best) { e.className = "best"; e.setAttribute("aria-label", T.bestLabel(l)); } return [e, " "]; }));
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
/* Die Biene gehört zu ihrem Stein und fällt mit ihm. Wird er gebraucht, fliegt sie auf und setzt sich auf den nächsten, sobald der liegt. */
let roost = null, flier = null; // roost: Auf diesem Stein sitzt sie oder dorthin ist sie unterwegs. flier: solange sie in der Luft ist
const beeOn = tile => { const [bee, honey] = ["bee", "nectar"].map(k => make("span", k)); bee.innerHTML = THING.bee; honey.innerHTML = `<svg viewBox="0 0 40 40" aria-hidden="true">${NECTAR}</svg>`; tile.firstChild.append(honey, bee); return tile; }, beeOff = tile => tile.querySelectorAll(".bee,.nectar").forEach(e => e.remove()); // Unter der Biene läuft Honig über den Stein, daran sieht man, zu welchem sie gehört
const midair = () => { const e = make("div", "tile flier"); e.append(make("i")); beeOn(e).querySelector(".nectar").remove(); return e; };
function showBee() {
  const to = state?.goals && state.bee >= 0 ? tiles[state.bee] : null; if (to === roost && (to || !flier)) return; const own = round;
  if (!flier) { const at = k => +roost.style.getPropertyValue(k); flier = midair(); place(flier, roost ? at("--r") * SIZE + at("--c") : (SIZE >> 1) - 2 * SIZE); $("field").append(flier); if (roost) { beeOff(roost); sound.buzz(); } }
  roost = null; if (to && !lies(state.bee)) return; const e = flier, off = [+e.style.getPropertyValue("--c"), +e.style.getPropertyValue("--r")], goal = to ? state.bee : off[0] - 3 * SIZE, far = Math.hypot(goal % SIZE - off[0], Math.floor(goal / SIZE) - off[1]), ms = calm.matches ? 0 : 420 + 60 * far;
  if (to && goal % SIZE < off[0]) e.classList.add("leftward"); else e.classList.remove("leftward"); e.offsetWidth; place(e, goal, ms); if (!calm.matches && to) e.firstChild.animate([{transform: "none"}, {transform: "translateY(-55%) scale(1.25)", offset: .5}, {transform: "none"}], {duration: ms, easing: "ease-in-out"});
  roost = to; if (!to) flier = null; pause(ms).then(() => { if (!to) return e.remove(); if (own !== round || flier !== e || roost !== to) return; e.remove(); flier = null; beeOn(to).querySelector(".bee").classList.toggle("leftward", e.classList.contains("leftward")); });
}
/* Trockene Erde liegt unter den Buchstaben. Ist sie gegossen, wird sie zu normalem Boden. */
function soak(cells, time) {
  const own = round; cells.forEach(c => setTimeout(() => { const e = $("ground").querySelector(`[data-c="${c}"]`); if (own !== round || !e) return; delete e.dataset.c; e.classList.add("wet"); setTimeout(() => e.remove(), 500); sound.soak(); spray(c % SIZE + .5, (c / SIZE | 0) + .5, 7, ["#2b8cf5", "#8fd2f7"], {speed: 3.500, size: .1, life: 600, kinds: ["drop"]}); }, calm.matches ? 0 : time(c)));
}
/* Sind alle Wurzeln weg, welken die Ranken */
const wither = (list, start) => list.forEach((t, i) => crack(t, true, start + i * 45));
const lies = cell => { const t = tiles[cell]; return !!t && t.at === cell && !t.lock && !t.fall; };
function clearField() { dim(); round++; moving = 0; chosen = ""; wish = null; $("board").classList.remove("aim"); holds = Array(SIZE).fill(0); armed.clear(); jumps = []; onWay.clear(); aloft = 0; flier?.remove(); roost = flier = null; [...tiles, ...queue].forEach(t => t?.remove()); tiles = []; queue = []; busy = frozen = true; streak = 0; clearBits(); document.querySelectorAll(".cheer,.plus,.flying").forEach(e => e.remove()); }
/* moves: {from, to, way}, siehe collapse in regeln.js. Ordnet die Steine sofort neu, gefallen wird erst nach release. Der unterste neue Stein einer Spalte ist der, der schon über dem Feld wartet,
   die übrigen bleiben unsichtbar, bis sie an der Reihe sind. */
function shift(moves) {
  const next = [], hide = (t, col) => { t.at = -1; place(t, col - 3 * SIZE); return t; };
  for (const m of moves) {
    const col = m.to % SIZE, before = m.way && m.from >= 0 && tiles[m.from];
    if (m.from >= 0) next[m.to] = tiles[m.from];
    else if (m.from === col - SIZE && queue[col]) { // Den Buchstaben sieht man noch nicht, er steht erst jetzt fest
      const t = next[m.to] = queue[col], as = makeTile(state.cells[m.to]); queue[col] = null; as.remove();
      t.className = as.className; t.kind = as.kind; t.firstChild.replaceChildren(...as.firstChild.childNodes); t.removeAttribute("aria-hidden"); if (state.goals) hide(t, col);
    }
    else next[m.to] = hide(makeTile(state.cells[m.to]), col);
    if (m.way) next[m.to].way = [...before && before.at !== m.from ? before.way || [before.at < 0 ? (topRow(col) - 1) * SIZE + m.from % SIZE : before.at] : [], ...m.way]; // Fällt er noch vom Zug davor, geht es von dort aus weiter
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
/* Alle Felder, die ein Zug in Bewegung bringt. Fällt etwas schräg, gehören beide Spalten dazu. */
const tossed = moves => moves.flatMap(m => m.from === m.to ? [] : [m.to, ...m.way?.filter(c => c >= 0) || []]);
function hold(cols) { dim(); busy = true; moving++; for (const c of cols) holds[c]++; }
function release(cols) { moving--; drop(cols.filter(c => !--holds[c])); rest(); }
/* Lässt einen Stein seinem Weg folgen, auch schräg. way: sein Feld nach jedem Schritt, to setzt ihn ans Ziel. Neue Steine (fresh) sieht man erst, wenn sie losfallen, andere starten, wo sie gerade zu sehen sind. Liefert die Dauer. */
const FALL_STEP = 62; // Millisekunden je Feld
function trickle(tile, way, size, to, fresh = false) {
  if (calm.matches) { to(); return 0; } const from = getComputedStyle(tile).transform, start = way.findIndex(c => c !== way[0]) - 1, ms = FALL_STEP * (way.length - 1);
  const frames = way.map((c, i) => ({transform: `translate(${(c % size + size) % size * 100}%,${Math.floor(c / size) * 100}%)`, opacity: +(i > start || !fresh)})); if (!fresh) frames[0].transform = from;
  to(); tile.glide = tile.animate(frames, {duration: ms}); return ms;
}
/* Je weiter der Weg, desto länger der Fall. */
function drop(cols) {
  const own = round, falling = cols.map(col => Array.from({length: SIZE}, (_, r) => r * SIZE + col).filter(c => tiles[c] && tiles[c].at !== c)).filter(l => l.length);
  for (const cells of falling) {
    const col = cells[0] % SIZE, top = topRow(col), fresh = cells.filter(c => tiles[c].at < 0 && !tiles[c].way), n = fresh.length; if (!n) continue;
    fresh.forEach((c, i) => { tiles[c].at = (i - n + top) * SIZE + col; place(tiles[c], tiles[c].at); if (top && !calm.matches) tiles[c].firstChild.animate([{opacity: 0}, {opacity: 1}], 170 + 45 * n); }); // Beginnt das Feld weiter unten, tauchen sie aus dem Himmel auf
    if (queue[col]) place(queue[col], col - (n + 1) * SIZE); // Der nächste Stein rückt mit nach
  }
  if (falling.length) $("field").offsetWidth;
  for (const cells of falling) {
    const id = ++falls, own2 = cells.map(c => tiles[c]), col = cells[0] % SIZE, n = cells.filter(c => tiles[c].at < topRow(col) * SIZE && !tiles[c].way).length; let longest = 0; moving++;
    if (n && queue[col]) place(queue[col], col - SIZE, 170 + 45 * n);
    for (const c of cells) {
      const t = tiles[c]; t.fall = id;
      if (t.glide?.playState === "running") t.way ??= Array.from({length: Math.floor((c - t.at) / SIZE) + 1}, (_, i) => t.at + i * SIZE); // Noch unterwegs: Der neue Weg schließt an
      if (t.way) { longest = Math.max(longest, trickle(t, t.way.at(-1) === c ? t.way : [...t.way, c], SIZE, () => place(t, c), t.at < 0)); t.at = c; t.way = null; continue; }
      const ms = 170 + 45 * Math.floor((c - t.at) / SIZE); longest = Math.max(longest, ms); place(t, c, ms); t.at = c;
    }
    pause(longest).then(() => { if (own !== round) return; for (const t of own2) if (t.fall === id) t.fall = 0; moving--; rest(); });
  }
}
/* Was sich auf dem Feld verwandelt hat, sieht man erst, wenn es liegt: Samen und Knospen blühen auf, Unkraut breitet sich aus, Raupen werden zu Schmetterlingen, Wichtel springen, Buchstaben frieren ein oder tauen auf. */
let jumps = []; // Sprünge der Wichtel, die noch zu zeigen sind: {from, to}
function polish() {
  if (!state?.goals) return; const waiting = jumps.filter(j => !lies(j.from) || !lies(j.to)), later = new Set(waiting.flatMap(j => [j.from, j.to])), landing = jumps.filter(j => !waiting.includes(j)); jumps = waiting;
  tiles.forEach((t, c) => {
    if (!lies(c) || later.has(c)) return; const now = state.cells[c]; if (t.kind !== now) change(t, c, now, landing.find(j => j.to === c)); if (Rules.isCold(state, c)) freeze(tiles[c], true); else melt(tiles[c]);
  }); showBee();
}
function change(t, to, now, jump, c = to) { // c: Dort sieht man den Stein noch, wenn er erst auf dem Weg nach to ist
  const next = makeTile(now); next.at = c; place(next, c); tiles[to] = next; t.remove();
  if (now === BLOOM) { spray(c % SIZE + .5, (c / SIZE | 0) + .5, 16, ["#ff6b9d", "#ffb3cf", "#ffd23c"], {speed: 4.500, size: .1, life: 800}); chime(9); chime(14, .1); const i = state.goals.findIndex(g => g.type === "seed"); if (i >= 0) carry(c, $("goals").children[i], THING[BLOOM], 180, () => { have[i] = Math.min(state.goals[i].have, have[i] + 1); }); }
  if (t.kind === BUDS[0]) { const [x, y] = [c % SIZE + .5, (c / SIZE | 0) + .5]; sound.bud(true); bit("glow", x, y, "#ffc4da", {size: 1.500, life: 460}); spray(x, y, 18, ["#ff74a6", "#ffc4da", "#fff"], {speed: 5, size: .13, life: 900, kinds: ["drop", "drop", "twinkle"]}); }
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
  showHay(); if (aloft && !playing()) return; // Erst kommt alles an, dann geht das Spiel zu Ende
  const seat = state.bee, swapped = playing() ? Rules.offer(lex, state) : []; if (state.bee !== seat) { save(); showBee(); } if (swapped.length) { save(); frozen = false; say("", T.newLetters); for (const c of swapped) turn(c, state.cells[c]); return; } // Danach ist settle noch einmal dran
  const dead = playing() ? Rules.mend(lex, state) : -1;
  if (dead >= 0) { save(); frozen = false; turn(dead); return; } // Danach ist settle noch einmal dran
  if (state.goals && !aloft) tally(); if (Rules.due(state)) return outro();
  const on = playing(); if (!on && chosen) equip(""); if (solo && !on) return finale();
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
