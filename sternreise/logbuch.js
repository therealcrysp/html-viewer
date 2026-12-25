"use strict";
/* ---------- Logbuch ----------
   Zeigt, wo man schon war: jeder Sektor als Streifen mit seinen zehn Planeten, die besuchten leuchten. Ein Tipp darauf fliegt noch einmal darüber.
   Gespeichert werden dafür nur vier Werte: geräumte Steine, die längste Kette und die längste Reihe mit ihrer Farbe. Die Planeten selbst ergeben sich aus der Stufe. */
const LOG = "steinrennen-logbuch", diary = {stones: 0, chain: 0, long: 0, hue: "a"};
{ let b = {}; try { b = parse(localStorage.getItem(LOG)); } catch (e) {} diary.stones = Number.isSafeInteger(b.stones) && b.stones > 0 ? b.stones : 0; for (const k of ["chain", "long"]) diary[k] = Math.min(64, whole(b[k])); if (b.hue in SHAPES) diary.hue = b.hue; }
/* Trägt ein, was ein Zug samt allem, was er ausgelöst hat, geräumt hat. turns: seine Ergebnisse aus den Regeln */
function jot(turns) {
  const lit = b => [...b.cells, ...b.next.flatMap(lit)], steps = turns.flatMap(t => t.steps);
  for (const s of steps) { diary.stones += new Set([...s.groups.flatMap(g => g.cells), ...s.blasts.flatMap(lit)]).size; for (const g of s.groups) if (g.cells.length > diary.long) { diary.long = g.cells.length; diary.hue = g.color; } }
  diary.chain = Math.max(diary.chain, ...turns.map(t => t.chain || 0)); try { localStorage.setItem(LOG, JSON.stringify(diary)); } catch (e) {}
}
/* Wie viele Planeten des Sektors i besucht sind: jetzt, in der laufenden Runde durch alle Sektoren, und insgesamt */
function visitsIn(i) { const done = way.stage - 1, round = SECTORS.length * SECTOR, loops = Math.floor(done / round), here = Math.max(0, Math.min(SECTOR, done % round - i * SECTOR)); return {here, loops, total: loops * SECTOR + here}; }
/* Der Streifen eines Sektors: Himmel, Wahrzeichen und seine zehn Planeten ab der Stufe first */
function panorama(first) {
  const sky = skyOf(first), {key} = sectorOf(first), dice = diceOf(way.base, first, 91), at = (a, b) => between(dice, a, b), [w, tall, art] = THINGS[key][3](diceOf(way.base, first + 9, 58)), size = Math.min(.62, 66 / tall, 92 / w), spots = Array.from({length: SECTOR}, (_, k) => [21 + k * 33, 88 + (k % 2 ? -4 : 5)]);
  return `<svg class="view" viewBox="0 0 340 112" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${oval(250, 36, 150, 52, `url(#cloud-${key})`)}${oval(60, 90, 130, 40, `url(#cloud-${key})`)}${row(26, i => ball(at(0, 340), at(0, 112), i % 5 ? .6 : 1.1, i % 3 ? "#ffffff" : sky.glow, `opacity="${short(at(.3, .85))}"`))}${dyed(group(286, 66, size, art))}${line(`M${spots.map(p => p.join(" ")).join("L")}`, sky.glow, 1.4, 'stroke-dasharray=".1 4.5" opacity=".7"')}${spots.map(([x, y], k) => group(x, y, k === SECTOR - 1 ? .31 : .275, dyed(globe(first + k, first + k < way.stage)))).join("")}</svg>`;
}
function drawBook() {
  const done = way.stage - 1, fact = (value, text, kind = "") => { const e = make("div", kind); e.append(value, make("span", "", text)); return e; }, gems = make("p", "chainlet"); gems.append(...Array.from({length: Math.min(9, diary.long)}, () => gem(diary.hue)));
  $("facts").replaceChildren(...[done && fact(make("b", "", num(done)), T.planetsN(done)), diary.stones > 99 && fact(make("b", "", num(diary.stones)), T.stonesN(diary.stones)), diary.chain > 2 && fact(make("b", "", `×${diary.chain}`), T.longestChain), diary.long > 3 && fact(gems, `${T.longestRow}:\u00a0${diary.long}`)].filter(Boolean));
  $("book-note").textContent = done ? T.bookNote : T.bookEmpty;
  $("pages").replaceChildren(...SECTORS.map((sector, i) => {
    const {here, loops, total} = visitsIn(i), now = sectorOf(way.stage) === sector, open = total || now, first = (here || !total ? loops : loops - 1) * SECTORS.length * SECTOR + i * SECTOR + 1, e = make(total ? "button" : "div", `page${now ? " now" : ""}${open ? "" : " shut"}`), {top, bottom} = skyOf(first), paint = () => e.insertAdjacentHTML("afterbegin", panorama(first));
    e.style.background = `linear-gradient(${top},${bottom})`; if (i < 5 || calm.matches) paint(); else setTimeout(paint, 380 + 40 * i); // Weiter unten wird erst gezeichnet, wenn das Buch schon offen ist
    e.append(make("b", "", T.sectors[sector.key]), make("small", "", !open ? T.fromStage(i * SECTOR + 1) : loops ? T.visitedN(total) : T.visitedOf(here, SECTOR))); if (!open) e.insertAdjacentHTML("beforeend", LOCK);
    if (total) { e.type = "button"; e.onclick = () => tour(first, first + (here || SECTOR) - 1); } return e;
  }));
}
$("book-open").onclick = () => { wake(); drawBook(); $("book").showModal(); $("book").scrollTop = 0; };
$("book").onclick = e => { if (e.target === $("book") || e.target.closest("[data-close]")) shut($("book")); };
/* Noch einmal über die Planeten first bis last fliegen. Danach liegt die Karte dort, wo sie enden. */
async function tour(first, last) {
  const own = ++walking, gone = () => own !== walking || $("path").hidden, n = last - first + 1; await shut($("book")); if (gone()) return;
  if (calm.matches) { $("road").scrollTop = (chart.stage - last) * chart.h; return fillChart(); }
  drawVista(last, true); banner(T.sectors[sectorOf(last).key], T.visitedN(n), last, n); await fly({from: first - .55, home: last, stops: [{at: last, ms: 700 + 460 * (n - 1), stay: 500}], pass: ringing()});
}
