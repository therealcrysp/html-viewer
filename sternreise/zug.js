"use strict";
/* ---------- Zug ---------- */
/* Eine Aufgabe ist erfüllt */
function reached(li) {
  sound.goal(); if (calm.matches || !li) return; li.animate([{transform: "none"}, {transform: "scale(1.35) rotate(-4deg)", offset: .35}, {transform: "none"}], {duration: 520, easing: "ease-out"}); const b = li.getBoundingClientRect();
    for (let i = 0; i < 14; i++) { const e = make("i", "pop"), a = i / 14 * 6.283, far = around(34, 78); e.style.cssText = `position:fixed;z-index:6;left:${b.left + b.width / 2 - 5}px;top:${b.top + b.height / 2 - 5}px;--c:${PARTY[i % 8]}`; $("game").append(e); e.animate([{transform: "scale(1.2)", opacity: 1}, {transform: `translate(${Math.cos(a) * far}px,${Math.sin(a) * far * .7}px) rotate(${around(-300, 300)}deg) scale(.3)`, opacity: 0}], {duration: around(500, 850), easing: "cubic-bezier(.1,.7,.4,1)", fill: "forwards"}).onfinish = () => e.remove(); }
}
/* Zeigt eine Runde: Gruppen abräumen, Extras zünden, nachrutschen */
async function show(step, n, from) {
  const own = round, was = tiles.map(t => t?.kind); if (step.sunk) { await sinkDown(step.sunk); if (own !== round) return; } const under = new Set((step.sunk || []).map(m => m.to)), before = tiles, walk = b => { b.tile = before[b.cell]; if (b.partner >= 0) b.mate = before[b.partner]; b.tiles = b.cells.map(c => before[c]); b.next.forEach(walk); }; step.blasts.forEach(walk);
  thawing = new Set((step.thaws || []).map(c => before[c])); // Von diesen Steinen verschwindet nur das Eis
  heat = n; if (n > 1) shimmer(n); if (n > 2) { cheer(T.praise[Math.min(3, n - 3)]); sound.cheer(n); }
  if (n < 3) for (const m of step.made) if (m.kind === Rules.RAINBOW || m.kind === Rules.NOVA) cheer(NAME[m.kind] + "!");
  for (const g of step.groups) { sound.pop(n, g.cells.length); if (g.cells.length > record[0]) record = [g.cells.length, g.color]; } if (step.made.length) sound.made();
  if (!state.goals || !step.dry) step.eaten.forEach(c => feed(before[c])); if (state.goals && !step.dry && step.eaten.length) setTimeout(() => { if (own === round) topUp($("tank"), Rules.refill([step])); }, 750); tiles = [...before];
  for (const g of step.groups) { g.cells.forEach((c, i) => g.kind && !thawing.has(before[c]) ? merge(before[c], c, g.at) : burst(before[c], i * 32)); plus(`+${g.points}`, g.cells, TINT[g.color]); }
  if (step.blasts.length) plus(`+${step.points}`, [step.blasts[0].cell]);
  if (state.goals) {
    for (const {cell, left} of step.chips) if (left) crack(before[cell], left); else if (!under.has(cell)) crumble(before[cell], was[cell] === SHIELD ? 160 + 30 * around(0, 6) : 90);
    if (step.chips.some(x => !x.left && was[x.cell] === SHIELD)) { sound.shield(); if (!calm.matches) $("board").animate([0, -4, 4, -3, 0].map(x => ({transform: `translateX(${x}px)`})), 300); } sweepUp(step.swept);
    state.goals.forEach((g, i) => { // Höchstens fünf fliegen je Runde los, der letzte bringt den Rest mit
      let more = step.have[i] - sent[i]; if (more <= 0) return; const off = test => was.flatMap((l, c) => l && test(l) && (step.thaws.includes(c) || !step.moves.some(m => m.from === c)) ? [c] : []);
      const from = g.type === "color" ? off(l => melt(l) === g.what) : g.type === "pod" ? step.home : g.type === "code" ? step.groups.filter(x => g.what.slice(sent[i], step.have[i]).includes(x.color)).map(x => x.cells[1]) : g.type === "form" ? step.made.map(m => m.cell) : g.type === "energy" ? step.eaten : g.type === "score" ? [] : g.type === "dust" ? step.swept : g.type === "frost" ? step.thaws : g.type === "imp" ? step.chips.map(x => x.cell).filter(c => IMPS.includes(was[c])) : off(l => (g.type === "slime" ? [SLIME] : g.type === "core" ? CORES : BLOCKS).includes(l));
      sent[i] = step.have[i]; from.length = Math.min(from.length, more, 5); if (!from.length) return gain(i, more);
      from.forEach((c, n) => { const part = n < from.length - 1 ? 1 : more; more -= part; carry(c, i, g.type === "code" ? goalArt({type: "color", what: step.groups.find(x => x.cells.includes(c)).color}) : $("goals").children[i].firstChild.outerHTML, part, n * 60); });
    });
    for (const c of step.home) { sparks(c); before[c]?.remove(); } if (step.home.length) sound.pod(); if (!step.dry && step.eaten.length) sound.fuel();
  }
  shown += step.points; stats(); drip(step.points, step.blasts[0]?.cell ?? step.groups[0]?.cells[1] ?? step.home?.[0] ?? 0);
  const b = step.blasts[0], made = step.made[0], news = [n > 1 && (state.wild ? T.chainOf(n) : T.chainTimes(step.factor)), b && (b.turn ? T.allOf(b.turn) : b.carry ? T.cometWith(b.carry) : b.count ? T.threeComets : NAME[b.kind]), made && `${formOf(made.kind).title}: ${NAME[made.kind]}!`, step.eaten.length && (state.goals ? T.fuelPlus(Rules.refill([step])) : T.energy), step.home?.length && T.podSaved, state.goals && step.chips.some(x => !x.left && was[x.cell] === SHIELD) && T.shieldDown].filter(Boolean);
  say(`+${num(shown - from)}`, news.join(" · "), "good");
  const all = step.blasts.map(async (b, i) => { if (i) await beat(Math.min(i * 130, 900)); return fire(b); }); /* Mehrere zünden kurz nacheinander */ if (step.groups.length) all.push(beat(step.made.length ? 190 : 240)); if (step.home?.length) all.push(beat(260));
  if (step.made.length) all.push((async () => { await beat(170); if (own !== round) return; for (const m of step.made) { const t = tiles[m.cell] = makeTile(m.kind, m.cell); sparks(m.cell); if (!calm.matches) t.firstChild.animate([{transform: "scale(0)"}, {transform: "scale(1.3)", offset: .7}, {transform: "none"}], {duration: 240, easing: "ease-out"}); } })());
  await Promise.all(all); if (own !== round) return;
  await drop(step.moves, step.cells); if (own !== round) return; showHay(step.hay);
}
/* Magma sinkt: Was darunter liegt, verbrennt, und das Magma nimmt seinen Platz ein. */
async function sinkDown(sunk) {
  const own = round, ms = calm.matches ? 0 : 300 * pace(); sound.magma(); tiles = [...tiles];
  for (const {from, to} of sunk) {
    const t = tiles[from], old = tiles[to], x = from % SIZE + .5, y = (from / SIZE | 0) + .5; tiles[from] = undefined; if (!t) continue; if (to < 0) { crumble(t, 60); continue; }
    if (old) { old.style.zIndex = 0; if (calm.matches) old.remove(); else old.firstChild.animate([{filter: "none"}, {filter: "brightness(1.8) sepia(1) saturate(5) hue-rotate(-20deg)", offset: .5}, {filter: "brightness(.4)", transform: "scale(.5)", opacity: 0}], {duration: ms, fill: "forwards"}).onfinish = () => old.remove(); }
    tiles[to] = t; t.style.zIndex = 1; place(t, to, ms, "ease-in"); spray(to % SIZE + .5, (to / SIZE | 0) + .5, 10, DUST[MAGMA], {wait: ms * .6, speed: 4, size: .11, life: 620}); bit("glow", x, y + .5, "#ff7a1f", {size: 1.3, life: 420});
  }
  await pause(ms); if (own === round) for (const t of tiles) if (t) t.style.zIndex = "";
}
/* Frostlinge springen davon. Wo einer war, friert der Stein ein, mit dem er getauscht hat. */
async function hopOff(leaps) {
  const own = round, ms = calm.matches ? 0 : 380 * pace(), cold = []; sound.imp();
  for (const l of leaps) { const imp = tiles[l.from], stone = tiles[l.to]; tiles[l.to] = imp; tiles[l.from] = stone; imp.style.zIndex = 3; if (l.cold) cold.push([stone, l.from]); place(imp, l.to, ms, "ease-in-out"); place(stone, l.from, ms, "ease-in-out"); if (!calm.matches) imp.firstChild.animate([{transform: "none"}, {transform: "translateY(-45%) scale(1.35) rotate(-14deg)", offset: .5}, {transform: "none"}], {duration: ms, easing: "ease-out"}); }
  await pause(ms); if (own !== round) return; for (const l of leaps) tiles[l.to].style.zIndex = "";
  if (cold.length) sound.freeze(); for (const [stone, c] of cold) { dress(stone, state.cells[c] && isIce(state.cells[c]) ? state.cells[c] : stone.kind.toUpperCase()); spray(c % SIZE + .5, (c / SIZE | 0) + .5, 9, FROSTY, {speed: 3, size: .09, kinds: ["twinkle", "dot"]}); if (!calm.matches) stone.lastChild.animate([{transform: "scale(1.16)", filter: "brightness(1.7)"}, {transform: "none", filter: "none"}], 260); }
  await beat(160);
}
/* Ist das Spiel zu Ende, zünden alle übrigen Extras. wrap rechnet das aus, encore zeigt es. Ist das Level geschafft, kommen vorher neue dazu */
function wrap() { const ends = []; for (;;) { const gifts = Rules.salute(state), r = Rules.finale(state); if (!r.ok) return ends; ends.push({...r, gifts}); } }
async function encore(ends) {
  const own = round;
  for (const {steps, gifts, done} of ends) {
    await arrived(); if (own !== round) return; cheer(done ? T.finale : T.allOut); say("", gifts.length ? T.spare(gifts.length) : done ? T.lastExtras : T.lastChance);
    if (gifts.length) { await present(gifts); if (own !== round) return; } sound.last();
    for (const l of tiles) if (l && Rules.isExtra(l.kind) && !calm.matches) l.firstChild.animate([{transform: "none"}, {transform: "scale(1.45) rotate(-9deg)"}, {transform: "scale(1.3) rotate(9deg)"}, {transform: "scale(1.5) rotate(-9deg)"}, {transform: "scale(1.2)"}], {duration: 720, easing: "ease-in-out"});
    await pause(760); if (own !== round) return; const old = shown; for (const [i, step] of steps.entries()) { await show(step, i + 1, old); if (own !== round) return; }
    if (playing()) { cheer(T.goesOn); sound.cheer(3); say("", T.saved); }
  }
}
/* Tauscht a mit b oder zündet a. */
async function act(a, b) {
  const own = round, from = shown; wake(); select(-1); busy = true;
  const result = b === undefined ? Rules.tap(state, a, help) : Rules.play(state, a, b, help), ends = result.ok ? wrap() : [];
  if (result.ok) { earn([result, ...ends].reduce((n, r) => n + r.points, 0)); jot([result, ...ends]); } // Der Stand ist damit schon fertig, die Anzeige holt nach
  if (b !== undefined) {
    const [x, y] = [tiles[a], tiles[b]], ms = calm.matches ? 0 : 130 * pace(), swap = (p, q) => { place(x, p, ms, "ease-in-out"); place(y, q, ms, "ease-in-out"); }; if (!x || !y || !Rules.loose(x.kind) || !Rules.loose(y.kind)) { busy = false; return idle(); } x.style.zIndex = 1;
    if (result.ok) { save(); tiles[a] = y; tiles[b] = x; } swap(b, a); sound[result.ok ? "swap" : "no"](); if (!calm.matches) for (const t of [x, y]) t.firstChild.animate([{transform: "none"}, {transform: Math.abs(a - b) > 1 ? "scale(.86,1.16)" : "scale(1.16,.86)"}, {transform: "none"}], {duration: ms + 60}); await pause(ms); if (own !== round) return;
    if (!result.ok) { swap(a, b); await pause(ms); if (own !== round) return; x.style.zIndex = ""; return settle(); }
    x.style.zIndex = "";
  } else if (!result.ok) { busy = false; return idle(); } else save();
  if (state.goals) { gauge--; stats(); } // Der Zug ist verbraucht, nachgetankt wird, sobald Energie ankommt
  for (const [i, step] of result.steps.entries()) { await show(step, i + 1, from); if (own !== round) return; }
  if (result.help) { shown += result.help; drip(result.help, 0); $("info").textContent = [$("info").textContent, T.catchUp(result.help)].filter(Boolean).join(" · "); }
  if (result.leaps?.length) { await hopOff(result.leaps); if (own !== round) return; }
  if (result.spread.length) { // Jeder Schleim verschluckt einen Stein
    for (const c of result.spread) { tiles[c]?.remove(); const t = tiles[c] = makeTile(SLIME, c); if (!calm.matches) t.animate([{opacity: 0}, {opacity: 1}], 200); spray(c % SIZE + .5, (c / SIZE | 0) + .5, 12, DUST.s, {speed: 4, size: .12, kinds: ["dot"]}); }
    sound.slime(); need = state.goals.map(g => g.need); countGoals(); await beat(220); if (own !== round) return;
  }
  await encore(ends); if (own !== round) return;
  heat = 1; if (!ends.length && result.chain > 3) { say(`+${result.points}`, result.chain > 5 ? T.praise[3] : T.strongChain, "good"); }
  sayTimer = setTimeout(hint, ends.length ? 2600 : 1800); await settle();
}
/* Level geschafft: Der übrige Treibstoff fliegt aus dem Tank ins Feld, wo er einschlägt, liegt ein Extra */
async function present(gifts) {
  const own = round, from = $("tank").getBoundingClientRect(), gap = Math.min(150, 1700 / gifts.length);
  await Promise.all(gifts.map(async ({cell, kind}, i) => {
    if (!calm.matches) await pause(260 + i * gap); if (own !== round) return; gauge--; stats(); const old = tiles[cell], to = old.getBoundingClientRect(), x = from.left + from.width / 2 - 17, y = from.top + from.height / 2 - 17, dx = to.left + to.width / 2 - 17 - x, dy = to.top + to.height / 2 - 17 - y;
    if (!calm.matches) { const e = make("div", "flying"); e.innerHTML = ENERGY; e.style.cssText = `left:${x}px;top:${y}px`; $("game").append(e); await e.animate([{transform: "scale(.6)"}, {transform: `translate(${dx * .3 + around(-40, 40)}px,${dy * .3 - 10}px) scale(1.5)`, offset: .4, easing: "ease-in"}, {transform: `translate(${dx}px,${dy}px) scale(.9)`}], {duration: 420, easing: "ease-out"}).finished; e.remove(); if (own !== round) return; }
    old.remove(); const t = tiles[cell] = makeTile(kind, cell); sound.gift(i); sparks(cell); if (!calm.matches) t.firstChild.animate([{transform: "scale(0) rotate(-60deg)"}, {transform: "scale(1.45) rotate(10deg)", offset: .6}, {transform: "none"}], {duration: 300, easing: "ease-out"});
  }));
  if (own === round) await pause(200);
}
/* Aufholhilfe: Wer mehr als eine Figur vor sich hat, bekommt je Zug bis zu 5 Punkte dazu, aber nie so viel, dass er damit vorn liegt. */
function help(points) {
  if (solo || !race || !room?.players) return 0;
  const others = room.players.filter(p => p.id !== me && !p.gone).map(p => p.score), ahead = others.filter(s => s > state.score).length, gap = Math.max(...others) - state.score;
  return ahead > 1 ? Math.max(0, Math.min(gap / 40, 5, gap - points)) : 0;
}

