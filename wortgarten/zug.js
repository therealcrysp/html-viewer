"use strict";
/* Ein Wort ziehen, werten und zeigen, was daraus wird */
/* Lässt getroffene Buchstaben nach time(Feld) platzen und zündet getroffene Extras. Fertig, wenn die ganze Kette fertig ist. */
const hits = (b, time) => {
  b.cells.forEach((c, i) => burst(b.tiles[i], time(c), RAINBOW[(c % SIZE + (c / SIZE | 0)) % 7], b.cells.length > 10)); b.hits.forEach((c, i) => crack(b.struck[i], b.gone.has(c), time(c)));
  return b.next.map(async n => { await pause(time(n.cell)); await fire(n); });
};
const fire = b => { b.tile.remove(); return b.kind === Rules.BOMB || b.kind === Rules.MINI ? explode(b) : b.kind === Rules.ROCKET ? launch(b) : thunder(b); };
function quake(n) { if (!calm.matches) $("board").animate([0, 1, -.8, .6, -.4, 0].map((k, i) => ({transform: `translate(${k * n}px,${(i % 2 ? -k : k) * n * .6}px)`})), 340); }
async function explode(b) {
  if (calm.matches) return Promise.all(hits(b, () => 0));
  sound.bomb(); const [x, y] = [b.cell % SIZE + .5, (b.cell / SIZE | 0) + .5]; const bomb = effect("bomb", b.cell); bomb.innerHTML = ICON[b.kind];
  await bomb.animate([{transform: "scale(1)"}, {transform: "scale(.85)", offset: .4}, {transform: "scale(1.4)"}], {duration: 260, easing: "ease-out"}).finished;
  bomb.remove(); bit("glow", x, y, "#ff922b", {size: 2.600, life: 420}); bit("ring", x, y, "#fff", {size: 2.100, life: 460}); spray(x, y, 30, RAINBOW, {speed: 9, size: .13, life: 900}); quake(6); const ring = effect("ring", b.cell);
  ring.animate([{transform: "scale(.4)", opacity: .9}, {transform: "scale(3.2)", opacity: 0}], {duration: 380, easing: "ease-out", fill: "both"}).onfinish = () => ring.remove();
  await Promise.all([pause(280), ...hits(b, () => 40)]);
}
async function launch(b) {
  if (calm.matches) return Promise.all(hits(b, () => 0));
  sound.rocket(); const row = b.cell / SIZE | 0, col = b.cell % SIZE, last = SIZE - 1, speed = 85;
  const ways = [[0, row, b.cell - row * SIZE], [90, last - col, b.cell + last - col], [180, last - row, b.cell + (last - row) * SIZE], [270, col, b.cell - col]].filter(([, far]) => far); // Drehung, Weite und letztes Feld
  const chain = hits(b, c => 150 + speed * (Math.abs((c / SIZE | 0) - row) + Math.abs(c % SIZE - col)));
  await Promise.all([pause(320), ...chain, ...ways.map(async ([turn, far, end]) => {
    const rocket = effect("rocket", b.cell), at = y => ({transform: `rotate(${turn}deg) translateY(${y}%) scale(1.15)`}); rocket.innerHTML = ICON[b.kind];
    await rocket.animate([{transform: `rotate(${turn}deg) scale(.8)`}, at(12)], {duration: 150, easing: "ease-out", fill: "forwards"}).finished;
    const [dx, dy] = {0: [0, -1], 90: [1, 0], 180: [0, 1], 270: [-1, 0]}[turn]; for (let i = 0; i < far * 3; i++) bit(any(["dot", "drop", "twinkle"]), col + .5 + dx * i / 3, row + .5 + dy * i / 3, RAINBOW[i % 7], {wait: i / 3 * speed, vx: around(-1, 1) - dx * 2, vy: around(-1, 1) - dy * 2, g: 3, size: .13, life: 620, spin: 5});
    await rocket.animate([at(12), at(-far * 100)], {duration: speed * far, fill: "forwards"}).finished;
    rocket.remove(); sparks(end); await pause(320);
  })]);
}
async function thunder(b) {
  if (calm.matches) return Promise.all(hits(b, () => 0));
  const cloud = effect("cloud", b.cell); cloud.innerHTML = ICON[b.kind];
  await cloud.animate([{transform: "scale(1)"}, {transform: "scale(1.9)", offset: .6}, {transform: "scale(1.7)"}], {duration: 420, easing: "ease-out", fill: "forwards"}).finished;
  sound.storm(); quake(9); bit("glow", b.cell % SIZE + .5, (b.cell / SIZE | 0) + .5, "#ffe27a", {size: 5, life: 520});
  for (const turn of [0, 45, 90, 135]) {
    const beam = effect("beam", b.cell);
    beam.animate([{transform: `rotate(${turn}deg) scaleX(0)`, opacity: 1}, {transform: `rotate(${turn}deg) scaleX(1)`, opacity: 1, offset: .45}, {opacity: .3, offset: .55}, {opacity: 1, offset: .65}, {transform: `rotate(${turn}deg) scaleX(1)`, opacity: 0}], {duration: 560, fill: "both"}).onfinish = () => beam.remove();
  }
  const [x, y] = [b.cell % SIZE, b.cell / SIZE | 0];
  const chain = hits(b, c => 45 * Math.max(Math.abs(c % SIZE - x), Math.abs((c / SIZE | 0) - y)));
  await Promise.all([pause(620), ...chain]); cloud.remove();
}
/* Trifft das Extra Steine, die noch fallen, wartet es, bis sie liegen. */
async function ignite(tile) {
  const cell = tiles.indexOf(tile); armed.delete(tile); tile.classList.remove("armed");
  if (cell < 0 || !playing()) return;
  if (![...Rules.reach(state, cell).gone].every(lies)) { armed.add(tile); tile.classList.add("armed"); return; }
  return blaze([cell], () => Rules.trigger(lex, state, cell));
}
/* Zündet die Extras auf roots. run rechnet es aus, mehrere zünden kurz nacheinander. */
async function blaze(roots, run) {
  const own = round, cells = [...Rules.reach(state, ...roots).gone], old = progress(), letters = {...state.cells}, before = tiles, bales = state.hay.filter(c => cells.includes(c)).map(c => tiles[c]), cold = [...state.frost || []], arid = state.dry || [], result = run();
  if (!result.ok) return; lively = true; jumps.push(...result.leaps); earn(result.points);
  const walk = b => { b.tile = before[b.cell]; b.tiles = b.cells.map(c => before[c]); b.struck = b.hits.map(c => before[c]); b.gone = gone; b.next.forEach(walk); }, gone = new Set(result.hits.filter(c => frail(letters[c]))); result.blasts.forEach(walk);
  const cols = columns([...cells, ...result.hits, ...result.picked, ...result.swept]), wet = arid.filter(c => !state.dry.includes(c)); hold(cols); wake(); tip = easy = null; shift(result.moves); save(); stats();
  say(`+${result.points}`, result.link > 1 ? T.link(result.link) : result.chain > 1 ? T.chain(result.chain, roots.length > 1) : NAME[result.blasts[0].kind], "good"); sayTimer = setTimeout(hint, 2200);
  plus(`+${result.points}`, roots); drip(result.points, roots[0]); if (roots.length < 2 && Math.max(result.chain, result.link) > 1) cheer(T.chainCheer(result.link > 1 ? result.link : result.chain)); if (result.link > 2) { sound.praise(Math.min(9, result.link)); spray(SIZE / 2, SIZE / 2, 10 * Math.min(6, result.link), RAINBOW, {speed: 7 + result.link, size: .11, life: 900}); } result.picked.forEach(c => burst(before[c], 200, "#ff6b9d"));
  if (state.goals) { wither(result.swept.map(c => before[c]), 420); soak(wet, () => 350); collect(old, {letters, cells, hits: result.hits, cold: result.hits.filter(c => cold.includes(c)), wet, last: roots[0], time: () => 350}); refill(bales, 0, result.dew, 400); } else bales.forEach(feed);
  await Promise.all(result.blasts.map(async (b, i) => { if (i) await pause(Math.min(i * 150, 900)); if (own === round) await fire(b); })); if (own === round) release(cols);
}
/* Das Spiel ist zu Ende, aber es liegen noch Extras oder es sind Tropfen übrig: Aus Tropfen werden Extras, dann zünden alle. Danach ist settle noch einmal dran, vielleicht hat das den Tag gerettet. */
async function outro() {
  const own = round, won = Rules.won(state); busy = frozen = true; wake(); clearTimeout(sayTimer); const gifts = Rules.pour(state); if (gifts.length) save();
  say("", gifts.length ? T.spare(gifts.length) : won ? T.lastExtras : T.lastChance); cheer(won ? T.finale : T.allOut);
  if (gifts.length) { lively = true; await rain(gifts); if (own !== round) return; } sound.last();
  if (!calm.matches) for (const t of tiles) if (t && Rules.isExtra(t.kind)) t.firstChild.animate([{transform: "none"}, {transform: "scale(1.3) rotate(-9deg)"}, {transform: "scale(1.15) rotate(9deg)"}, {transform: "scale(1.35) rotate(-9deg)"}, {transform: "scale(1.1)"}], {duration: 720, easing: "ease-in-out"});
  await pause(760); if (own !== round) return; await blaze(state.cells.flatMap((l, c) => Rules.isExtra(l) ? [c] : []), () => Rules.finale(lex, state));
  if (own === round && playing()) { cheer(T.goesOn); sound.praise(4); say("", T.saved); sayTimer = setTimeout(hint, 2600); }
}
/* Die übrigen Tropfen regnen aus der Wolke ins Feld. Wo einer landet, liegt ein Extra. */
async function rain(gifts) {
  const own = round, from = $("tank").getBoundingClientRect(), gap = Math.min(150, 1700 / gifts.length);
  await Promise.all(gifts.map(async ({cell, kind}, i) => {
    if (!calm.matches) await pause(260 + i * gap); if (own !== round) return; gauge--; countGoals(); const old = tiles[cell], to = old.getBoundingClientRect(), x = from.left + from.width / 2 - 16, y = from.top + from.height / 2 - 16, dx = to.left + to.width / 2 - 16 - x, dy = to.top + to.height / 2 - 16 - y;
    if (!calm.matches) { const e = make("div", "flying dewy"); e.innerHTML = DROP; e.style.cssText = `left:${x}px;top:${y}px`; $("game").append(e); await e.animate([{transform: "scale(.6)"}, {transform: `translate(${dx * .3 + around(-40, 40)}px,${dy * .3 - 10}px) scale(1.5)`, offset: .4, easing: "ease-in"}, {transform: `translate(${dx}px,${dy}px) scale(.9)`}], {duration: 420, easing: "ease-out"}).finished; e.remove(); if (own !== round) return; }
    const t = makeTile(kind); t.at = cell; place(t, cell); tiles[cell] = t; old.remove(); sound.drop(i % 12); sparks(cell); if (!calm.matches) t.firstChild.animate([{transform: "scale(0) rotate(-60deg)"}, {transform: "scale(1.3) rotate(10deg)", offset: .6}, {transform: "none"}], {duration: 300, easing: "ease-out"});
  }));
  if (own === round) await pause(200);
}
/* Verlässt man das Spiel, bevor sie gezündet haben, zählen sie trotzdem. */
function wrapUp() { while (Rules.due(state)) { Rules.pour(state); earn(Rules.finale(lex, state).points); } }
/* „+3“ steigt an der Anzeige auf, wenn nachgetankt wird */
function topUp(goal, n) {
  if (calm.matches || !n || !goal) return; const b = goal.getBoundingClientRect(), e = make("div", "topup", `+${n}`); e.style.cssText = `left:${b.right + 12}px;top:${b.bottom + 8}px`; $("game").append(e);
  e.animate([{transform: "translate(-50%,-50%) scale(.3)", opacity: 0}, {transform: "translate(-50%,-50%) scale(1.5)", opacity: 1, offset: .25}, {transform: "translate(-50%,-50%)", opacity: 1, offset: .7}, {transform: "translate(-50%,40%)", opacity: 0}], {duration: 1100, easing: "ease-out", fill: "both"}).onfinish = () => e.remove();
}
/* Tau fliegt zur Wolke zurück, für jeden Tropfen einer. cost: So viel kostet der Zug selbst, more: so viel kommt an */
function refill(dew, cost, more, wait) { const own = round; gauge -= cost; countGoals(); if (more) setTimeout(() => { if (own === round && state.goals) topUp($("fuel"), more); }, wait + 560); dew.flatMap(t => Array(Rules.DEW).fill(t)).slice(0, more).forEach((t, i) => { const [x, y] = spotOf(t); carry(Math.min(SIZE * SIZE - 1, Math.max(0, Math.floor(y) * SIZE + Math.floor(x))), $("tank").firstChild, DROP, wait + i * 90, () => { gauge++; sound.drop(i); }); }); }
function help(points) {
  if (solo || !race || !room?.players) return 0;
  const others = room.players.filter(p => p.id !== me && !p.gone).map(p => p.score), ahead = others.filter(s => s > state.score).length;
  const gap = Math.max(...others) - state.score;
  return ahead > 1 ? Math.max(0, Math.min(gap / 10, 20, gap - points)) : 0;
}
function ray() { $("line").innerHTML = path.slice(1).map((c, i) => `<path d="M${path[i] % SIZE + .5} ${(path[i] / SIZE | 0) + .5}L${c % SIZE + .5} ${(c / SIZE | 0) + .5}"${document.documentElement.dataset.look === "mono" ? "" : ` stroke="${RAINBOW[(i + 1) % 7]}"`}/>`).join(""); }
let fits = false; // Was gerade gezogen ist, ist ein Wort
/* Jeder gezogene Buchstabe bekommt die nächste Farbe des Regenbogens. */
function mark() {
  tiles.forEach((t, i) => { const n = path.indexOf(i); if (n < 0 && !t.classList.contains("on")) return; t.classList.toggle("on", n >= 0); if (n >= 0) t.style.setProperty("--hue", RAINBOW[n % 7]); if (n % 7 === 2) t.style.setProperty("--ink", "#14233a"); else t.style.removeProperty("--ink"); });
  ray(); const letters = path.map(c => state.cells[c]), dew = Rules.fodder(state, path), hay = state.goals ? 0 : dew * Rules.HAY;
  if (!letters.length) { fits = false; $("field").classList.remove("fits"); return; }
  const good = settings.blue && Rules.isWord(list, letters) && letters.length >= Rules.MIN_LENGTH, gift = good && NAME[Rules.extraFor(state, letters.length)];
  if (good && !fits) sound.ready(); fits = good; $("field").classList.toggle("fits", good);
  const p = Rules.points(letters, Rules.bonus(state, path)); p.hay = hay; p.total += hay; p.help = help(p.total); p.total = Rules.gain(state, p.total + p.help);
  say(letters.join(""), sum(p, gift || hay) + (gift ? T.withGift(gift) : "") + (state.goals && good && !state.still && (dew || letters.length >= Rules.RAINBOW_AT) ? T.noCost : ""), good ? `good${letters.length >= Rules.RAINBOW_AT ? " bow" : ""}` : "");
}
async function submit() {
  const tried = path, own = round; path = []; drag = null; refused = -1;
  if (tried.length < 2) { mark(); if (tried.length) hint(); idle(); return rest(); }
  const used = tried.map(c => tiles[c]), star = tried.find(c => c === state.star), hay = state.hay, icy = [...state.frost || []], arid = state.dry || [], {fuel} = state;
  const old = progress(), bee = state.bee, letters = {...state.cells}, before = tiles, result = Rules.play(lex, state, tried, help, Math.min(6e4, drawnAt - freeAt)), word = result.letters.join("");
  if (!result.ok) { mark(); say(word, tried.length < Rules.MIN_LENGTH ? T.tooShort(Rules.MIN_LENGTH) : T.notYet, "bad"); shake(); sound.no(); streak = 0; sayTimer = setTimeout(hint, 1800); idle(); return rest(); }
  freeAt = performance.now(); lively = true; const longest = solo && jot(word), {thawed = [], eaten = [], swept = [], leaps = []} = result; jumps.push(...leaps); state.lens = 0; showItems(); earn(result.points.total);
  const {extra} = result, last = tried[tried.length - 1], step = Math.min(45, 330 / tried.length), time = tried.length * step + 150, {hits = [], picked = []} = result, cols = columns([...tried, ...hits, ...picked, ...eaten, ...swept]), bales = [...tried, ...eaten].filter(c => hay.includes(c)).map(c => before[c]), wet = arid.filter(c => !state.dry.includes(c)), size = tried.length; let gift = null;
  if (extra) { gift = tiles[last] = makeTile(extra); gift.at = last; gift.lock = true; place(gift, last); }
  hold(cols); wake(); tip = easy = null; shift(result.moves); save(); stats();
  const gain = [result.points.star && T.stars[document.documentElement.dataset.season], result.points.hay && T.pets[pet].food].filter(Boolean); say(word, T.gain(result.points.total, gain) + (extra ? T.tapGift(NAME[extra]) : ""), "good"); sayTimer = setTimeout(hint, 2200);
  fits = false; $("field").classList.remove("fits"); ray(); if (star >= 0 && !calm.matches) sparks(star);
  used.forEach((t, i) => { if (thawed.includes(tried[i])) { melt(t, i * step); t.classList.remove("on"); t.style.removeProperty("--ink"); } else burst(t, i * step, RAINBOW[i % 7]); sound.pop(5 + i, i * step / 1000); });
  hits.filter(c => !tried.includes(c)).forEach(c => crack(before[c], frail(letters[c]), Math.max(0, ...tried.map((t, i) => Rules.near(t, c) ? i * step + 90 : 0)))); picked.forEach(c => burst(before[c], 60, "#ff6b9d"));
  if (eaten.length) { setTimeout(() => own === round && sound.munch(), calm.matches ? 0 : time - 150); eaten.forEach(c => burst(before[c], time - 150, "#8fdc5a", true)); } wither(swept.map(c => before[c]), time * .6); soak(wet, c => Math.max(0, tried.indexOf(c)) * step + 90);
  if (state.goals) { collect(old, {letters, cells: [...tried, ...eaten], hits, cold: hits.filter(c => icy.includes(c)), wet, last, bee, time: c => 80 + Math.max(0, tried.indexOf(c)) * step}); refill(bales, result.points.dew - (state.fuel - fuel), result.points.dew, 120); } else bales.forEach(feed);
  /* Je länger das Wort, desto größer die Freude */
  streak = size >= 5 ? streak + 1 : 0; plus(`+${result.points.total}`, tried); drip(result.points.total, last); const lob = T.praise[Math.min(10, size)], line = longest && size > 5 ? T.newLongest : streak > 1 ? T.streak(streak) : "";
  if (lob) setTimeout(() => { if (own !== round) return; cheer(lob, line, size >= Rules.RAINBOW_AT ? 1500 : 1150, size >= Rules.RAINBOW_AT); sound.praise(Math.min(9, size - 2 + Math.min(3, streak))); if (size >= Rules.RAINBOW_AT) { vines(); for (const x of [.2, .5, .8]) spray(SIZE * x, SIZE / 2, 26, RAINBOW, {speed: 10, size: .12, life: 1100}); } else spray(SIZE / 2, SIZE / 2, 10 + 6 * Math.min(5, streak), RAINBOW, {speed: 7 + streak, size: .1, life: 900}); }, calm.matches ? 0 : time - 60);
  if (gift && !calm.matches) await gift.firstChild.animate([{transform: "scale(0)"}, {transform: "scale(1.2)", offset: .7}, {transform: "none"}], {delay: time, duration: 260, easing: "ease-out", fill: "backwards"}).finished;
  else await pause(time);
  if (own !== round) return;
  if (gift) gift.lock = false;
  release(cols);
}

