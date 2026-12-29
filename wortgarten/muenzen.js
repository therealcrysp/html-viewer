"use strict";
/* ---------- Münzen und Extras zum Einsetzen ----------
   Je 100 Punkte gibt es eine Goldmünze, im freien Spiel je 200, weil dort viel mehr explodiert. Der Rest bleibt für beide getrennt stehen, bis es für die nächste reicht. Die Preise richten sich danach, wie viele Felder ein Extra im Schnitt trifft. Ein Level bringt ungefähr 3 Münzen.
   Die Lupe ist am stärksten: Ihr Wort hat im Schnitt zehn Buchstaben und lässt noch ein Gewitter da. */
const BAG = "wortregen-beutel", LENS = "?", GOODS = [
  {kind: "*", price: 5}, {kind: "^", price: 10}, {kind: "!", price: 15},
  {kind: LENS, price: 20}
];
const perCoin = () => solo && !trail ? 200 : 100, spare = () => solo && !trail ? "free" : "rest"; // spare: In diesem Fach liegt der Rest
const bag = {coins: 0, rest: 0, free: 0, items: {}}, stock = kind => bag.items[kind] || 0;
{ let b = {}; try { b = parse(localStorage.getItem(BAG)); } catch (e) {} bag.coins = whole(b.coins); bag.rest = Math.min(99, whole(b.rest)); bag.free = Math.min(199, whole(b.free)); for (const {kind} of GOODS) bag.items[kind] = whole(b.items?.[kind]); bag.repaid = b.repaid === true; }
const storeBag = () => { try { localStorage.setItem(BAG, JSON.stringify(bag)); } catch (e) {} };
/* In den Fassungen 35 und 36 gab es „Mein Garten“. Was dort gekauft wurde, gibt es einmal in Münzen zurück. Der alte Stand bleibt liegen, repaid merkt sich, dass es erledigt ist. */
if (!bag.repaid) {
  const PRICES = {flowers: 10, bush: 10, sunflowers: 20, mushrooms: 20, tree: 30, lantern: 30, bench: 40, hive: 40, well: 60, pond: 80, fountain: 100, arbour: 150}; let old = {}, back = 0; try { old = parse(localStorage.getItem("wortregen-garten")); } catch (e) {}
  for (const [kind, price] of Object.entries(PRICES)) back += price * (whole(old.shed?.[kind]) + (Array.isArray(old.beds) ? old.beds.filter(k => k === kind).length : 0));
  if (back) { bag.coins += back; bag.repaid = true; storeBag(); }
}
let purse = bag.coins, pot = bag[spare()], chosen = "", wish = null; // purse und pot: Münzen und Rest, wie man sie gerade sieht. chosen: Dieses Extra kommt auf den nächsten angetippten Stein. wish: Der Stein fällt noch, es wartet auf ihn
function earn(points) { if (daily) return; const box = spare(), each = perCoin(); bag[box] += points; const n = Math.floor(bag[box] / each); bag[box] -= n * each; bag.coins += n; if (n) state.gold = (state.gold || 0) + n; storeBag(); }
let clinked = 0; const clink = () => { const now = performance.now(); if (now - clinked > 60) { clinked = now; sound.coin(); } };
const bump = e => { if (calm.matches) return; e.classList.remove("bump"); e.offsetWidth; e.classList.add("bump"); };
function showCoins(jump) { for (const e of document.querySelectorAll("[data-coins]")) { e.textContent = num(purse); if (jump) bump(e); } $("coins").setAttribute("aria-label", T.shopLabel(purse)); }
/* Zeigt Punkte an, die gerade verdient wurden. Sind 100 voll, fliegt eine Münze von dort in den Beutel. */
function drip(points, cell) {
  if (daily) return;
  pot += points; const n = Math.floor(pot / perCoin()); pot -= n * perCoin(); if (solo && !trail && !state.goal) stats(); // Endlos zeigt oben den Stand bis zur nächsten Münze
  const own = round, land = () => { if (own !== round) return; purse = Math.min(bag.coins, purse + 1); showCoins(true); };
  for (let i = 0; i < n; i++) if (calm.matches || !solo || !$("coins").offsetWidth) land(); else {
    const f = $("field").getBoundingClientRect(), w = f.width / SIZE, b = $("coins").getBoundingClientRect(), e = make("div", "flying money"), x = f.left + (cell % SIZE + .5) * w - 14, y = f.top + ((cell / SIZE | 0) + .5) * w - 14, dx = b.left + 6 - x, dy = b.top + 6 - y; e.style.cssText = `left:${x}px;top:${y}px`; $("game").append(e);
    e.animate([{transform: "scale(0)", opacity: 0}, {transform: `translate(${around(-26, 26)}px,-46px) scale(1.7) rotateY(180deg)`, opacity: 1, offset: .35, easing: "ease-in"}, {transform: `translate(${dx}px,${dy}px) scale(.8) rotateY(540deg)`, opacity: 1}], {duration: 900, delay: 220 + i * 110, easing: "ease-out", fill: "backwards"}).onfinish = () => { e.remove(); land(); clink(); };
  }
}
/* Die Münzen dieses Spiels zählen im Schlussbild hoch */
function countCoins(n) { const e = $("earned"), own = round, most = Math.min(n, 12); if (calm.matches) return void (e.textContent = `+${n}`); e.textContent = "+0"; for (let i = 1; i <= most; i++) setTimeout(() => { if (own !== round) return; e.textContent = `+${Math.round(n * i / most)}`; clink(); bump(e); }, 260 + i * 75); }
function showItems() {
  const box = $("items"); $("coins").hidden = !state?.extras; box.hidden = !state?.extras || !!state.still; // Im Rätsel gibt es keine Hilfen
  if (!box.children.length) for (const {kind} of GOODS) { const b = make("button"); b.type = "button"; b.dataset.kind = kind; b.innerHTML = `${ICON[kind]}<span>${NAME[kind]}</span><b></b>`; b.onclick = () => take(kind); box.append(b); }
  for (const b of box.children) { const {kind} = b.dataset, n = stock(kind); b.lastChild.textContent = n || "+"; b.classList.toggle("empty", !n && !(kind === LENS && state?.lens)); b.setAttribute("aria-pressed", kind === LENS ? !!state?.lens : chosen === kind); b.setAttribute("aria-label", n ? (kind === LENS ? T.lensLabel : T.useLabel)(NAME[kind], n) : T.shopFor(NAME[kind])); }
  $("board").classList.toggle("aim", !!chosen);
}
/* Ein Extra unter dem Feld antippen: Es ist gewählt. Beim zweiten Mal ist es wieder abgelegt. */
function take(kind) { if (frozen || drag || !playing()) return; if (kind === LENS && state.lens) { if (lens) pick((lens.i + 1) % lens.all.length); return; } if (!stock(kind)) return openShop(kind); if (kind === LENS) return seek(); equip(chosen === kind ? "" : kind); }
function equip(kind) {
  chosen = kind; wish = null; path = []; mark(); showItems(); if (!kind) { hint(); if (!busy && playing()) settle(); return; }
  wake(); $("over").hidden = true; sound.arm(); clearTimeout(sayTimer); say("", T.aim(kind));
}
/* Das gewählte Extra landet auf dem Stein. Er verpufft, Punkte gibt es dafür nicht, und es kostet einen Tropfen. */
async function insert(cell, kind) {
  const own = round, old = tiles[cell], cols = [cell % SIZE], x = cell % SIZE + .5, y = (cell / SIZE | 0) + .5;
  if (!stock(kind) || !Rules.put(state, cell, kind)) { sound.no(); if (old && !calm.matches) old.firstChild.animate([0, -7, 6, -4, 0].map(x => ({transform: `translateX(${x}%)`})), 220); return say("", old?.cold ? T.frozen : T.onlyLetter); }
  Rules.perch(lex, state); bag.items[kind]--; storeBag(); save(); hold(cols); chosen = ""; tip = easy = null; showItems(); wake(); sound.put();
  if (calm.matches) old.remove(); else old.firstChild.animate([{transform: "none", opacity: 1}, {transform: "scale(.2)", opacity: 0}], {duration: 170, easing: "ease-in", fill: "forwards"}).onfinish = () => old.remove();
  spray(x, y, 9, ["#fff", "#c9d6e6"], {speed: 2.4, size: .09, life: 420, kinds: ["dot"]}); const t = tiles[cell] = makeTile(kind); t.at = cell; t.lock = true; place(t, cell); showHay(); gauge--; stats(); say(NAME[kind], T.placed(kind), "good"); sayTimer = setTimeout(hint, 2600);
  if (!calm.matches) { t.style.zIndex = 3; const from = document.querySelector(`#items [data-kind="${kind}"]`).getBoundingClientRect(), to = t.getBoundingClientRect(); await t.firstChild.animate([{transform: `translate(${from.left + from.width / 2 - to.left - to.width / 2}px,${from.top + from.height / 2 - to.top - to.height / 2}px) scale(.9)`}, {transform: "translate(0,-55%) scale(1.7)", offset: .7, easing: "ease-in"}, {transform: "scale(1.15,.8)", offset: .9}, {transform: "none"}], {duration: 460, easing: "ease-out"}).finished; if (own !== round) return; t.style.zIndex = ""; sparks(cell); }
  t.lock = false; release(cols);
}
/* Die Lupe zieht das längste Wort selbst, als täte es der Finger. Ein Tipp auf die Kette löst es aus. Bringt ein anderes Wort mehr Punkte, wechselt noch ein Tipp auf die Lupe dorthin.
   state.lens: Sie ist an, bis ein Wort gelegt ist, auch nach dem Neuladen. */
