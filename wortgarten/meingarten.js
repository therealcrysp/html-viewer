"use strict";
/* ---------- Mein Garten ----------
   Ein eigener Garten zum Gestalten. Gekauft wird mit den Münzen aus dem Beutel.
   Was nicht auf einem Platz steht, liegt im Schuppen, nichts geht verloren.
   Die Zeichnungen stammen aus gaerten.js, ihr Fuß steht auf der Null. */
const MY_GARDEN = "wortregen-garten", BEDS = 12;
const stalk = (x, h) => line(`M${x} 0q2 ${-h / 2} 0 ${-h}`, "sprout", 2.6);
/* Preis und Zeichnung. Die Reihenfolge ist die im Laden. */
const DECOR = {
  flowers: {price: 10, art: () => [[-22, 20], [-8, 32], [7, 24], [21, 30]].map(([x, h], i) => stalk(x, h)
    + oval(x + 4, -h * .4, 5, 2.4, "sprout") + flower(x, -h, 4, tones()[i], i)).join("")},
  bush: {price: 10, art: () => bush(0, -2, 1.5, tones(), 0)},
  sunflowers: {price: 20, art: () => [[-18, 38], [2, 50], [21, 34]].map(([x, h], i) => stalk(x, h) + oval(x - 5, -h * .4, 6, 3, "sprout")
    + group(x, -h, 1.4, grown(i, '<circle r="6.500" fill="none" stroke="#ffc91f" stroke-width="4.500" stroke-dasharray="3 1.080"/>'
    + '<circle r="4.800" fill="#8a5526"/>'))).join("")},
  mushrooms: {price: 20, art: () => group(0, -3, .68, MOTIFS.mushroom())},
  tree: {price: 30, art: () => tree(0, -2, 1.1, DOTS)},
  lantern: {price: 30, art: () => oval(0, 0, 14, 4, "shade") + grown(0, '<circle cy="-48" r="17" class="glow"/>') + line("M0 0v-41", "iron", 3.4)
    + shape("M-7-42h14l2-14h-18z", "lantern") + line("M-9-56h18M0-57v-4", "iron", 3)},
  bench: {price: 40, art: () => oval(0, 0, 36, 5, "shade") + line("M-22 0v-14M22 0v-14", "wood2", 4) + shape("M-33-20h66v7h-66z", "wood")
    + shape("M-31-40h62v6h-62zM-31-30h62v6h-62z", "wood") + line("M-28-14v-24M28-14v-24", "wood2", 3.4)},
  hive: {price: 40, art: () => group(0, -2, 1.2, oval(0, 1, 17, 4, "shade") + line("M-11 0v-5M11 0v-5", "wood", 4)
    + slab(-15, -32, 30, 27, "hive", 4)
    + line("M-15-19h30", "hive2", 2) + shape("M-18-32h36l-4-8h-28z", "roof") + shape("M-17-34h34l-3-7h-28z", "cap")
    + slab(-6, -11, 12, 3.5, "trunk", 1.7))},
  well: {price: 60, art: () => group(-4, -5, 1, oval(4, 0, 27, 7, "shade") + shape("M-19-20h46v19q-23 9-46 0z", "stone")
    + line("M-19-11h46M-8-20v9M14-20v9M2-11v11M20-11v9", "stone2", 1.8) + oval(4, -20, 23, 6, "stone2") + oval(4, -20, 18, 4, "water")
    + line("M-14-20v-26M22-20v-26", "wood2", 3.6) + shape("M4-62l28 18h-56z", "roof") + shape("M4-62l14 9q-14 5-28 0z", "cap")
    + line("M4-44v12", "iron", 1.6) + shape("M-1-33h10l-2 9h-6z", "wood"))},
  pond: {price: 80, art: () => group(0, 0, .68, MOTIFS.pond())},
  fountain: {price: 100, art: () => group(0, 0, .64, MOTIFS.fountain())},
  arbour: {price: 150, art: () => group(0, -5, .66, MOTIFS.arbour())}
};
const decorArt = kind => `<svg class="paint bloom still" data-land="farm" viewBox="-40 -66 80 74" aria-hidden="true">${DECOR[kind].art()}</svg>`;

