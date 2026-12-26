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

/* ---------- Besuch ----------
   Wer wozu kommt, die Reihenfolge ist die im Gästebuch. Neue Figuren stehen mit dem Fuß auf der Null. */
const creature = inner => `<svg viewBox="-22 -38 44 42" aria-hidden="true">${inner}</svg>`;
const racer = kind => `<svg class="horse" viewBox="0 0 120 90" aria-hidden="true">${PETS[kind].body}</svg>`;
const eyes = (xs, y, r = 2) => xs.map(x => `<circle cx="${x}" cy="${y}" r="${r}" fill="#2a1a14"/>`).join("");
const GUESTS = {
  frog: {likes: ["pond", "well"], art: () => creature('<ellipse cx="-12" cy="-3" rx="8" ry="4" fill="#3f8f3a"/><ellipse cx="12" cy="-3" rx="8" ry="4" fill="#3f8f3a"/>'
    + '<ellipse cy="-11" rx="14" ry="11" fill="#5fb84a"/><ellipse cy="-8" rx="9" ry="7" fill="#d6f0a8"/><circle cx="-7" cy="-22" r="6" fill="#5fb84a"/>'
    + '<circle cx="7" cy="-22" r="6" fill="#5fb84a"/><circle cx="-7" cy="-23" r="3.600" fill="#fff"/><circle cx="7" cy="-23" r="3.600" fill="#fff"/>' + eyes([-7, 7], -23)
    + '<path d="M-7-13q7 6 14 0" fill="none" stroke="#2a5a22" stroke-width="1.600" stroke-linecap="round"/>')},
  duck: {likes: ["pond"], art: () => `<svg viewBox="-16 -23 32 30" aria-hidden="true">${duckBody("#ffd75e")}</svg>`},
  butterfly: {likes: ["flowers", "bush", "sunflowers"], art: () => creature('<g fill="#c79bff" stroke="#7a4fc0" stroke-width="1.400"><ellipse cx="-10" cy="-27" rx="10" ry="9"/>'
    + '<ellipse cx="10" cy="-27" rx="10" ry="9"/><ellipse cx="-8" cy="-13" rx="7" ry="7"/><ellipse cx="8" cy="-13" rx="7" ry="7"/></g>'
    + '<circle cx="-11" cy="-28" r="3" fill="#fff"/><circle cx="11" cy="-28" r="3" fill="#fff"/><rect x="-2.500" y="-30" width="5" height="24" rx="2.500" fill="#4a2c1c"/>'
    + '<path d="M-1-30q-2-6-6-7M1-30q2-6 6-7" fill="none" stroke="#4a2c1c" stroke-width="1.400" stroke-linecap="round"/>')},
  bee: {likes: ["hive"], art: () => THING.bee},
  bird: {likes: ["tree", "fountain", "arbour"], art: () => creature('<path d="M-4-6v6M4-6v6" stroke="#8a5a2c" stroke-width="2"/><path d="M-9-15l-12-7 3 13z" fill="#2f6fc0"/>'
    + '<ellipse cy="-14" rx="13" ry="10" fill="#4f9be6"/><ellipse cx="3" cy="-11" rx="8" ry="6" fill="#ffd9a0"/><circle cx="7" cy="-23" r="8" fill="#4f9be6"/>'
    + '<path d="M14-24l7 2-7 3z" fill="#ff9a3d"/><path d="M-8-17q8-4 10 4-8 3-10-4z" fill="#2f6fc0"/>' + eyes([9], -25))},
  squirrel: {likes: ["tree"], art: () => creature('<path d="M-5-3C-22 0-24-22-14-32c7-7 16-2 11 4-3-3-8 1-7 7 1 7 9 9 8 16z" fill="#c4622a"/>'
    + '<ellipse cx="3" cy="-10" rx="9" ry="11" fill="#d9773a"/><ellipse cx="6" cy="-8" rx="5" ry="7" fill="#ffe2c0"/><circle cx="7" cy="-25" r="8" fill="#d9773a"/>'
    + '<path d="M1-30l1-8 5 6zM9-32l5-6v9z" fill="#c4622a"/><ellipse cx="7" cy="-1" rx="8" ry="2.500" fill="#c4622a"/><circle cx="14" cy="-13" r="4" fill="#8a5a2c"/>'
    + eyes([9], -26) + eyes([15], -23, 1.5))},
  cat: {likes: ["bench"], art: () => racer("katze")},
  owl: {likes: ["lantern"], art: () => creature('<path d="M-13-28l-1-10 9 5h10l9-5-1 10z" fill="#8a6240"/><ellipse cy="-16" rx="14" ry="16" fill="#8a6240"/>'
    + '<ellipse cy="-10" rx="9" ry="9" fill="#e8cfa4"/><circle cx="-6" cy="-24" r="6.500" fill="#fff6e8"/><circle cx="6" cy="-24" r="6.500" fill="#fff6e8"/>'
    + eyes([-6, 6], -24, 2.8) + '<path d="M-3-19h6l-3 5z" fill="#ff9a3d"/><path d="M-6-1v2M-3-1v2M3-1v2M6-1v2" stroke="#ff9a3d" stroke-width="2"/>')},
  hedgehog: {likes: ["mushrooms"], art: () => racer("igel")}
};
/* Höchstens zwei bis drei auf einmal, bei jedem Besuch reihum andere. Wer schon da war, steht im Gästebuch. */
function guestsNow() {
  const {beds, guests, visits} = myGarden, here = Object.keys(GUESTS).filter(k => GUESTS[k].likes.some(d => beds.includes(d)));
  const now = Array.from({length: Math.min(here.length, 2 + visits % 2)}, (_, i) => here[(visits + i) % here.length]);
  const first = now.filter(k => !guests.includes(k)); if (first.length) { guests.push(...first); storeGarden(); }
  return now;
}
const visitGarden = () => { myGarden.visits = whole(myGarden.visits + 1); storeGarden(); };