/* Eingabe: über einen Stein wischen oder zwei Nachbarn nacheinander antippen. Extras zünden beim Antippen. */
function select(cell) { tiles[chosen]?.classList.remove("on"); chosen = cell; tiles[cell]?.classList.add("on"); }
function wish(a, b) { // Während noch etwas fällt, wartet der Zug. Gemerkt werden die Steine, nicht die Felder
  if (!busy) return act(a, b);
  const list = b === undefined ? [tiles[a]] : [tiles[a], tiles[b]]; if (list.every(t => t?.isConnected)) queued = list;
}
const spot = e => { const b = $("field").getBoundingClientRect(); return [(e.clientX - b.left) / b.width * SIZE, (e.clientY - b.top) / b.height * SIZE]; };
const cellAt = ([x, y]) => x < 0 || y < 0 || x >= SIZE || y >= SIZE ? -1 : Math.floor(y) * SIZE + Math.floor(x);
const board = $("board");
board.addEventListener("pointerdown", e => {
  if (drag || !playing() || !$("over").hidden || e.button) return;
  const at = spot(e), cell = cellAt(at); if (cell < 0 || !tiles[cell]) return;
  if (armed) { if (busy) { queued = Object.assign([tiles[cell]], {kind: armed}); return; } return void insert(cell, armed); }
  if (!Rules.loose(tiles[cell].kind)) return;
  try { board.setPointerCapture(e.pointerId); } catch (err) {}
  wake(); drag = {id: e.pointerId, at, cell};
});
board.addEventListener("pointermove", e => {
  if (drag?.id !== e.pointerId) return;
  const [x, y] = spot(e), dx = x - drag.at[0], dy = y - drag.at[1]; if (Math.max(Math.abs(dx), Math.abs(dy)) < .38) return;
  const {cell} = drag, step = Math.abs(dx) > Math.abs(dy) ? Math.sign(dx) : Math.sign(dy) * SIZE, to = cell + step; drag = null; select(-1);
  if (to >= 0 && to < SIZE * SIZE && Rules.near(cell, to) && tiles[to] && Rules.loose(tiles[to].kind)) wish(cell, to); else idle();
});
board.addEventListener("pointerup", e => {
  if (drag?.id !== e.pointerId) return; const {cell} = drag; drag = null;
  if (chosen >= 0 && chosen !== cell && Rules.near(chosen, cell)) { const from = chosen; select(-1); return wish(from, cell); }
  if (tiles[cell]?.kind && Rules.isExtra(tiles[cell].kind)) { select(-1); return wish(cell); }
  if (!busy) { sound.pick(); select(chosen === cell ? -1 : cell); } idle();
});
board.addEventListener("pointercancel", e => { if (drag?.id === e.pointerId) { drag = null; idle(); } });
board.addEventListener("touchstart", e => { if (!e.target.closest("button")) e.preventDefault(); }, {passive: false});
