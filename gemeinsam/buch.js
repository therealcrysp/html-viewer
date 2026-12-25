"use strict";
/* ---------- Das Buch zum Weg ----------
   Oben stehen ein paar Zahlen, darunter das Kapitel, in dem man gerade ist, ein Ausblick auf die nächsten und dann alles Geschaffte, das Neueste zuerst. Ein Tipp auf ein Kapitel fliegt noch einmal darüber.
   Das Spiel liefert GAME.facts(), die Zahlen als Elemente, und GAME.page(i) mit dem Namen (name), der Zeile darunter (note) und dem Bild (view) von Kapitel i. */
const doneIn = i => Math.max(0, Math.min(LEG, way.stage - 1 - i * LEG)); // Wie viele Stufen von Kapitel i geschafft sind
/* Gezeichnet wird nur, was man gleich sieht, und was weit weg ist, wird wieder abgeräumt. So bleibt das Buch auch mit Hunderten von Kapiteln schnell. */
const viewOf = new WeakMap(), fillView = e => { if (!e.firstChild) e.innerHTML = viewOf.get(e)(); }, seen = new IntersectionObserver(list => { for (const {target, isIntersecting} of list) if (isIntersecting) fillView(target); else target.replaceChildren(); }, {root: $("book"), rootMargin: "420px 0px"});
function pageOf(i) {
  const done = doneIn(i), now = legOf(way.stage), {name, note, view, tone} = GAME.page(i), e = make(done ? "button" : "div", `page${i === now ? " now" : i > now ? " shut" : ""}`), box = make("span", "view");
  viewOf.set(box, view); e.append(box, make("b", "", name), make("small", "", note)); if (i > now) e.insertAdjacentHTML("beforeend", LOCK); if (tone) e.style.background = tone; e.style.setProperty("--part", done / LEG);
  if (done) { e.type = "button"; e.onclick = () => tour(i * LEG + 1, i * LEG + done); } return e;
}
function drawBook() {
  const now = legOf(way.stage), pages = (from, n, step) => Array.from({length: n}, (_, k) => pageOf(from + k * step)), past = now ? [make("h3", "", T.beenThere), ...pages(now - 1, now, -1)] : [];
  $("facts").replaceChildren(...GAME.facts()); $("book-note").textContent = way.stage > 1 ? T.bookNote : T.bookEmpty;
  seen.disconnect(); $("pages").replaceChildren(pageOf(now), make("h3", "", T.nextUp), ...pages(now + 1, now ? 2 : 4, 1), make("p", "", T.noEnd), ...past); const views = $("pages").querySelectorAll(".view"); [...views].slice(0, 5).forEach(fillView); views.forEach(e => seen.observe(e));
}
/* Eine Zahl mit ihrer Beschriftung */
const fact = (value, text, kind = "") => { const e = make("div", kind); e.append(value, make("span", "", text)); return e; };
$("book-open").onclick = () => { drawBook(); $("book").showModal(); $("book").scrollTop = 0; };
$("book").onclick = e => { if (e.target === $("book") || e.target.closest("[data-close]")) shut($("book")); };
