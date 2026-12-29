"use strict";
/* ---------- Welche Zelle was ist ----------
   Jedes Blatt ist ein PNG in diesem Ordner mit gleich großen Zellen, in jeder Zelle liegt genau ein Bild. Unten steht eine Zeile je Reihe im Blatt, von links nach rechts.
   Ein Bild ändern: das PNG öffnen, in die Zelle malen, unter demselben Namen speichern, fertig. Größe und Aufteilung des Blatts bleiben gleich, der Hintergrund bleibt durchsichtig,
   und am Rand jeder Zelle bleiben ein paar Pixel frei, damit nichts in die Nachbarzelle ragt. Das Raster beginnt links oben bei 0, ohne Abstand zwischen den Zellen. Der Name vor dem Doppelpunkt ist der Name im Programm, der Text dahinter erklärt nur.
   cell: Breite und Höhe einer Zelle in Pixeln */
const TILES = {
  /* extras.png: 5 × 1 Zellen */
  extras: {cell: [256, 256], rows: [
    {mini: "Minibombe", bomb: "Bombe", rocket: "Rakete", storm: "Gewitterwolke, auch auf den Schildern schwerer Gärten", lens: "Lupe"}
  ]},
  /* hindernisse.png: 7 × 4 Zellen */
  hindernisse: {cell: [256, 256], rows: [
    {iceCracked: "Eis, eine Lage übrig", iceChipped: "Eis, zwei Lagen", ice: "Eis, drei Lagen", rime: "Eis über einem Buchstaben", glass: "dasselbe Eis, solange der Buchstabe gewählt ist", frost: "Zeichen für eingefrorene Buchstaben", dry: "trockene Erde"},
    {seed: "Samen", bloom: "Blume", weed: "Unkraut", vine: "Ranke", root: "Wurzel, eine Schicht", rootThick: "Wurzel, zwei Schichten", worm: "Raupe"},
    {gnome1: "Frostwichtel mit einem Leben", gnome2: "Frostwichtel mit zwei Leben", gnome3: "Frostwichtel mit drei Leben", budOpen: "Knospe, fast offen", budHalf: "Knospe, halb offen", budShut: "Knospe, geschlossen", nectar: "Honig auf einem Stein"},
    {bee: "Biene ohne Flügel", beeWings: "ihre Flügel"}
  ]},
  /* zeichen.png: 6 × 3 Zellen. Tau, Zeichen der Aufgaben, das Futter der Figuren und der besondere Stein jeder Jahreszeit */
  zeichen: {cell: [256, 256], rows: [
    {drop: "Tautropfen", riddle: "Rätsel", star: "Stern", honey: "Honigtropfen", chain: "Blumenkette"},
    {pferdFood: "Futter vom Pferd", igelFood: "Futter vom Igel", hundFood: "Futter vom Hund", mausFood: "Futter von der Maus", haseFood: "Futter vom Hasen", katzeFood: "Futter von der Katze"},
    {weihnachten: "besonderer Stein an Weihnachten", halloween: "an Halloween", sommer: "im Sommer", fruehling: "im Frühling"}
  ]},
  /* figuren.png: 9 × 6 Zellen, in jeder Reihe eine Figur in ihren Teilen, alle laufen nach rechts. Das Spiel legt die Teile aufeinander und bewegt sie einzeln, deshalb muss jedes an seiner Stelle in der Zelle bleiben.
     figuren-farbe.png hat dieselben Zellen: Was dort deckend ist, bekommt die Farbe des Spielers, darüber liegt das Bild aus figuren.png. */
  figuren: {cell: [384, 288], rows: [
    {pferdFarLeg1: "Pferd: hinteres Bein der fernen Seite", pferdFarLeg2: "Pferd: vorderes Bein der fernen Seite", pferdTail: "Pferd: Schwanz", pferdBody: "Pferd: Körper", pferdLeg1: "Pferd: hinteres Bein", pferdLeg2: "Pferd: vorderes Bein"},
    {igelFarLeg1: "Igel: hinteres Bein der fernen Seite", igelFarLeg2: "Igel: vorderes Bein der fernen Seite", igelBody: "Igel: Körper", igelFlap: "Igel: Satteltuch", igelFront: "Igel: was vor dem Ohr oder Satteltuch liegt", igelLeg1: "Igel: hinteres Bein", igelLeg2: "Igel: vorderes Bein"},
    {hundFarLeg1: "Hund: hinteres Bein der fernen Seite", hundFarLeg2: "Hund: vorderes Bein der fernen Seite", hundTail: "Hund: Schwanz", hundBody: "Hund: Körper", hundEar: "Hund: Ohr", hundFront: "Hund: was vor dem Ohr oder Satteltuch liegt", hundLeg1: "Hund: hinteres Bein", hundLeg2: "Hund: vorderes Bein"},
    {mausFarLeg1: "Maus: hinteres Bein der fernen Seite", mausFarLeg2: "Maus: vorderes Bein der fernen Seite", mausTail: "Maus: Schwanz", mausBody: "Maus: Körper", mausEar: "Maus: Ohr", mausFront: "Maus: was vor dem Ohr oder Satteltuch liegt", mausLeg1: "Maus: hinteres Bein", mausLeg2: "Maus: vorderes Bein"},
    {haseFarLeg1: "Hase: hinteres Bein der fernen Seite", haseFarLeg2: "Hase: vorderes Bein der fernen Seite", haseRump: "Hase: Schwänzchen", haseEarBack: "Hase: hinteres Ohr", haseBody: "Hase: Körper", haseEar: "Hase: Ohr", haseFront: "Hase: was vor dem Ohr oder Satteltuch liegt", haseThigh: "Hase: Hinterlauf", haseLeg1: "Hase: Vorderlauf"},
    {katzeFarLeg1: "Katze: hinteres Bein der fernen Seite", katzeFarLeg2: "Katze: vorderes Bein der fernen Seite", katzeTail: "Katze: Schwanz", katzeBody: "Katze: Körper", katzeLeg1: "Katze: hinteres Bein", katzeLeg2: "Katze: vorderes Bein"}
  ]}
};
