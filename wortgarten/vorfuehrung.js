"use strict";
/* Das kleine Feld vor einem Level: Was darauf liegt, welches Wort vorgemacht wird und wie es aussieht. Ablauf und Finger stehen in gemeinsam/vorfuehrung.js. */
/* ABC und DEF stehen für die zwei kurzen Wörter der Sprache, GHIJ für das lange, ? für irgendeinen Buchstaben. Alles andere sind Zeichen wie in bauplaene.js. moves: Wege aus Feldnummern oder ein Extra, das gezündet wird.
   Wer etwas ändert: node --test tests/vorfuehrung.test.js prüft, ob jede Szene in allen Sprachen noch zeigt, was sie soll. */
const SCENES = {
  word: {rows: "????/ABC?/??D?/??EF", moves: [[4, 5, 6], [10, 14, 15]]},
  dew: {rows: "????/ABC?/????/????", moves: [[4, 5, 6]], hay: [5]},
  gift: {rows: "????/GHIJ/????/????", moves: [[4, 5, 6, 7], 7]},
  block: {rows: "????/ABC?/?22?/DEF?", moves: [[4, 5, 6], [12, 13, 14]]},
  seed: {rows: "????/?&??/ABC?/DEF?", moves: [[8, 9, 10], [12, 13, 14]]},
  bee: {rows: "????/ABC?/????/DEF?", moves: [[4, 5, 6], [12, 13, 14]], bee: 5},
  weed: {rows: "?ABC/????/#???/DEF?", moves: [[1, 2, 3], [12, 13, 14]], seed: 7}, // Erst weit weg, dann direkt daneben
  dry: {rows: "????/ABC?/?DEF/????", moves: [[4, 5, 6], [9, 10, 11]], dry: [5, 6, 9, 10]},
  bud: {rows: "????/ABC?/?(??/DEF?", moves: [[4, 5, 6], [12, 13, 14]]},
  frost: {rows: "????/ABC?/????/????", moves: [[4, 5, 6]], frost: [5]},
  root: {rows: "????/ABC?/=5=?/====", moves: [[4, 5, 6]]},
  worm: {rows: "????/ABC~/????/DEF?", moves: [[4, 5, 6], [12, 13, 14]]},
  chain: {rows: "????/ABC?/?EF?/D???", moves: [[4, 5, 6], [12, 9, 10]], goals: [{type: "chain", need: 9}]},
  gnome: {rows: "????/ABC?/?8??/DEF?", moves: [[4, 5, 6], [12, 13, 14]]},
  riddle: {rows: ".E../.A../?B?./DCF?", moves: [[5, 9, 13], [12, 13, 14]], dry: [9, 12, 13, 14], still: true} // Erst durch das eine Wort rutscht das andere zusammen
};
const TINY = createRules(SMALL, "leicht"), vocab = (all => TINY.lexicon(all, all, [], all))(readWords(T.demoWords.join(" "))); // Ein eigener kleiner Wortschatz, damit überall dasselbe nachfällt
let small = null, stones = [];
function layOut(key) {
  const {rows, seed = 1, dry, frost, hay = [], still, bee, goals = [{type: bee ? "bee" : "boom", need: 99}]} = SCENES[key], word = T.demoWords.join(""); let n = 0; const cells = [...rows.replaceAll("/", "")].map(l => l === "?" ? T.demoRest[n++] : l >= "A" && l <= "J" ? word["ABCDEFGHIJ".indexOf(l)] : l);
  const s = TINY.create(vocab, seed, {solo: true, extras: key === "gift", plan: {stage: 1, fuel: 99, cells, goals, still: true, dry}}); if (bee) s.bee = bee; if (!still) delete s.still; // Wie ein Rätsel, damit genau diese Buchstaben liegen
  s.hay = [...hay]; if (frost) s.frost = [...frost]; TINY.shine(vocab, s); return s;
}
function stageUp(key) {
  small = layOut(key); $("demo-ground").innerHTML = groundArt(SMALL, small.cells, small.dry); $("demo").classList.toggle("dusty", !!small.dry); $("demo-line").replaceChildren(); $("demo-field").replaceChildren();
  stones = small.cells.map((l, c) => l === EMPTY ? null : stoneAt(l, c)); for (const c of small.hay) { const e = make("span", "bale"); e.innerHTML = DROP; stones[c].firstChild.append(e); stones[c].classList.add("hay", "dew"); } small.frost?.forEach(c => freeze(stones[c])); if (small.bee >= 0) beeOn(stones[small.bee]); return SCENES[key].moves;
}
function stoneAt(kind, cell) { const t = tileOf(kind, BASE[kind]); putAt(t, cell); $("demo-field").append(t); return t; }
const thawOut = t => { t.cold = false; const e = t.querySelector(".rime"); if (calm.matches) e.remove(); else e.animate([{transform: "none"}, {transform: "scale(1.3) rotate(5deg)", opacity: 0}], {duration: 300, fill: "forwards"}).onfinish = () => e.remove(); };
async function mime(move) {
  const way = Array.isArray(move) ? move : null, old = [...small.cells], hay = small.hay, seat = small.bee, arid = small.dry || [], r = way ? TINY.play(vocab, small, move) : TINY.trigger(vocab, small, move), {hits, moves, leaps, thawed = [], eaten = [], swept, picked} = r, line = [], own = showing;
  await guide(way || [move], i => { if (way) setTimeout(() => {
    if (own !== showing) return; // Inzwischen läuft schon eine andere Vorführung
    const t = stones[way[i]]; t.classList.add("on"); t.style.setProperty("--hue", RAINBOW[i]); if (i === 2) t.style.setProperty("--ink", "#14233a"); if (!i) return;
    const [a, b] = [way[i - 1], way[i]].map(c => `${c % SMALL + .5} ${(c / SMALL | 0) + .5}`); line.push(`<path d="M${a}L${b}"${document.documentElement.dataset.look === "mono" ? "" : ` stroke="${RAINBOW[i]}"`}/>`); $("demo-line").innerHTML = line.join("");
  }, i && !calm.matches ? 150 : 0); });
  $("demo-line").replaceChildren(); let fly = null; if (way?.includes(seat)) { fly = midair(); putAt(fly, seat); $("demo-field").append(fly); beeOff(stones[seat]); lift(seat, "", THING.honey); } // Die Biene hat ihren Honig und wartet in der Luft
  const stay = new Set(moves.map(m => m.from)), gap = c => way ? Math.max(0, way.indexOf(c)) * 60 : 70 * (Math.abs(c % SMALL - move % SMALL) + Math.abs((c / SMALL | 0) - (move / SMALL | 0)));
  if (!way) for (const turn of [0, 90]) beam(move, turn); for (const c of thawed) { stones[c].classList.remove("on"); thawOut(stones[c]); }
  for (const c of hits) if (stay.has(c) && layersOf(old[c])) { const t = stones[c], next = thinner(old[c]); if (!next) continue; t.kind = next; t.firstChild.innerHTML = THING[next]; BUDS.includes(next) ? appear(t) : jolt(t); } // Eine Schicht oder ein Leben weniger
  for (const c of way || []) if (hay.includes(c)) lift(c, `+${TINY.DEW}`, DROP); if (eaten.length) stones.forEach(t => { if (t?.kind === WORM) jolt(t); });
  for (const c of arid) if (!small.dry.includes(c)) $("demo-ground").querySelector(`[data-c="${c}"]`)?.classList.add("wet");
  stones.forEach((t, c) => { if (!t || stay.has(c) && !(r.extra && c === way.at(-1))) return; const n = way ? way.indexOf(c) : -1; vanish(t, n >= 0 ? RAINBOW[n] : DUST[dustOf(old[c])][0], gap(c) + (eaten.includes(c) ? 250 : 0) + (swept.includes(c) ? 180 : 0)); });
  await linger(way ? 460 : 620); for (const {from, to} of moves) if (old[from] === BUDS[0] && small.cells[to] !== old[from]) { vanish(stones[from], DUST.bud[0]); stones[from] = appear(stoneAt(small.cells[to], from)); await linger(450); } // Die Knospe blüht auf
  if (r.extra) { stones[way.at(-1)] = appear(stoneAt(r.extra, way.at(-1))); await linger(350); }
  const drawn = [...small.cells], next = []; for (const {from, to} of [...leaps].reverse()) [drawn[from], drawn[to]] = [drawn[to], drawn[from]]; let end = 0;
  const falling = moves.map(m => { const t = next[m.to] = m.from >= 0 ? stones[m.from] : stoneAt(drawn[m.to], m.from); return [t, m]; }); stones = next; await linger(30);
  for (const [t, {from, to, way}] of falling) if (from !== to) { if (way) { end = Math.max(end, trickle(t, way, SMALL, () => putAt(t, to))); continue; } const ms = 200 + 70 * (Math.floor(to / SMALL) - Math.floor(from / SMALL)); end = Math.max(end, ms); putAt(t, to, ms); } await linger(end + 200);
  for (const {from, to} of leaps) { const [imp, stone] = [stones[from], stones[to]]; [stones[from], stones[to]] = [stone, imp]; leapTo(imp, stone, from, to); await linger(520); }
  stones.forEach((t, c) => { if (t && t.kind !== small.cells[c]) { vanish(t, DUST[small.cells[c]]?.[0] || "#ff922b"); stones[c] = appear(stoneAt(small.cells[c], c)); } }); // Unkraut wächst, Samen blüht, Raupe wird zum Schmetterling
  const link = small.goals[0].last; if (link) stones.forEach(t => t?.classList.toggle("wanted", t.kind === link)); // Damit beginnt das nächste Wort der Kette
  if (fly) { putAt(fly, small.bee, 640); if (!calm.matches) fly.firstChild.animate([{transform: "none"}, {transform: "translateY(-55%) scale(1.25)", offset: .5}, {transform: "none"}], {duration: 640, easing: "ease-in-out"}); await linger(680); fly.remove(); beeOn(stones[small.bee]); }
  small.frost?.forEach(c => { if (!stones[c].cold) { freeze(stones[c]); jolt(stones[c]); } }); await linger(200);
}
