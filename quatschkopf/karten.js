"use strict";
/* ---------- Die Karten ----------
   Die Texte stehen in karten/de.js. Zwischen den Geräten reicht die Nummer einer Karte, deshalb spielen nur gleiche Fassungen zusammen.
   ASKS: alle Fragen. kind sagt, wie sie im Chat aussehen und was dazu passt. CARDS: alle Antworten. kind ist "thing" (ein Ding), "line" (ein Satz) oder "sound" (eine Sprachnachricht), group die Überschrift im Paket. */
const ASKS = [], CARDS = [];
for (const wild of [false, true]) {
  const {asks, things, lines} = T.deck[wild ? "wild" : "mild"];
  for (const [kind, list] of Object.entries(asks)) for (const text of list) ASKS.push({text, kind, wild});
  for (const [kind, groups] of [["thing", things], ["line", lines]]) for (const [group, list] of Object.entries(groups)) for (const text of list) CARDS.push({text, kind, group, wild});
}
for (const [group, text] of Object.entries(T.deck.sounds)) CARDS.push({text, kind: "sound", group, wild: false});
/* Eine Karte ist eine Nummer oder ein selbst geschriebener Text. */
const cardText = card => typeof card === "string" ? card : CARDS[card]?.text || "";
