"use strict";
/* BAUPLÄNE FÜR DIE LEVEL VON STERNREISE

   Jeder Plan ist ein Bild des Felds, eine Zeile je Reihe. Der Generator sucht sich für jede Stufe einen passenden aus,
   spiegelt ihn, stellt ihn manchmal auf den Kopf und verteilt Farben, Aufgaben und Treibstoff. Daneben erfindet er eigene Formen.

   DIE ZEICHEN
   .  normales Feld                      _  Loch, gehört nicht zum Feld
   #  Block                              o  eingefrorener Stein
   *  Feld mit Sternenstaub              x  Sternenstaub unter einem Block
   G  Generator                          =  Kraftfeld, verschwindet mit dem letzten Generator
   &  Kapsel, muss nach unten            ~  Schleim
   m  Magma, sinkt mit jedem Zug         F  Frostling, muss mehrmals getroffen werden
   1 2 3 4  Eingang eines Wurmlochs      A B C D  sein Ausgang: Was bei 1 hineinfällt, kommt bei A heraus

   EIN NEUER PLAN
   - So viele Zeilen wie Spalten: 7, 8 oder 9. Fehlende Zeilen mit _ füllen.
   - In der obersten Reihe nichts, was fallende Steine aufhält (# x = G ~ o F).
   - Ein Eingang liegt ganz unten in seiner Spalte, ein Ausgang ganz oben. Liegt unter dem Eingang noch etwas, muss es ein Ausgang sein.
   - Was in einem Level nicht gebraucht wird oder erst später vorkommt, wird zu einem normalen Feld.
   Ob ein Plan taugt, prüft: node --test tests/steinrennen.regeln.test.js
*/
const BLUEPRINTS = {
  "Tresor": `
    _ . . . . . . . _
    . . . . . . . . .
    . . . . . . . . .
    . . = = = = = . .
    . G = * * * = G .
    . . = * * * = . .
    . . = = = = = . .
    . . . . . . . . .
    _ . . . . . . . _`,

  "Zwei Schlösser": `
    . . . . . . . .
    . . . . . . . .
    G . . . . . . G
    = = = . . = = =
    * * = . . = * *
    * * = . . = * *
    . . = . . = . .
    . . . . . . . .`,

  "Burg": `
    . . _ . . . _ . .
    . . . . . . . . .
    . . . . . . . . .
    . . . . . . . . .
    # # = = = = = # #
    . . = * * * = . .
    . G = * * * = G .
    . . = * * * = . .
    . . . . . . . . .`,

  "Diamant": `
    _ _ _ . . . _ _ _
    _ _ . . . . . _ _
    _ . . . . . . . _
    . . . = = = . . .
    . G . = * = . G .
    . . . = = = . . .
    _ . . . . . . . _
    _ _ . . . . . _ _
    _ _ _ . . . _ _ _`,

  "Schleuse": `
    . & . . & . . & .
    . . . . . . . . .
    . . . . . . . . .
    . G . . . . . G .
    = = = = = = = = =
    . . . . . . . . .
    . . . . . . . . .
    _ . . . _ . . . _
    _ . . . _ . . . _`,

  "Zwillinge": `
    B . . . _ A . . .
    . . . . _ . . . .
    . . . . _ . . . .
    . # # . _ . # # .
    . * * . _ . * * .
    . * * . _ . * * .
    . . . . _ . . . .
    . . . . _ . . . .
    . . . 1 _ . . . 2`,

  "Kreuzung": `
    . . . . . . . . .
    . . . . . . . . .
    . . o . . . o . .
    1 . . . . . . . 2
    _ _ _ _ _ _ _ _ _
    B . . # # # . . A
    . . . * * * . . .
    . . . * * * . . .
    . . . . . . . . .`,

  "Vier Kammern": `
    . . . . _ . . . .
    . . . . _ . . . .
    . . o . _ . o . .
    . 1 . . _ . . 2 .
    _ _ _ _ _ _ _ _ _
    . B . . _ . . A .
    . . # . _ . # . .
    . . * * _ * * . .
    . . . . _ . . . .`,

  "Fahrstuhl": `
    . . . . _ A . . B
    . . . . _ . . . .
    . # # . _ . . . .
    . . . . _ . o o .
    . . . . _ . o o .
    . . . . _ . . . .
    . * * . _ . * * .
    . * * . _ . * * .
    1 . . 2 _ . . . .`,

  "Rettungsschacht": `
    . & . & _ A . B .
    . . . . _ . . . .
    . . . . _ . . . .
    . . o . _ . . . .
    . o . . _ . # # .
    . . . . _ . . . .
    . . . . _ . # # .
    . . . . _ . . . .
    . 1 . 2 _ . . . .`,

  "Eisring": `
    _ _ . . . . . _ _
    _ . . . . . . . _
    . . . o o o . . .
    . . o _ _ _ o . .
    . . o _ _ _ o . .
    . . o _ _ _ o . .
    . . . o o o . . .
    _ . . . . . . . _
    _ _ . . . . . _ _`,

  "Eisberg": `
    . . . . . . . . .
    . . . . . . . . .
    . . . . . . . . .
    . . . . o . . . .
    . . . o o o . . .
    . . o o x o o . .
    . o o x x x o o .
    . o x x x x x o .
    . . . . . . . . .`,

  "Frosthöhle": `
    . . . . . . . .
    . . . . . . . .
    . . o . . o . .
    . o . F . . o .
    . o . . . . o .
    . . o . . o . .
    . . . . . . . .
    . . . . . . . .`,

  "Zahnrad": `
    . . _ . . . _ . .
    . . . . . . . . .
    _ . . . . . . . _
    . . . # # # . . .
    . . . # F # . . .
    . . . # # # . . .
    _ . . . . . . . _
    . . . . . . . . .
    . . _ . . . _ . .`,

  "Kobolde": `
    . . . _ . . .
    . . . . . . .
    . . . . . . .
    _ F . . . F _
    . . . # . . .
    . . # # # . .
    . . . _ . . .`,

  "Sanduhr": `
    . . m . . . m . .
    . . . . . . . . .
    _ . . . . . . . _
    _ _ . . . . . _ _
    _ _ . # # # . _ _
    _ _ . # # # . _ _
    _ . . x x x . . _
    . . . * * * . . .
    . . . . . . . . .`,

  "Vulkan": `
    _ _ _ . m . _ _ _
    _ _ . . . . . _ _
    _ _ . . . . . _ _
    _ _ . . . . . _ _
    _ . . # # # . . _
    _ . . x x x . . _
    . . # x x x # . .
    . . . . . . . . .
    . . . . . . . . .`,

  "Schmelzofen": `
    . m . . m . . m .
    . . . . . . . . .
    . . . . . . . . .
    . . . . . . . . .
    # # # # # # # # #
    # * * * * * * * #
    _ . . . . . . . _
    _ . . . . . . . _
    _ _ _ _ _ _ _ _ _`,

  "Auge": `
    _ _ _ . . . _ _ _
    _ . . . . . . . _
    . . . . . . . . .
    . . # . . . # . .
    . # * * G * * # .
    . . # . . . # . .
    . . . . . . . . .
    _ . . . . . . . _
    _ _ _ . . . _ _ _`,

  "Schmetterling": `
    . . . _ _ _ . . .
    . . . . _ . . . .
    . * * . . . * * .
    . * * . # . * * .
    _ . . . # . . . _
    . * * . # . * * .
    . * * . . . * * .
    . . . . _ . . . .
    . . . _ _ _ . . .`,

  "Schlange": `
    . . . . . . . . .
    . . * * * * * . .
    . . . . . . . . .
    _ _ _ _ _ _ . . .
    . . . # # # . . .
    . . . # # # . . .
    . . . _ _ _ _ _ _
    . . . . . . . . .
    . . * * * * * . .`,

  "Krone": `
    . _ . _ . _ . _ .
    . . . . . . . . .
    . . . . . . . . .
    . . . . . . . . .
    . o . o . o . o .
    . . * * * * * . .
    . . * * * * * . .
    . . . . . . . . .
    _ _ _ _ _ _ _ _ _`,

  "Rakete": `
    _ _ _ . . . _ _ _
    _ _ . . . . . _ _
    _ _ . . . . . _ _
    _ _ . * * * . _ _
    _ _ . * G * . _ _
    _ . . * * * . . _
    . . . . . . . . .
    . . . . . . . . .
    . . # # _ # # . .`,

  "Herz": `
    _ . . . _ . . . _
    . . . . . . . . .
    . . . . . . . . .
    . . * * . * * . .
    . . * * * * * . .
    _ . . * * * . . _
    _ _ . . * . . _ _
    _ _ _ . . . _ _ _
    _ _ _ _ . _ _ _ _`,

  "Gitter": `
    . . . . . . . .
    . . . . . . . .
    . . _ . . _ . .
    . . # . . # . .
    . . # . . # . .
    . . _ . . _ . .
    . * * * * * * .
    . * * * * * * .`,

  "Trichter": `
    . & . . & . . & .
    . . . . . . . . .
    . . . . . . . . .
    . . . . . . . . .
    # # . . . . . # #
    _ # # . . . # # _
    _ _ . . . . . _ _
    _ _ . . . . . _ _
    _ _ . . . . . _ _`,

  "Pyramide": `
    _ _ _ . . . _ _ _
    _ _ _ . . . _ _ _
    _ _ _ . . . _ _ _
    _ _ . . . . . _ _
    _ _ . . # . . _ _
    _ . . # x # . . _
    _ . # x * x # . _
    . . . . . . . . .
    . . . . . . . . .`,

  "Labor": `
    . . . . . . . .
    . . . . . . . .
    . . . _ _ . . .
    . . . _ _ . . .
    . ~ . . . . ~ .
    . ~ ~ . . ~ ~ .
    . . ~ # # ~ . .
    . . . . . . . .`,

  "Kristall": `
    _ . . . . . _
    . . . . . . .
    . . o . o . .
    . o * * * o .
    . . * G * . .
    . o * * * o .
    . . o . o . .`,

  "Siegel": `
    . . . . . . . . .
    . . . . . . . . .
    . . _ _ . _ _ . .
    . . _ * * * _ . .
    . . . * # * . . .
    . . _ * * * _ . .
    . . _ _ . _ _ . .
    . . . . . . . . .
    . . . . . . . . .`,

  "Drei Türme": `
    _ _ _ . . . _ _ _
    _ _ _ . . . _ _ _
    . . . . . . . . .
    . . . . . . . . .
    . # . . # . . # .
    . . . . . . . . .
    . * . . * . . * .
    . * . . * . . * .
    . . . . . . . . .`
};
