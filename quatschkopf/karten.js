"use strict";
/* ---------- Die Karten ----------
   Die Texte stehen in karten/de.js, T.deck.cah ist der zweite Stapel dort. Zwischen den Geräten reicht die Nummer einer Karte, deshalb spielen nur gleiche Fassungen zusammen.
   ASKS: alle Fragen. kind sagt, wie sie im Chat aussehen und was dazu passt. CARDS: alle Antworten. kind ist "thing" (ein Ding), "line" (ein Satz) oder "sound" (eine Sprachnachricht), group die Überschrift im Paket.
   half: Auf Fragen passen entweder Dinge ("thing") oder Sätze und Geräusche ("line"). Beide Seiten tragen, wozu sie gehören. */
const ASKS = [], CARDS = [], SPOKEN = ["line", "gone", "voice", "talk"]; // Diese Fragen wollen einen Satz. talk will zwei und sieht im Chat aus wie pair
for (const deck of [T.deck, T.deck.cah]) for (const wild of [false, true]) {
  const {asks, things, lines} = deck[wild ? "wild" : "mild"];
  for (const [kind, list] of Object.entries(asks)) for (const text of list) ASKS.push({text, kind: kind === "talk" ? "pair" : kind, half: SPOKEN.includes(kind) ? "line" : "thing", wild});
  for (const [kind, groups] of [["thing", things], ["line", lines]]) for (const [group, list] of Object.entries(groups)) for (const text of list) CARDS.push({text, kind, half: kind, group, wild});
}
for (const [group, text] of Object.entries(T.deck.sounds)) CARDS.push({text, kind: "sound", half: "line", group, wild: false});
/* Eine Karte ist eine Nummer oder ein selbst geschriebener Text. */
const cardText = card => typeof card === "string" ? card : CARDS[card]?.text || "";
