"use strict";
/* ---------- Gartenbuch ----------
   Was in gemeinsam/buch.js steht, bekommt hier seine Zahlen und Bilder. Gespeichert werden dafür nur die Zahl der gelegten Wörter und das längste Wort. Die Gärten selbst ergeben sich aus der Stufe. */
const BOOK = "wortregen-buch", book = {words: 0, longest: ""};
{ let b = {}; try { b = parse(localStorage.getItem(BOOK)); } catch (e) {} book.words = whole(b.words); if (typeof b.longest === "string" && /^\p{L}{3,30}$/u.test(b.longest)) book.longest = b.longest; }
/* Trägt ein gelegtes Wort ein. Gibt zurück, ob es das bisher längste ist. */
function jot(word) {
  const longer = word.length > book.longest.length, first = !book.longest; book.words++; if (longer) book.longest = word; try { localStorage.setItem(BOOK, JSON.stringify(book)); } catch (e) {} return longer && !first;
}
GAME.facts = () => {
  const done = way.stage - 1, spell = make("p", "spell"); spell.append(...[...book.longest].map(l => make("i", "", l)));
  return [done && fact(make("b", "", num(done)), T.gardensN(done)), book.words > 19 && fact(make("b", "", num(book.words)), T.wordsLaid), book.longest && fact(spell, T.longestWord, "wide")].filter(Boolean);
};
GAME.page = i => { const first = i * LEG + 1; return {name: landName(first), note: first > way.stage ? T.fromStage(first) : T.bloomOf(doneIn(i), LEG), view: () => postcard(landAt(i), doneIn(i) > 0)}; };
/* Noch einmal über die Gärten first bis last fliegen. Danach liegt die Karte dort, wo sie enden. */
async function tour(first, last) {
  const own = ++walking, gone = () => own !== walking || $("path").hidden, n = last - first + 1; await shut($("book")); if (gone()) return;
  if (calm.matches) { $("road").scrollTop = (chart.stage - last) * chart.h; return fillChart(); }
  drawVista(last); document.body.dataset.land = landOf(last).key; banner(landName(last), T.bloomN(n), n); await fly({from: first - .55, home: last, stops: [{at: last, ms: 700 + 460 * (n - 1), stay: 500}], pass: ringing()});
  if (!gone()) document.body.dataset.land = landOf(way.stage).key;
}