/* beds: was auf jedem Platz steht, "" ist frei. shed: wie viele Stücke je Sorte im Schuppen liegen. */
const myGarden = {beds: [], shed: {}};
{
  let g = {}; try { g = parse(localStorage.getItem(MY_GARDEN)); } catch (e) {}
  for (let i = 0; i < BEDS; i++) myGarden.beds[i] = Object.hasOwn(DECOR, g.beds?.[i]) ? g.beds[i] : "";
  for (const kind in DECOR) myGarden.shed[kind] = whole(g.shed?.[kind]);
}
const storeGarden = () => { try { localStorage.setItem(MY_GARDEN, JSON.stringify(myGarden)); return true; } catch (e) { return false; } };
/* Bezahlt wird erst, wenn der Kauf gespeichert ist */
function buyDecor(kind) {
  const {price} = DECOR[kind]; if (bag.coins < price) return false;
  myGarden.shed[kind]++; if (!storeGarden()) { myGarden.shed[kind]--; return false; }
  bag.coins -= price; storeBag(); return true;
}
/* from: {kind} aus dem Schuppen oder {bed} von einem Platz. Was aus dem Schuppen kommt, schickt das alte Stück dorthin,
   zwei Plätze tauschen. */
function putDecor(from, to) {
  const {beds, shed} = myGarden;
  if (from.kind) { if (!shed[from.kind]) return; if (beds[to]) shed[beds[to]]++; beds[to] = from.kind; shed[from.kind]--; }
  else [beds[from.bed], beds[to]] = [beds[to], beds[from.bed]];
  storeGarden();
}
function stowDecor(bed) {
  const kind = myGarden.beds[bed]; if (!kind) return; myGarden.shed[kind]++; myGarden.beds[bed] = ""; storeGarden();
}

/* ---------- Die Ansicht ---------- */
let held = null; // Was gerade gewählt ist, wie from in putDecor
function drawGarden() {
  const {beds, shed} = myGarden, grid = $("garden-beds"), fresh = !grid.children.length;
  if (fresh) for (let i = 0; i < BEDS; i++) grid.append(button("", "", () => tapBed(i)));
  $("garden-fence").innerHTML = '<svg class="paint bloom still" data-land="farm" viewBox="0 -24 340 40"'
    + ' preserveAspectRatio="xMidYMax slice" aria-hidden="true">'
    + `${border("hedge", 340, 0, 340, false)}</svg>`;
  [...grid.children].forEach((b, i) => {
    const kind = beds[i]; b.innerHTML = kind ? decorArt(kind) : "<i></i>"; b.setAttribute("aria-pressed", held?.bed === i);
    b.setAttribute("aria-label", T.bedLabel(i + 1, kind ? T.decor[kind] : T.bedFree));
  });
  const stored = Object.keys(DECOR).filter(k => shed[k]); $("shed-title").hidden = !stored.length;
  $("shed").replaceChildren(...stored.map(kind => {
    const b = button("", "", () => { held = held?.kind === kind ? null : {kind}; drawGarden(); }); b.innerHTML = decorArt(kind);
    b.append(make("span", "", T.decor[kind]), make("b", "", `×${shed[kind]}`)); b.setAttribute("aria-pressed", held?.kind === kind); return b;
  }));
  $("garden-hint").textContent = held?.kind ? T.placeHint(T.decor[held.kind]) : held ? T.moveHint(T.decor[beds[held.bed]])
    : beds.some(Boolean) || stored.length ? T.gardenHint : T.gardenEmpty;
  $("garden-stow").hidden = held?.bed === undefined;
}
function tapBed(i) {
  if (held?.bed === i) held = null; else if (held) { putDecor(held, i); held = null; sound.put(); } else if (myGarden.beds[i]) held = {bed: i};
  else if (!Object.values(myGarden.shed).some(Boolean)) return openNursery();
  drawGarden();
}
function drawNursery() {
  $("nursery-goods").replaceChildren(...Object.entries(DECOR).map(([kind, {price}]) => {
    const row = make("div", "good-row"), p = make("p"), n = myGarden.shed[kind] + myGarden.beds.filter(k => k === kind).length;
    const go = button(price, "coin", () => {
      if (!buyDecor(kind)) return; held = {kind}; purse = bag.coins; pot = bag[spare()]; showCoins(true); sound.buy(); drawNursery(); drawGarden();
    });
    row.innerHTML = decorArt(kind); go.disabled = bag.coins < price; go.setAttribute("aria-label", T.buyLabel(T.decor[kind], price));
    p.append(make("b", "", T.decor[kind]), make("small", "", n ? T.owned(n) : "")); row.append(p, go); return row;
  }));
}
function openNursery() { wake(); drawNursery(); $("nursery").showModal(); $("nursery").scrollTop = 0; }
$("garden-go").onclick = () => { held = null; drawGarden(); showCoins(); view("garden"); };
$("garden-back").onclick = () => { showHome(); scrollTo(0, 0); };
$("garden-shop").onclick = openNursery;
$("garden-stow").onclick = () => { stowDecor(held.bed); held = null; sound.put(); drawGarden(); };