/* Eingabe: Nur die Mitte eines Steins zählt, damit man schräg ziehen kann, ohne die Nachbarn zu streifen. */
function visit(x, y) {
  const c = Math.floor(x), r = Math.floor(y);
  if (c < 0 || r < 0 || c >= SIZE || r >= SIZE || Math.hypot(x - c - .5, y - r - .5) > (path.length ? .4 : .75)) return;
  const cell = r * SIZE + c;
  if (!lies(cell)) return; // Hier platzt oder fällt gerade etwas
  if (Rules.isExtra(state.cells[cell])) return; // Extras lassen sich nicht verbinden, nur antippen
  if (cell === refused) return; // Schon abgelehnt: nicht bei jeder Bewegung erneut wackeln
  refused = -1;
  if (cell === path[path.length - 2]) { path.pop(); sound.back(path.length); }
  else if (path.includes(cell) || path.length && !Rules.near(path[path.length - 1], cell)) return;
  else if (Rules.canStart(list, [...path, cell].map(c => state.cells[c]))) { path.push(cell); linked(cell); }
  else { refused = cell; sound.no(); return shake(); } // Führt zu keinem Wort: nicht verbinden, der Zug geht vom letzten Buchstaben weiter
  mark();
}
const cellAt = ([x, y]) => x < 0 || y < 0 || x >= SIZE || y >= SIZE ? -1 : Math.floor(y) * SIZE + Math.floor(x);
const spot = e => { const b = $("field").getBoundingClientRect(); return [(e.clientX - b.left) / b.width * SIZE, (e.clientY - b.top) / b.height * SIZE]; };
const board = $("board");
board.addEventListener("pointerdown", e => {
  if (frozen || drag || !playing() || !$("over").hidden || e.button) return;
  try { board.setPointerCapture(e.pointerId); } catch (err) {}
  wake(); const at = spot(e); drag = {id: e.pointerId, at}; path = []; refused = -1;
  drawnAt = performance.now(); const cell = cellAt(at);
  if (lens && !chosen && !busy && lens.way.includes(cell)) { Object.assign(drag, {tap: -1, chain: cell}); lens.drawn = true; path = [...lens.way]; mark(); caption(); document.querySelector(".glass")?.remove(); return; } // Ein Tipp auf die Kette der Lupe
  if (lens) mark();
  if (chosen) { drag.tap = -1; if (cell >= 0 && tiles[cell]) { if (lies(cell)) insert(cell, chosen); else wish = {tile: tiles[cell], kind: chosen}; } } else if (lies(cell) && Rules.isExtra(state.cells[cell])) drag.tap = cell; else visit(...at);
});
function move(e) {
  const to = spot(e), [x, y] = drag.at, steps = Math.max(1, Math.ceil(Math.hypot(to[0] - x, to[1] - y) / .15));
  for (let i = 1; i <= steps; i++) visit(x + (to[0] - x) * i / steps, y + (to[1] - y) * i / steps); // Schnelle Züge überspringen sonst Steine
  drag.at = to;
}
board.addEventListener("pointermove", e => {
  if (drag?.id !== e.pointerId) return; const {chain} = drag, at = spot(e);
  if (chain >= 0 && Math.hypot(at[0] - drag.at[0], at[1] - drag.at[1]) > .8 && !lens.way.includes(cellAt(at))) { delete drag.chain; delete drag.tap; path = []; mark(); drag.at = [chain % SIZE + .5, (chain / SIZE | 0) + .5]; visit(...drag.at); } // Der Finger will ein anderes Wort
  if (drag.tap === undefined) move(e);
});
board.addEventListener("pointerup", e => {
  if (drag?.id !== e.pointerId) return;
  if (drag.tap === undefined) { move(e); submit(); return; } if (drag.chain >= 0) { freeAt = drawnAt; submit(); return; } // Was die Lupe findet, sagt nichts über das Tempo
  const cell = drag.tap; drag = null; idle(); if (cell >= 0 && cellAt(spot(e)) === cell) ignite(tiles[cell]); rest();
});
board.addEventListener("pointercancel", e => { if (drag?.id === e.pointerId) { path = []; drag = null; mark(); hint(); idle(); rest(); } });
board.addEventListener("touchstart", e => { if (!e.target.closest("button")) e.preventDefault(); }, {passive: false});

$("shuffle").onclick = async () => {
  if (busy || !playing()) return; wake(); busy = frozen = true; const own = round;
  const before = [...state.cells], order = Rules.shuffle(lex, state); save(); $("over").hidden = true;
  const next = []; order.forEach((from, to) => { if (tiles[from]) next[to] = moved(from, to); });
  function moved(from, to) { if (state.cells[to] === before[from]) return tiles[from]; tiles[from].remove(); const t = makeTile(state.cells[to]); place(t, from); return t; }
  next.forEach((t, to) => { t.at = to; }); sound.praise(4);
  $("field").offsetWidth; next.forEach((t, to) => place(t, to, 450)); tiles = next;
  await pause(450); if (own === round) settle();
};
