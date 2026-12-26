"use strict";
/* ---------- Regeln ----------
   Oben die Grundlagen als Karten, darunter Kapitel zum Aufklappen: kurze Sätze, jeder mit einem Bild davor. Ein Tipp auf eine Karte zeigt die Vorführung.
   Welche Kapitel es gibt, steht in anleitung.js des Spiels, die Texte stehen im Sprachpaket. art ist ein Bild als Quelltext oder ein fertiges Element.
   Ein Kapitel hat only: "solo" oder "multi", wenn es nur dort gilt, und if, wenn es von den Einstellungen abhängt. */
const emblem = art => { const e = make("span", "emblem"); e.setAttribute("aria-hidden", "true"); if (typeof art === "string") e.innerHTML = art; else e.append(art); return e; };
const stroke = path => `<svg class="stroke" viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`; // Einfaches Zeichen aus Linien
function tidbit(art, ...text) { const row = make("div", "tidbit"), p = make("p"); p.append(...text); row.append(emblem(art), p); return row; }
function chapter(key, art, title, ...parts) {
  const box = make("section", "chapter"), h = make("h3"), head = button("", "", () => unroll(box)), body = make("div", "scroll"), inner = make("div"); box.dataset.key = key; body.id = `chapter-${key}`;
  head.setAttribute("aria-controls", body.id); head.append(emblem(art), make("span", "", title)); head.insertAdjacentHTML("beforeend", stroke("M6 9l6 6 6-6")); h.append(head); inner.append(...parts); body.append(inner); box.append(h, body); unroll(box, false); return box;
}
/* Klappt ein Kapitel auf oder zu. Reicht es unten aus dem Bild, rückt der Dialog beim Aufklappen mit, höchstens bis die Überschrift oben steht. */
function unroll(box, on = !box.classList.contains("open")) {
  box.classList.toggle("open", on); box.querySelector("button").setAttribute("aria-expanded", on); const page = box.closest("dialog"), end = performance.now() + 380; if (!on || !page?.open) return;
  const follow = () => { const view = page.getBoundingClientRect(), own = box.getBoundingClientRect(), more = Math.min(own.bottom + 26 - view.bottom, own.top - view.top - 84); if (more > 0) page.scrollTop += more; if (performance.now() < end) requestAnimationFrame(follow); }; follow();
}
/* Kapitel und Zeichen, die in allen Spielen gleich sind */
const GLOBE = "M12 3.500a8.500 8.500 0 1 0 0 17 8.500 8.500 0 0 0 0-17zM4 9.300h16M4 14.700h16M12 3.500c-4.600 4.600-4.600 12.400 0 17M12 3.500c4.600 4.600 4.600 12.400 0 17", SIGNAL = "M2.500 9.500a14 14 0 0 1 19 0M6 13.500a9 9 0 0 1 12 0M9.500 17.200a4 4 0 0 1 5 0M12 20.200v.1", PHONE = "M8 3.500h8a1.500 1.500 0 0 1 1.500 1.500v14a1.500 1.500 0 0 1-1.500 1.500H8A1.500 1.500 0 0 1 6.500 19V5A1.500 1.500 0 0 1 8 3.500zM11 17.500h2", SLIDERS = "M4 7h16M4 17h16M9 4.500v5M15 14.500v5";
const CHEQUERED = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M9 4v33" stroke="#7b5a3c" stroke-width="3.500" stroke-linecap="round"/><path d="M10.500 5.500h24v17h-24z" fill="#fff" stroke="#14233a" stroke-width="1.500" stroke-linejoin="round"/><path d="M10.500 5.500h6v5.700h-6zM22.500 5.500h6v5.700h-6zM16.500 11.200h6v5.700h-6zM28.500 11.200h6v5.700h-6zM10.500 16.900h6v5.600h-6zM22.500 16.900h6v5.600h-6z" fill="#14233a"/></svg>';
const NETWORK = {only: "multi", art: () => stroke(SIGNAL), title: () => T.connection.title, parts: () => [tidbit(stroke(GUEST), T.connection.join), tidbit(stroke(SIGNAL), T.connection.wifi), tidbit(stroke(PHONE), T.connection.hotspot), tidbit(stroke(GLOBE), T.connection.far), tidbit(stroke(PHONE), T.connection.android), tidbit(stroke("M19.500 12a7.500 7.500 0 1 1-2.300-5.400M19.500 3v4.500H15"), T.connection.lost)]};
const ABOUT = {art: () => stroke("M12 3.500a8.500 8.500 0 1 0 0 17 8.500 8.500 0 0 0 0-17zM12 11v5M12 7.800v.1"), title: () => T.privacy.title, parts: () => [T.privacy.local, T.serverNote, T.licenceNote].map(text => make("p", "", text))};
/* Öffnet die Regeln. Im Spiel steht dort nur, was gerade gilt, im Menü alles. mode: "solo", "multi" oder leer, rules: die geltenden Einstellungen, inside: schon im Raum, help: gleich das Kapitel zum Verbinden */
function openGuide(basics, chapters, {mode, rules, inside, help}) {
  const fits = ([, c]) => (!mode || !c.only || c.only === mode) && (!c.if || c.if(rules));
  $("basics").replaceChildren(...Object.entries(basics).filter(fits).map(([key, b]) => showcase(key, b.art())));
  $("guide").replaceChildren(...Object.entries(chapters).filter(fits).map(([key, c]) => chapter(key, c.art(), c.title?.() || T.guide[key].title, ...c.parts(T.guide[key], rules, inside))));
  $("rules").showModal(); $("rules").scrollTop = 0; if (help) unroll(document.querySelector('#guide [data-key="net"]'), true);
}
