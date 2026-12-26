"use strict";
/* Das kleine Feld vor einem Level: Was darauf liegt, welcher Zug vorgemacht wird und wie es aussieht. Ablauf und Finger stehen in gemeinsam/vorfuehrung.js. */
/* Zeichen wie in bauplaene.js, dazu die Steine a bis e. moves: [von, nach] tauscht, [Feld] zündet ein Extra. seed entscheidet, was nachfällt, und ist so gewählt, dass nichts von selbst zusammenpasst.
   Wer etwas ändert: node --test tests/vorfuehrung.test.js prüft, ob jede Szene noch zeigt, was sie soll. */
const SCENES = {
  swap: {rows: "ccad/daba/acac/ddcb", moves: [[5, 9]], seed: 104},
  energy: {rows: "edea/bbdd/babe/dcad", moves: [[5, 9]], seed: 453, hay: [10]},
  gift: {rows: "ecce/becc/ccbc/dedd", moves: [[6, 10], [10]], seed: 694},
  block: {rows: "ecdd/cece/d22c/bcdc", moves: [[1, 5], [6, 7]], seed: 452},
  slime: {rows: "acbd/cced/dbbe/sacb", moves: [[11, 15], [13, 14]], seed: 162}, // Erst daneben, dann getroffen
  pod: {rows: "cead/e&cb/abad/ccbb", moves: [[9, 13], [10, 14]], seed: 819, exits: [12, 13, 14, 15]},
  dust: {rows: "dabb/abad/bdee/debb", moves: [[9, 13], [5, 9]], seed: 111, dust: [5, 6, 9, 10]},
  frost: {rows: "cedc/cddc/eDea/cade", moves: [[1, 2], [13, 14]], seed: 40},
  core: {rows: "bdab/abaa/==u=/ecbb", moves: [[4, 5]], seed: 98},
  warp: {rows: "badd/eebc/dbcd/bece", moves: [[6, 7]], seed: 805, warps: [[13, 2]]},
  prism: {rows: "cacd/edba/aacw/cebb", moves: [[11, 10]], seed: 256},
  magma: {rows: "bcae/bmca/aece/bb3c", moves: [[5, 6], [8, 12]], seed: 698}, // Zur Seite lenken, dann sinkt es auf den Block
  imp: {rows: "eeaa/decd/cqed/daeb", moves: [[5, 6], [4, 5]], seed: 653},
  pull: {rows: "abbe/ebca/bcac/bdde", moves: [[4, 5], [5, 9]], seed: 829, pull: 2},
  riddle: {rows: "..e./.dca/ccac/acea", moves: [[6, 10], [10]], seed: 922, dust: [2, 6, 9, 10, 14], still: true}
};
const TINY = createRules(SMALL, "leicht"), HUE = l => TINT[melt(l)] || DUST[l]?.[0] || "#fff";
let small = null, stones = [];
function layOut(key) {
  const {rows, seed, dust, warps, pull, hay = [], still} = SCENES[key], cells = [...rows.replaceAll("/", "")];
  const s = TINY.create(seed, {plan: {stage: 1, fuel: 99, cells, goals: [{type: "score", need: 1e6}], still: true, seed, dust, warps, pull}}); if (!still) delete s.still; s.hay = [...hay]; return s; // Wie ein Rätsel, damit genau diese Steine liegen
}
function stageUp(key) {
  const {moves, dust, warps, exits, pull} = SCENES[key]; small = layOut(key); [$("demo-ground").innerHTML, $("demo-gates").innerHTML] = groundArt(SMALL, small.cells, {dust, warps, exits, pull});
  $("demo-field").replaceChildren(); stones = small.cells.map((l, c) => l && stoneAt(l, c)); for (const c of small.hay) { const e = make("span", "bale"); e.innerHTML = ENERGY; stones[c].firstChild.append(e); } return moves;
}
function stoneAt(kind, cell) { const t = make("div"); dress(t, kind); putAt(t, cell); $("demo-field").append(t); return t; }
async function mime([a, b]) {
  const swap = b !== undefined, result = swap ? TINY.play(small, a, b) : TINY.tap(small, a);
  await guide(swap ? [a, b] : [a], i => { if (!i) return; putAt(stones[a], b, 240); putAt(stones[b], a, 240); [stones[a], stones[b]] = [stones[b], stones[a]]; });
  for (const step of result.steps) await unfold(step);
  for (const {from, to, cold} of result.leaps) { await linger(250); const [imp, stone] = [stones[from], stones[to]]; [stones[from], stones[to]] = [stone, imp]; leapTo(imp, stone, from, to); await linger(500); if (cold) { dress(stone, small.cells[from]); jolt(stone); } }
  if (result.spread >= 0) { await linger(250); vanish(stones[result.spread], HUE(SLIME)); stones[result.spread] = appear(stoneAt(SLIME, result.spread)); await linger(300); }
}
/* Zeigt eine Runde: was sinkt, was verschwindet, was entsteht und was nachrutscht */
async function unfold({sunk = [], blasts, chips, thaws, home, swept, eaten, made, moves, cells}) {
  if (sunk.length) {
    await linger(200); for (const {from, to} of sunk) { const magma = stones[from]; stones[from] = null; vanish(stones[to], HUE(MAGMA), 160); stones[to] = magma; magma.style.zIndex = 1; putAt(magma, to, 340); } await linger(420);
  }
  const stay = new Set(moves.map(m => m.from)), fresh = new Set(made.map(m => m.cell)), far = c => Math.min(...blasts.map(b => 70 * (Math.abs(c % SMALL - b.cell % SMALL) + Math.abs((c / SMALL | 0) - (b.cell / SMALL | 0)))));
  for (const b of blasts) beam(b.cell, b.kind === TINY.ROW ? 0 : 90); for (const {cell, left} of chips) if (left) { dress(stones[cell], left); jolt(stones[cell]); }
  for (const c of thaws) { dress(stones[c], melt(stones[c].kind)); jolt(stones[c]); } for (const c of eaten) lift(c, `+${TINY.REFILL}`, ENERGY);
  for (const c of swept) for (const id of ["demo-ground", "demo-gates"]) $(id).querySelector(`[data-c="${c}"]`)?.classList.add("swept");
  stones.forEach((t, c) => { if (t && (!stay.has(c) || fresh.has(c))) { if (home.includes(c)) { putAt(t, c + SMALL, 400); if (calm.matches) t.remove(); else t.animate([{opacity: 1}, {opacity: 1, offset: .4}, {opacity: 0}], 400).onfinish = () => t.remove(); } else vanish(t, HUE(t.kind), blasts.length ? far(c) : 0); } });
  await linger(home.length ? 420 : 300); for (const {cell, kind} of made) stones[cell] = appear(stoneAt(kind, cell)); if (made.length) await linger(320);
  const next = []; let end = 0; for (const {from, to, path} of moves) { const t = next[to] = from < 0 ? stoneAt(cells[to], to) : stones[from]; if (!path.length) continue; putAt(t, to); if (!calm.matches) { travel(t, from, path, SMALL, 95, small.pull); end = Math.max(end, path.at(-1).at); } } stones = next; await linger(end * 95 + 150);
}
