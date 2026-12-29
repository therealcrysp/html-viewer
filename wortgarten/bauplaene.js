"use strict";
/* BAUPLÄNE FÜR DIE LEVEL VON WORTGARTEN

   Jeder Plan ist ein Bild des Beets, eine Zeile je Reihe. Der Generator sucht sich für jede Stufe einen passenden aus,
   spiegelt ihn, stellt ihn manchmal auf den Kopf und verteilt Buchstaben, Aufgaben und Tropfen. Daneben erfindet er eigene Formen.
   Jedes zehnte Level sieht aus wie das Wahrzeichen seiner Gegend, diese Pläne stehen ganz unten in LANDMARKS.

   DIE ZEICHEN
   .  normales Feld                      _  Loch, gehört nicht zum Beet
   #  Eisblock                           o  eingefrorener Buchstabe
   *  trockene Erde                      x  trockene Erde unter einem Eisblock
   W  Wurzel                             =  Ranke, verschwindet mit der letzten Wurzel
   &  Samen, muss nach unten             ~  Unkraut
   r  Raupe, frisst sich nach unten      G  Frostwichtel, muss mehrmals getroffen werden
   k  Knospe, öffnet sich Wort für Wort

   EIN NEUER PLAN
   - So viele Zeilen wie Spalten: 7 oder 8. Fehlende Zeilen mit _ füllen.
   - Jedes Feld gehört zu einer geraden Reihe aus vier Feldern, auch schräg, und alles hängt zusammen. Sonst passt dort kein Wort hin.
   - Neben jeder Wurzel, jedem Eisblock, jedem Wichtel und jeder Knospe liegt mindestens ein normales Feld.
   - Neue Buchstaben fallen nur vom oberen Rand herein, wie Sand auch schräg. Mindestens 24 Felder erreichen sie gleich,
     jedes andere, sobald weggeräumt ist, woran man herankommt.
   - Was in einem Level nicht gebraucht wird oder erst später vorkommt, wird zu einem normalen Feld.
   Ob ein Plan taugt, prüft: node --test tests/wortregen.level.test.js
*/
const BLUEPRINTS = {
  "Rosengarten": `
    . . . . . . . .
    . . . . . . . .
    . . = = = = . .
    W . = * * = . W
    . . = * * = . .
    . . = = = = . .
    . . . . . . . .
    . . . . . . . .`,

  "Laube": `
    _ _ . . . . _ _
    _ . . . . . . _
    . . . . . . . .
    . . . . . . . .
    . # # . . # # .
    . * * . . * * .
    . * * . . * * .
    . * * . . * * .`,

  "Teich": `
    . . . . . . . .
    . . * * * * . .
    . * _ _ _ _ * .
    . * _ _ _ _ * .
    . * _ _ _ _ * .
    . . * * * * . .
    . . . . . . . .
    . . . . . . . .`,

  "Gewächshaus": `
    _ _ _ . . _ _ _
    _ _ . . . . _ _
    _ . . . . . . _
    . . . . . . . .
    . o . o o . o .
    . o . o o . o .
    . . . . . . . .
    . ~ ~ . . ~ ~ .`,

  "Heckentor": `
    . . . . . . . .
    . . . . . . . .
    . . . . . . . .
    W = = = = = = W
    . . . _ _ . . .
    . * . _ _ . * .
    . * . _ _ . * .
    . * . _ _ . * .`,

  "Zwei Beete": `
    . . . _ _ . . .
    . . . _ _ . . .
    . . . . . . . .
    . * * . . * * .
    . * * . . * * .
    . . . . . . . .
    # # # _ _ # # #
    . . . _ _ . . .`,

  "Kräuterspirale": `
    . . . . . . . .
    . . . . . . . .
    . . # # # # # #
    . . # . . . . .
    . . # . . . . .
    . . # # # # . .
    . . . . . . . .
    . . . . . . . .`,

  "Schmetterlingswiese": `
    . . . _ _ . . .
    . . . . . . . .
    . * * . . * * .
    . * * o o * * .
    _ . . o o . . _
    . * * o o * * .
    . . . . . . . .
    . . . _ _ . . .`,

  "Winterteich": `
    _ . . . . . . _
    . . . . . . . .
    . . o o o o . .
    . o o # # o o .
    . o o # # o o .
    . . o o o o . .
    . . . . . . . .
    _ . . . . . . _`,

  "Schneckenbeet": `
    . r . . . . r .
    . . . . . . . .
    . . . . . . . .
    _ . . . . . . _
    _ . ~ . . ~ . _
    . . ~ ~ ~ ~ . .
    . . . . . . . .
    . . . . . . . .`,

  "Wichtelhöhle": `
    . . . . . . . .
    . . . . . . . .
    . . # # # # . .
    . . . G . . . .
    . . . . . . . .
    . . # # # # . .
    . . . . . . . .
    . . . . . . . .`,

  "Zwergenhaus": `
    _ _ _ . _ _ _
    _ _ . . . _ _
    _ . . . . . _
    . . . . . . .
    . G . . . G .
    . . . # . . .
    . . . # . . .`,

  "Wichtelwald": `
    . . . . . . . .
    . . . . . . . .
    . ~ . . . . ~ .
    . . . G G . . .
    . . . . . . . .
    . o . . . . o .
    . o o . . o o .
    . . . . . . . .`,

  "Schneekugel": `
    _ _ . . . . _ _
    _ . . . . . . _
    . . . . . . . .
    . . o . . o . .
    . . o G . o . .
    . . . . . . . .
    _ # # # # # # _
    . . . . . . . .`,

  "Alte Eiche": `
    _ . . . . . . _
    . . . . . . . .
    . . = = = = . .
    . . = * * = . .
    _ . = * * = . _
    _ . . W W . . _
    . . . . . . . .
    . . . . . . . .`,

  "Weinberg": `
    . . . . . . . .
    . . . . . . . .
    = = = . . = = =
    * * = . . = * *
    * * = . . = * *
    . . . W W . . .
    . . . . . . . .
    . . . . . . . .`,

  "Brunnen": `
    . . . . . . .
    . . . . . . .
    . . * * * . .
    . . * W * . .
    . . * * * . .
    . . . . . . .
    . . . . . . .`,

  "Kiesweg": `
    . . . . . . . .
    . . . . . . . .
    . . . . . . . .
    * * * * * * * *
    # # # # # # # #
    * * * * * * * *
    . . . . . . . .
    . . . . . . . .`,

  "Hochbeet": `
    . & . . . . & .
    . . . . . . . .
    . . . . . . . .
    . . # . . # . .
    . . # . . # . .
    . . . . . . . .
    . . . . . . . .
    _ _ . . . . _ _`,

  "Terrassen": `
    . . . . _ _ _ _
    . . . . . . _ _
    . . . . . . . .
    # # . . . . . .
    . . # # . . . .
    . . . . # # . .
    * * * . . . # #
    * * * * * . . .`,

  "Kleeblatt": `
    . . . _ . . .
    . * . . . * .
    . . . . . . .
    _ . . # . . _
    . . . . . . .
    . * . . . * .
    . . . _ . . .`,

  "Froschteich": `
    . & . . . . & .
    . . . . . . . .
    . . . . . . . .
    . . . _ _ . . .
    . . . _ _ . . .
    . o o . . o o .
    . o o . . o o .
    . . . . . . . .`,

  "Irrgarten": `
    . . . . . . . .
    . . . . . . . .
    . . . . . . . .
    . = = . . = = .
    . = x x x x = .
    . = x W W x = .
    . . . . . . . .
    . . . . . . . .`,

  "Raupenbaum": `
    _ . r . . r . _
    . . . . . . . .
    . . . . . . . .
    . . . . . . . .
    _ _ . . . . _ _
    _ _ . * * . _ _
    . . * * * * . .
    . . * * * * . .`,

  "Rauhreif": `
    . . . . . . .
    . . . . . . .
    o . o . o . o
    . o . o . o .
    o . o . o . o
    . . . . . . .
    . . . . . . .`,

  "Verwilderter Garten": `
    . . . . . . . .
    . . . . . . . .
    . . . . . . . .
    . . . _ _ . . .
    ~ . . _ _ . . ~
    . ~ . . . . ~ .
    . . ~ . . ~ . .
    . . . . . . . .`,

  "Gartenzaun": `
    . . . . . . . .
    . . . . . . . .
    . . . . . . . .
    # . # # . # # .
    # . # # . # # .
    . . . . . . . .
    * * * * * * * *
    . . . . . . . .`,

  "Eispalast": `
    . . _ . . _ . .
    . . . . . . . .
    . . . . . . . .
    . # # # # # # .
    . # x G . x # .
    . # x x x x # .
    . . . . . . . .
    . . . . . . . .`,

  "Sonnenuhr": `
    _ . . . . . . _
    . . . * * . . .
    . . . * * . . .
    . * * W W * * .
    . * * W W * * .
    . . . * * . . .
    . . . * * . . .
    _ . . . . . . _`,

  "Vogelhaus": `
    _ _ . . . . _ _
    _ . . . . . . _
    . . . . . . . .
    . = = = = = = .
    . = * _ _ * = .
    . W * _ _ * W .
    . . . . . . . .
    . . . . . . . .`,

  "Kürbisfeld": `
    . . . . . . . .
    . r . . . . r .
    . . . . . . . .
    . # # . . # # .
    . # # . . # # .
    . . . . . . . .
    . * * . . * * .
    . * * . . * * .`,

  "Blumentreppe": `
    & . . . _ _ _ _
    . . . . . . _ _
    . . & . . . . .
    . . . . . . . .
    . o . . . . . .
    . o o . . . . .
    . o o o . . . .
    . . . . . . . .`,

  "Knospenkranz": `
    . . . . . . . .
    . . . k k . . .
    . . . . . . . .
    . k . . . . k .
    . k . . . . k .
    . . . . . . . .
    . . . k k . . .
    . . . . . . . .`,

  "Tulpenreihe": `
    . . . . . . . .
    . . . . . . . .
    . k . k k . k .
    . . . . . . . .
    . . . . . . . .
    . # . # # . # .
    . . . . . . . .
    . . . . . . . .`,

  "Rosenbogen": `
    _ . . . . . . _
    . . k . . k . .
    . k . . . . k .
    . . . _ _ . . .
    . . . _ _ . . .
    . . . . . . . .
    . * . . . . * .
    . * . . . . * .`,

  "Zwiebelbeet": `
    . . . . . . . .
    . . . . . . . .
    . k . . . . k .
    . . . k k . . .
    . . . . . . . .
    * * * * * * * *
    . . k . . k . .
    * * * * * * * *`,

  "Seerosenteich": `
    . . . . . . . .
    . k . . . . k .
    . . . _ _ . . .
    . . _ _ _ _ . .
    . . _ _ _ _ . .
    . . . _ _ . . .
    . k . o o . k .
    . . . . . . . .`,

  "Wildblumen": `
    . . . . . . .
    . . k . k . .
    . . . . . . .
    . k . . . k .
    . . . . . . .
    . ~ . k . ~ .
    . ~ . . . ~ .`
};

