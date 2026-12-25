"use strict";
/* ---------- Zug ---------- */
/* Eine Aufgabe ist erfüllt */
function reached(li) {
  setTimeout(() => { sound.goal(); if (calm.matches || !li) return; li.animate([{transform: "none"}, {transform: "scale(1.35) rotate(-4deg)", offset: .35}, {transform: "none"}], {duration: 520, easing: "ease-out"}); const b = li.getBoundingClientRect();
    for (let i = 0; i < 14; i++) { const e = make("i", "pop"), a = i / 14 * 6.283, far = around(34, 78); e.style.cssText = `position:fixed;z-index:6;left:${b.left + b.width / 2 - 5}px;top:${b.top + b.height / 2 - 5}px;--c:${PARTY[i % 8]}`; $("game").append(e); e.animate([{transform: "scale(1.2)", opacity: 1}, {transform: `translate(${Math.cos(a) * far}px,${Math.sin(a) * far * .7}px) rotate(${around(-300, 300)}deg) scale(.3)`, opacity: 0}], {duration: around(500, 850), easing: "cubic-bezier(.1,.7,.4,1)", fill: "forwards"}).onfinish = () => e.remove(); } }, calm.matches ? 0 : 480);
}
/* Zeigt eine Runde: Gruppen abräumen, Extras zünden, nachrutschen */
async function show(step, n, from) {
  const own = round, before = tiles, walk = b => { b.tile = before[b.cell]; if (b.partner >= 0) b.mate = before[b.partner]; b.tiles = b.cells.map(c => before[c]); b.next.forEach(walk); }; step.blasts.forEach(walk);
  heat = n; if (n > 1) shimmer(n); if (n > 2) { cheer(T.praise[Math.min(3, n - 3)]); sound.cheer(n); }
  if (n < 3) for (const m of step.made) if (m.kind === Rules.RAINBOW || m.kind === Rules.NOVA) cheer(NAME[m.kind] + "!");
  for (const g of step.groups) { sound.pop(n, g.cells.length); if (g.cells.length > record[0]) record = [g.cells.length, g.color]; } if (step.made.length) sound.made();
  step.eaten.forEach(c => feed(before[c])); if (state.goals && !step.dry) topUp($("meter"), Rules.refill([step])); tiles = [...before];
  for (const g of step.groups) { g.cells.forEach((c, i) => g.kind ? merge(before[c], c, g.at) : burst(before[c], i * 32)); plus(`+${g.points}`, g.cells, TINT[g.color]); }
  if (step.blasts.length) plus(`+${step.points}`, [step.blasts[0].cell]);
  if (state.goals) {
    const full = state.goals.map((g, i) => have[i] >= g.need); for (const {cell, left} of step.chips) if (left) crack(before[cell], left); else crumble(before[cell], 90);
    state.goals.forEach((g, i) => { // Höchstens fünf fliegen je Runde los, gezählt werden alle
      if (step.have[i] <= have[i]) return; const from = g.type === "color" ? before.flatMap((t, c) => t?.kind === g.what && !step.moves.some(m => m.from === c) ? [c] : []) : g.type === "pod" ? step.home : g.type === "code" ? step.groups.filter(x => g.what.slice(have[i], step.have[i]).includes(x.color)).slice(0, step.have[i] - have[i]).map(x => x.cells[1]) : g.type === "form" ? step.made.map(m => m.cell) : g.type === "energy" ? step.eaten : g.type === "score" ? [] : before.flatMap((t, c) => (g.type === "slime" ? t?.kind === SLIME : BLOCKS.includes(t?.kind)) && !step.moves.some(m => m.from === c) ? [c] : []);
      from.slice(0, 5).forEach((c, n) => carry(c, i, g.type === "code" ? goalArt({type: "color", what: before[c].kind}) : $("goals").children[i].firstChild.outerHTML, n * 60));
    });
    for (const c of step.home) { sparks(c); before[c]?.remove(); } if (step.home.length) sound.pod(); have = step.have; if (!step.dry) { gauge += Rules.refill([step]); if (step.eaten.length) sound.fuel(); }
    state.goals.forEach((g, i) => { if (!full[i] && have[i] >= g.need) reached($("goals").children[i]); });
  }
  shown += step.points; stats(); drip(step.points, step.blasts[0]?.cell ?? step.groups[0]?.cells[1] ?? step.home?.[0] ?? 0);
  const b = step.blasts[0], made = step.made[0], news = [n > 1 && (state.wild ? T.chainOf(n) : T.chainTimes(step.factor)), b && (b.turn ? T.allOf(b.turn) : b.carry ? T.cometWith(b.carry) : b.count ? T.threeComets : NAME[b.kind]), made && `${formOf(made.kind).title}: ${NAME[made.kind]}!`, step.eaten.length && (state.goals ? T.fuelPlus(Rules.refill([step])) : T.energy), step.home?.length && T.podSaved].filter(Boolean);
  say(`+${num(shown - from)}`, news.join(" · "), "good");
  const all = step.blasts.map(async (b, i) => { if (i) await beat(Math.min(i * 130, 900)); return fire(b); }); /* Mehrere zünden kurz nacheinander */ if (step.groups.length) all.push(beat(step.made.length ? 190 : 240)); if (step.home?.length) all.push(beat(260));
  if (step.made.length) all.push((async () => { await beat(170); if (own !== round) return; for (const m of step.made) { const t = tiles[m.cell] = makeTile(m.kind, m.cell); sparks(m.cell); if (!calm.matches) t.firstChild.animate([{transform: "scale(0)"}, {transform: "scale(1.3)", offset: .7}, {transform: "none"}], {duration: 240, easing: "ease-out"}); } })());
  await Promise.all(all); if (own !== round) return;
  await drop(step.moves, step.cells); if (own !== round) return; showHay(step.hay);
}
/* Tauscht a mit b oder zündet a. */
async function act(a, b) {
  const own = round, from = shown; wake(); select(-1); busy = true;
  const result = b === undefined ? Rules.tap(state, a, help) : Rules.play(state, a, b, help), ends = [], left = state.fuel;
  if (result.ok) { for (let r; ;) { const gifts = Rules.salute(state); r = Rules.finale(state); if (!r.ok) break; ends.push({...r, gifts}); } earn([result, ...ends].reduce((n, r) => n + r.points, 0)); } // Der Stand ist damit schon fertig, die Anzeige holt nach
  if (b !== undefined) {
    const [x, y] = [tiles[a], tiles[b]], ms = calm.matches ? 0 : 130 * pace(), swap = (p, q) => { place(x, p, ms, "ease-in-out"); place(y, q, ms, "ease-in-out"); }; if (!x || !y || !Rules.loose(x.kind) || !Rules.loose(y.kind)) { busy = false; return idle(); } x.style.zIndex = 1;
    if (result.ok) { save(); tiles[a] = y; tiles[b] = x; } swap(b, a); sound[result.ok ? "swap" : "no"](); if (!calm.matches) for (const t of [x, y]) t.firstChild.animate([{transform: "none"}, {transform: Math.abs(a - b) > 1 ? "scale(.86,1.16)" : "scale(1.16,.86)"}, {transform: "none"}], {duration: ms + 60}); await pause(ms); if (own !== round) return;
    if (!result.ok) { swap(a, b); await pause(ms); if (own !== round) return; x.style.zIndex = ""; return settle(); }
    x.style.zIndex = "";
  } else if (!result.ok) { busy = false; return idle(); } else save();
  if (state.goals) { gauge = left - Rules.refill(result.steps); stats(); } // Der Zug ist verbraucht, nachgetankt wird mit jeder Energie
  for (const [i, step] of result.steps.entries()) { await show(step, i + 1, from); if (own !== round) return; }
  if (result.help) { shown += result.help; drip(result.help, 0); } if (result.help) $("info").textContent = `${$("info").textContent ? `${$("info").textContent} · ` : ""}+${result.help} Aufholhilfe`;
  if (result.spread >= 0) { // Der Schleim verschluckt einen Stein
    tiles[result.spread]?.remove(); const t = tiles[result.spread] = makeTile(SLIME, result.spread); if (!calm.matches) t.animate([{opacity: 0}, {opacity: 1}], 200); sound.slime(); spray(result.spread % SIZE + .5, (result.spread / SIZE | 0) + .5, 12, DUST.s, {speed: 4, size: .12, kinds: ["dot"]}); await beat(220); if (own !== round) return;
  }
  for (const {steps, gifts, done} of ends) { // Zum Schluss zünden alle übrigen Extras. Ist das Level geschafft, kommen vorher neue dazu
    cheer(done ? T.finale : T.allOut); say("", gifts.length ? T.spare(gifts.length) : done ? T.lastExtras : T.lastChance);
    if (gifts.length) { await present(gifts); if (own !== round) return; } sound.last();
    for (const l of tiles) if (l && Rules.isExtra(l.kind) && !calm.matches) l.firstChild.animate([{transform: "none"}, {transform: "scale(1.45) rotate(-9deg)"}, {transform: "scale(1.3) rotate(9deg)"}, {transform: "scale(1.5) rotate(-9deg)"}, {transform: "scale(1.2)"}], {duration: 720, easing: "ease-in-out"});
    await pause(760); if (own !== round) return; const old = shown; for (const [i, step] of steps.entries()) { await show(step, i + 1, old); if (own !== round) return; }
    if (playing()) { cheer(T.goesOn); sound.cheer(3); say("", T.saved); }
  }
  heat = 1; if (!ends.length && result.chain > 3) { say(`+${result.points}`, result.chain > 5 ? T.praise[3] : T.strongChain, "good"); }
  sayTimer = setTimeout(hint, ends.length ? 2600 : 1800); await settle();
}
/* Level geschafft: Der übrige Treibstoff fliegt aus dem Tank ins Feld, wo er einschlägt, liegt ein Extra */
async function present(gifts) {
  const own = round, from = $("meter").getBoundingClientRect(), gap = Math.min(150, 1700 / gifts.length);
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
