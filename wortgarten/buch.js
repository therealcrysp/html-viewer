"use strict";
/* ---------- Gartenbuch ----------
   Zeigt, was schon blüht: jede Gegend mit Bild und der Zahl ihrer Gärten. Ein Tipp darauf fliegt noch einmal darüber.
   Gespeichert werden dafür nur die Zahl der gelegten Wörter und das längste Wort. Die Gärten selbst ergeben sich aus der Stufe. */
const BOOK = "wortregen-buch", book = {words: 0, longest: ""};
{ let b = {}; try { b = parse(localStorage.getItem(BOOK)); } catch (e) {} book.words = whole(b.words); if (typeof b.longest === "string" && /^\p{L}{3,30}$/u.test(b.longest)) book.longest = b.longest; }
/* Trägt ein gelegtes Wort ein. Gibt zurück, ob es das bisher längste ist. */
function jot(word) {
  const longer = word.length > book.longest.length, first = !book.longest; book.words++; if (longer) book.longest = word; try { localStorage.setItem(BOOK, JSON.stringify(book)); } catch (e) {} return longer && !first;
}
/* Wie viele Gärten der Gegend i blühen: jetzt, in der laufenden Runde durch alle Gegenden, und insgesamt */
function bloomsIn(i) { const done = way.stage - 1, round = LANDS.length * REGION, loops = Math.floor(done / round), here = Math.max(0, Math.min(REGION, done % round - i * REGION)); return {here, loops, total: loops * REGION + here}; }
function drawBook() {
  const done = way.stage - 1, fact = (value, text, kind = "") => { const e = make("div", kind); e.append(value, make("span", "", text)); return e; }, spell = make("p", "spell"); spell.append(...[...book.longest].map(l => make("i", "", l)));
  $("facts").replaceChildren(...[done && fact(make("b", "", num(done)), T.gardensN(done)), book.words > 19 && fact(make("b", "", num(book.words)), T.wordsLaid), book.longest && fact(spell, T.longestWord, "wide")].filter(Boolean));
  $("book-note").textContent = done ? T.bookNote : T.bookEmpty;
  $("pages").replaceChildren(...LANDS.map((land, i) => {
    const {here, loops, total} = bloomsIn(i), now = landOf(way.stage) === land, open = total || now, e = make(total ? "button" : "div", `page${now ? " now" : ""}${open ? "" : " shut"}`), first = (here ? loops : loops - 1) * LANDS.length * REGION + i * REGION + 1;
    e.innerHTML = postcard(land, !!total) + (open ? "" : LOCK); e.append(make("b", "", T.lands[land.key]), make("small", "", !open ? T.fromStage(i * REGION + 1) : loops ? T.bloomN(total) : T.bloomOf(here, REGION))); e.style.setProperty("--part", here / REGION);
    if (total) { e.type = "button"; e.onclick = () => tour(first, first + (here || REGION) - 1); } return e;
  }));
}
$("book-open").onclick = () => { drawBook(); $("book").showModal(); $("book").scrollTop = 0; };
$("book").onclick = e => { if (e.target === $("book") || e.target.closest("[data-close]")) shut($("book")); };
/* Noch einmal über die Gärten first bis last fliegen. Danach liegt die Karte dort, wo sie enden. */
async function tour(first, last) {
  const own = ++walking, gone = () => own !== walking || $("path").hidden; await shut($("book")); if (gone()) return; let bell = 0;
  if (calm.matches) { $("road").scrollTop = (chart.stage - last) * chart.h; return fillChart(); }
  drawVista(last); document.body.dataset.land = landOf(last).key; banner(T.lands[landOf(last).key], T.bloomN(last - first + 1), last - first + 1);
  await fly({from: first - .55, home: last, stops: [{at: last, ms: 700 + 460 * (last - first), stay: 500}], pass: s => { chime(5 + bell++ % 8); const e = yards.get(s)?.[1].querySelector(".plants"); if (e) glitz(e, 7, 0); }});
  if (!gone()) document.body.dataset.land = landOf(way.stage).key;
}