/* Die Wahrzeichen der Gegenden, in derselben Reihenfolge wie LANDS in gaerten.js. Sie stehen nie auf dem Kopf. */
const LANDMARKS = {
  "Gartenfest": `
    _ _ _ . . _ _ _
    _ _ . . . . _ _
    _ . . k k . . _
    . . . . . . . .
    . . . . . . . .
    . # . . . . # .
    . ~ ~ . . ~ ~ .
    . . . _ _ . . .`,

  "Obstkarren": `
    . _ _ _ _ _ _ .
    . r . . . . r .
    . . . . . . . .
    . . . . . . . .
    . # . # # . # .
    . . . . . . . .
    . . . _ _ . . .
    . . . _ _ . . .`,

  "Bootshaus": `
    _ _ _ . . _ _ _
    _ _ . . . . _ _
    _ . . . . . . _
    . . . k k . . .
    . . . . . . . .
    * . _ _ _ _ . *
    * . _ _ _ _ . *
    * * * * * * * *`,

  "Windmühle": `
    * _ _ . . _ _ *
    . * _ . . _ * .
    _ . * . . * . _
    _ _ . . . . _ _
    _ _ . . . . _ _
    _ . * . . * . _
    . * _ . . _ * .
    * _ _ . . _ _ *`,

  "Baumhaus": `
    _ . . . . . . _
    . k . . . . k .
    . . . . . . . .
    . = = . . = = .
    _ . . . . . . _
    _ _ _ . . _ _ _
    _ _ . W W . _ _
    . . . . . . . .`,

  "Weingut": `
    _ _ _ . . _ _ _
    . . _ . . _ . .
    . . . . . . . .
    . = = . . = = .
    . = = . . = = .
    . W . . . . W .
    . . . _ _ . . .
    . . . _ _ . . .`,

  "Almhütte": `
    _ _ . . . . _ _
    _ . . . . . . _
    . o . . . . o .
    . . . G G . . .
    _ . o . . o . _
    _ . # . . # . _
    _ . # . . # . _
    _ . . . . . . _`,

  "Teehaus": `
    _ _ _ . . _ _ _
    _ . . . . . . _
    _ _ . k k . _ _
    . . . . . . . .
    _ _ . . . . _ _
    _ _ * k k * _ _
    * * . . . . * *
    _ * * . . * * _`,

  "Leuchtturm": `
    _ _ . . . . _ _
    _ _ . . . . _ _
    _ _ _ . . _ _ _
    _ _ . . . . _ _
    _ _ . # # . _ _
    _ . . . . . . _
    _ * . # # . * _
    * * * . . * * *`,

  "Schlösschen": `
    . _ . _ _ . _ .
    . . . _ _ . . .
    . k . . . . k .
    . . . . . . . .
    . . . G G . . .
    . k . . . . k .
    . . . _ _ . . .
    . . . _ _ . . .`
};