let lens = null, lensTimer = 0; // lens: {all: [Wort], i, way: Weg des gezeigten Worts, drawn: Es liegt schon da}
function seek() {
  if (chosen) equip(""); if (!Rules.findWord(list, state.cells)) return say("", T.noneNow); // Dann bleibt sie im Beutel
  bag.items[LENS]--; storeBag(); state.bought = (state.bought || 0) + 1; state.lens = 1; save(); showItems(); sound.seek(); if (!busy) idle();
}
function pick(i) { clearTimeout(lensTimer); document.querySelector(".glass")?.remove(); lens.i = i; lens.way = lens.all[i].path; lens.drawn = false; path = []; mark(); magnify(); }
function dim() { clearTimeout(lensTimer); if (!lens) return; lens = null; document.querySelector(".glass")?.remove(); if (path.length && !drag) { path = []; mark(); } }
function caption() {
  const w = lens.all[lens.i], other = lens.all[1 - lens.i], plus = x => `+${Rules.gain(state, x.points)}`;
  say(w.path.map(c => state.cells[c]).join(""), !other ? T.lensOnly(plus(w)) : (lens.i ? T.lensBest : T.lensLong)(plus(w), plus(other)), `good${w.path.length >= Rules.RAINBOW_AT ? " bow" : ""}`);
}
function magnify() {
  clearTimeout(lensTimer); if (!state?.lens || busy || drag || chosen || !playing()) return;
  if (!lens) { const f = Rules.search(list, state); if (!f) return; lens = {all: [...new Set([f.longest, f.best])], i: 0, way: f.longest.path, drawn: false}; }
  const {way} = lens, step = 150, ready = () => { lens.drawn = true; path = [...way]; mark(); caption(); lensTimer = setTimeout(wave, 1500); }; if (lens.drawn || calm.matches) return ready();
  const x = c => c % SIZE, y = c => c / SIZE | 0, e = effect("glass", way[0]), at = c => `translate(${(x(c) - x(way[0])) * 100}%,${(y(c) - y(way[0])) * 100}%)`; e.innerHTML = ICON[LENS]; path = [];
  e.animate([{transform: `${at(way[0])} scale(.3)`, opacity: 0}, ...way.map(c => ({transform: `${at(c)} scale(1.35)`, opacity: 1})), {transform: `${at(way.at(-1))} scale(.3)`, opacity: 0}], {duration: (way.length + 1) * step, easing: "linear", fill: "both"}).onfinish = () => e.remove();
  const pull = () => { if (drag || chosen) return; path.push(way[path.length]); linked(way[path.length - 1]); mark(); lensTimer = setTimeout(path.length < way.length ? pull : ready, step); }; lensTimer = setTimeout(pull, step);
}
/* Eine Welle durch die fertige Kette erinnert daran, dass man sie nur noch antippen muss */
function wave() { if (!lens?.drawn || drag || chosen) return; if (!calm.matches) lens.way.forEach((c, i) => tiles[c].firstChild.animate([{transform: "scale(1.1)"}, {transform: "translateY(-16%) scale(1.2)"}, {transform: "scale(1.1)"}], {duration: 360, delay: i * 55, easing: "ease-in-out"})); lensTimer = setTimeout(wave, 3200); }
/* Ton und Effekt der Jahreszeit zu jedem Buchstaben, der an die Kette kommt */
function linked(cell) { const n = path.length - 1, x = cell % SIZE + .5, y = (cell / SIZE | 0) + .5; sound.pick(n); if (calm.matches) return; bit("ring", x, y, RAINBOW[n % 7], {size: .85, life: 320}); drift(x, y, 4); }
function openShop(kind) { wake(); if (chosen) equip(""); wake(); drawShop(kind); $("shop").showModal(); $("shop").scrollTop = 0; }
function drawShop(wanted) {
  $("goods").replaceChildren(...GOODS.map(({kind, price}) => {
    const row = make("div", `good-row${kind === wanted ? " wanted" : ""}`), p = make("p"), go = make("button", "coin", price), n = stock(kind); row.innerHTML = ICON[kind]; go.type = "button"; go.disabled = bag.coins < price; go.setAttribute("aria-label", T.buyLabel(NAME[kind], price));
    p.append(make("b", "", NAME[kind]), make("br"), T.goods[kind], make("small", "", n ? T.owned(n) : "")); go.onclick = () => buy(kind, price); row.append(p, go); return row;
  }));
}
function buy(kind, price) {
  if (bag.coins < price) return; bag.coins -= price; bag.items[kind]++; purse = bag.coins; pot = bag[spare()]; storeBag(); sound.buy(); drawShop(); showCoins(true); if (state) showItems(); if (calm.matches) return;
  const row = $("goods").children[GOODS.findIndex(g => g.kind === kind)]; row.firstChild.animate([{transform: "none"}, {transform: "scale(1.45) rotate(-10deg)", offset: .35}, {transform: "none"}], {duration: 460, easing: "ease-out"}); row.querySelector("small").animate([{transform: "scale(1)"}, {transform: "scale(1.3)"}, {transform: "scale(1)"}], 360);
}
