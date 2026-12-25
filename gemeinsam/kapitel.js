"use strict";
/* ---------- Regeln ----------
   Oben die Grundlagen als Karten, darunter Kapitel zum Aufklappen: kurze Sätze, jeder mit einem Bild davor. Ein Tipp auf eine Karte zeigt die Vorführung.
   Welche Kapitel es gibt, steht in anleitung.js des Spiels, die Texte stehen im Sprachpaket. art ist ein Bild als Quelltext oder ein fertiges Element. */
const emblem = art => { const e = make("span", "emblem"); e.setAttribute("aria-hidden", "true"); if (typeof art === "string") e.innerHTML = art; else e.append(art); return e; };
const stroke = path => `<svg class="stroke" viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`; // Einfaches Zeichen aus Linien
function tidbit(art, ...text) { const row = make("div", "tidbit"), p = make("p"); p.append(...text); row.append(emblem(art), p); return row; }
function showcase(key, art) {
  const [title] = T.basics[key] || T.hurdles[key], b = button("", "showcase", () => explain([key])); b.append(emblem(art), make("b", "", title)); b.setAttribute("aria-label", T.showMe(title)); return b;
}
function chapter(key, art, title, ...parts) {
  const box = make("section", "chapter"), h = make("h3"), head = button("", "", () => unroll(box)), body = make("div", "scroll"), inner = make("div"); box.dataset.key = key; body.id = `chapter-${key}`;
  head.setAttribute("aria-controls", body.id); head.append(emblem(art), make("span", "", title)); head.insertAdjacentHTML("beforeend", stroke("M6 9l6 6 6-6")); h.append(head); inner.append(...parts); body.append(inner); box.append(h, body); unroll(box, false); return box;
}
/* Klappt ein Kapitel auf oder zu. Reicht es unten aus dem Bild, rückt der Dialog beim Aufklappen mit, höchstens bis die Überschrift oben steht. */
function unroll(box, on = !box.classList.contains("open")) {
  box.classList.toggle("open", on); box.querySelector("button").setAttribute("aria-expanded", on); const page = box.closest("dialog"), end = performance.now() + 380; if (!on || !page?.open) return;
  const follow = () => { const view = page.getBoundingClientRect(), own = box.getBoundingClientRect(), more = Math.min(own.bottom + 26 - view.bottom, own.top - view.top - 84); if (more > 0) page.scrollTop += more; if (performance.now() < end) requestAnimationFrame(follow); }; follow();
}
