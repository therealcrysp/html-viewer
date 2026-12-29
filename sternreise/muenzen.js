"use strict";
/* ---------- Münzen und Extras zum Einsetzen ----------
   Je 100 Punkte gibt es eine Goldmünze, im freien Spiel je 200, weil dort viel mehr explodiert. Der Rest bleibt für beide getrennt stehen, bis es für die nächste reicht. Die Preise richten sich danach, wie viel ein Extra im Schnitt abräumt. Ein Level bringt ungefähr 4 Münzen. */
const BAG = "steinrennen-beutel", GOODS = [
  {kind: "|", price: 5}, {kind: "%", price: 10}, {kind: "x", price: 10},
  {kind: "*", price: 15}, {kind: "$", price: 20}, {kind: "@", price: 25}
];
const perCoin = () => solo && !trail ? 200 : 100, spare = () => solo && !trail ? "free" : "rest"; // spare: In diesem Fach liegt der Rest
const bag = {coins: 0, rest: 0, free: 0, items: {}}, stock = kind => bag.items[kind === "-" ? "|" : kind] || 0;
{ let b = {}; try { b = parse(localStorage.getItem(BAG)); } catch (e) {} bag.coins = whole(b.coins); bag.rest = Math.min(99, whole(b.rest)); bag.free = Math.min(199, whole(b.free)); for (const {kind} of GOODS) bag.items[kind] = whole(b.items?.[kind]); }
const storeBag = () => { try { localStorage.setItem(BAG, JSON.stringify(bag)); } catch (e) {} };
let purse = bag.coins, pot = bag[spare()], armed = "", rolling = 0; // purse und pot: Münzen und Rest, wie man sie gerade sieht. armed: Dieses Extra kommt auf den nächsten angetippten Stein. rolling: so viele Münzen fliegen gerade
function earn(points) { if (daily) return; const box = spare(), each = perCoin(); bag[box] += points; const n = Math.floor(bag[box] / each); bag[box] -= n * each; bag.coins += n; if (n) state.gold = (state.gold || 0) + n; storeBag(); }
function showCoins(bump) { for (const e of document.querySelectorAll("[data-coins]")) { e.textContent = num(purse); if (bump && !calm.matches) { e.classList.remove("bump"); e.offsetWidth; e.classList.add("bump"); } } $("coins").setAttribute("aria-label", T.shopLabel(purse)); }
/* Zeigt Punkte an, die gerade verdient wurden. Reichen sie für eine Münze, fliegt sie von dort in den Beutel. */
function drip(points, cell) {
  if (daily) return;
  pot += points; const n = Math.floor(pot / perCoin()); pot -= n * perCoin(); if (solo && !trail && !state.goal) stats(); // Endlos zeigt oben den Stand bis zur nächsten Münze
  if (!n) return; const own = round, land = () => { if (own !== round) return; purse = Math.min(bag.coins, purse + 1); showCoins(true); }; if (!calm.matches && solo && $("coins").offsetWidth) rolling += n;
  for (let i = 0; i < n; i++) if (calm.matches || !solo || !$("coins").offsetWidth) land(); else {
    const f = $("field").getBoundingClientRect(), w = f.width / SIZE, b = $("coins").getBoundingClientRect(), e = make("div", "flying money"), x = f.left + (cell % SIZE + .5) * w - 14, y = f.top + ((cell / SIZE | 0) + .5) * w - 14, dx = b.left + 6 - x, dy = b.top + 6 - y; e.style.cssText = `left:${x}px;top:${y}px`; $("game").append(e);
    e.animate([{transform: "scale(0)", opacity: 0}, {transform: `translate(${around(-26, 26)}px,-46px) scale(1.7) rotateY(180deg)`, opacity: 1, offset: .35, easing: "ease-in"}, {transform: `translate(${dx}px,${dy}px) scale(.8) rotateY(540deg)`, opacity: 1}], {duration: 900, delay: 160 + i * 110, easing: "ease-out", fill: "backwards"}).onfinish = () => { e.remove(); if (own === round) rolling--; land(); clink(); };
  }
}
function showItems() {
  const box = $("items"); box.hidden = !state?.extras || !!state.still; $("coins").hidden = !state?.extras;
  if (!box.children.length) for (const {kind} of GOODS) { const b = make("button"); b.type = "button"; b.dataset.kind = kind; b.innerHTML = `<span>${ICON[kind]}</span><small>${NAME[kind]}</small><b></b>`; b.onclick = () => take(kind); box.append(b); }
  for (const b of box.children) { const {kind} = b.dataset, n = stock(kind), on = armed === kind || armed === "-" && kind === "|"; b.lastChild.textContent = n || "+"; b.classList.toggle("empty", !n); b.classList.toggle("lying", armed === "-" && kind === "|"); b.setAttribute("aria-pressed", on); b.setAttribute("aria-label", n ? T.useLabel(NAME[kind], n) : T.shopFor(NAME[kind])); }
  $("board").classList.toggle("aim", !!armed);
}
/* Ein Extra unter dem Feld antippen: Es ist gewählt. Die Rakete dreht sich beim zweiten Mal, sonst ist es damit wieder abgelegt. */
function take(kind) {
  if (!playing()) return; if (!stock(kind)) return openShop(kind);
  arm(armed === kind ? kind === "|" ? "-" : "" : armed === "-" && kind === "|" ? "" : kind);
}
function arm(kind) {
  armed = kind; select(-1); showItems(); if (!kind) { hint(); return idle(); }
  wake(); sound.arm(); say("", T.aim(kind));
}
/* Das gewählte Extra landet auf dem Stein. Er verpufft, Punkte gibt es dafür nicht, und es kostet einen Zug. War es der letzte, zündet gleich alles. */
async function insert(cell, kind) {
  const own = round, old = tiles[cell], key = kind === "-" ? "|" : kind; if (!stock(kind) || !Rules.put(state, cell, kind)) { sound.no(); if (old && !calm.matches) old.firstChild.animate([0, -7, 6, -4, 0].map(x => ({transform: `translateX(${x}%)`})), 220); return say("", T.onlyStone); }
  const hay = [...state.hay], ends = wrap(); earn(ends.reduce((n, r) => n + r.points, 0)); jot(ends); bag.items[key]--; storeBag(); save(); arm(""); wake(); busy = true; showHay(hay); gauge--; stats(); sound.put(); const x = cell % SIZE + .5, y = (cell / SIZE | 0) + .5;
  if (calm.matches) old.remove(); else old.firstChild.animate([{transform: "none", opacity: 1}, {transform: "scale(.2)", opacity: 0}], {duration: 170, easing: "ease-in", fill: "forwards"}).onfinish = () => old.remove();
  spray(x, y, 9, ["#fff", "#c9cfe6"], {speed: 2.4, size: .09, life: 420, kinds: ["dot"]}); const t = tiles[cell] = makeTile(kind, cell);
  if (!calm.matches) { t.style.zIndex = 3; const from = document.querySelector(`#items [data-kind="${key}"]`).getBoundingClientRect(), to = t.getBoundingClientRect(); await t.firstChild.animate([{transform: `translate(${from.left + from.width / 2 - to.left - to.width / 2}px,${from.top + from.height / 2 - to.top - to.height / 2}px) scale(.9)`}, {transform: "translate(0,-55%) scale(1.7)", offset: .7, easing: "ease-in"}, {transform: "scale(1.15,.8)", offset: .9}, {transform: "none"}], {duration: 460, easing: "ease-out"}).finished; if (own !== round) return; t.style.zIndex = ""; sparks(cell); }
  say(NAME[kind], T.placed(kind), "good"); sayTimer = setTimeout(hint, 2600); await encore(ends); if (own === round) return settle();
}
function openShop(kind) {
  wake(); if (armed) arm(""); drawShop(kind); $("shop").showModal(); $("shop").scrollTop = 0; document.querySelector(".wanted")?.scrollIntoView({block: "nearest"});
}
function drawShop(wanted) {
  $("goods").replaceChildren(...GOODS.map(({kind, price}) => {
    const row = make("div", `good-row${kind === wanted ? " wanted" : ""}`), p = make("p"), go = make("button", "coin", price), n = stock(kind), less = price - bag.coins; row.innerHTML = ICON[kind]; go.type = "button"; go.disabled = less > 0; go.setAttribute("aria-label", T.buyLabel(NAME[kind], price));
    p.append(make("b", "", NAME[kind]), make("br"), T.goods[kind], make("small", "", n ? T.owned(n) : "")); go.onclick = () => buy(kind, price); row.append(p, go); return row;
  }));
}
function buy(kind, price) {
  if (bag.coins < price) return; bag.coins -= price; bag.items[kind]++; purse = bag.coins; pot = bag[spare()]; storeBag(); sound.buy(); drawShop(); showCoins(true); if (state) showItems(); if (calm.matches) return;
  const row = $("goods").children[GOODS.findIndex(g => g.kind === kind)]; row.firstChild.animate([{transform: "none"}, {transform: "scale(1.45) rotate(-10deg)", offset: .35}, {transform: "none"}], {duration: 460, easing: "ease-out"}); row.querySelector("small").animate([{transform: "scale(1)"}, {transform: "scale(1.3)"}, {transform: "scale(1)"}], 360);
}