/* beds: was auf jedem Platz steht, "" ist frei. shed: wie viele Stücke je Sorte im Schuppen liegen. */
const myGarden = {beds: [], shed: {}, guests: [], visits: 0};
{
  let g = {}; try { g = parse(localStorage.getItem(MY_GARDEN)); } catch (e) {}
  for (let i = 0; i < BEDS; i++) myGarden.beds[i] = Object.hasOwn(DECOR, g.beds?.[i]) ? g.beds[i] : "";
  for (const kind in DECOR) myGarden.shed[kind] = whole(g.shed?.[kind]);
  myGarden.guests = Object.keys(GUESTS).filter(k => Array.isArray(g.guests) && g.guests.includes(k)); myGarden.visits = whole(g.visits);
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
  drawGuests();
}
/* Jeder Gast sitzt vorn an dem Platz, der ihn angelockt hat, ein zweiter dort links. Beim Setzen lassen sie die Plätze frei. */
let seated = "";
function drawGuests() {
  const {beds} = myGarden, taken = [], seats = guestsNow().map(kind => {
    const near = beds.flatMap((d, i) => GUESTS[kind].likes.includes(d) ? [i] : []), bed = near.find(i => !taken.includes(i)) ?? near[0];
    const left = taken.includes(bed); taken.push(bed); return {kind, bed, left};
  }), sign = JSON.stringify(seats);
  $("garden-guests").classList.toggle("aside", !!held);
  if (sign === seated) return; seated = sign; // Sonst hüpfen sie bei jedem Tippen neu herein
  $("garden-guests").replaceChildren(...seats.map(({kind, bed, left}) => {
    const b = button("", "", () => { $("garden-hint").textContent = T.visitorSays[kind]; });
    b.innerHTML = GUESTS[kind].art(); b.setAttribute("aria-label", T.visitors[kind]);
    b.style.cssText = `grid-area:${Math.floor(bed / 3) + 1}/${bed % 3 + 1};justify-self:${left ? "start" : "end"}`; return b;
  }));
}
function openGuestbook() {
  wake(); $("guestbook-list").replaceChildren(...Object.entries(GUESTS).map(([kind, {likes, art}]) => {
    const seen = myGarden.guests.includes(kind), row = make("div", seen ? "good-row" : "good-row unseen"), p = make("p");
    row.innerHTML = art(); p.append(make("b", "", T.visitors[kind]), make("small", "", seen ? T.wasHere : T.neverSeen),
      make("span", "", T.likes(likes.map(d => T.decor[d]).join(", ")))); row.append(p); return row;
  }));
  $("guestbook").showModal(); $("guestbook").scrollTop = 0;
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
$("garden-go").onclick = () => { held = null; seated = ""; visitGarden(); drawGarden(); showCoins(); view("garden"); };
$("garden-back").onclick = () => { showHome(); scrollTo(0, 0); };
$("garden-shop").onclick = openNursery;
$("garden-book").onclick = openGuestbook;
$("garden-stow").onclick = () => { stowDecor(held.bed); held = null; sound.put(); drawGarden(); };
