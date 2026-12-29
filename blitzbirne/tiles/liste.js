"use strict";
/* ---------- Welche Zelle was ist ----------
   Jedes Blatt ist ein PNG in diesem Ordner mit gleich großen Zellen, in jeder Zelle liegt genau ein Bild. Unten steht eine Zeile je Reihe im Blatt, von links nach rechts.
   Ein Bild ändern: das PNG öffnen, in die Zelle malen, unter demselben Namen speichern, fertig. Größe und Aufteilung des Blatts bleiben gleich, der Hintergrund bleibt durchsichtig,
   und am Rand jeder Zelle bleiben ein paar Pixel frei, damit nichts in die Nachbarzelle ragt. Das Raster beginnt links oben bei 0, ohne Abstand zwischen den Zellen. Der Name vor dem Doppelpunkt ist der Name im Programm, der Text dahinter erklärt nur.
   cell: Breite und Höhe einer Zelle in Pixeln */
const TILES = {
  /* essen.png: 4 × 3 Zellen. Alles Essbare. Es kommt in vielen Minispielen vor. */
  essen: {cell: [320, 320], rows: [
    {apple: "Apfel", banana: "Banane", cheese: "Käse", ice: "Eis"},
    {pizza: "Pizza", donut: "Donut", berry: "Erdbeere", egg: "Spiegelei"},
    {toast: "Toast", cherry: "Kirschen", melon: "Melone", carrot: "Karotte"}
  ]},
  /* dinge.png: 5 × 2 Zellen. Alles, was man nicht essen kann. */
  dinge: {cell: [320, 320], rows: [
    {shoe: "Schuh", brick: "Ziegel", bulb: "Glühbirne", key: "Schlüssel", hammer: "Hammer"},
    {cactus: "Kaktus", duck: "Ente", clock: "Wecker", soap: "Seife", umbrella: "Schirm"}
  ]},
  /* koepfe.png: 6 × 6 Zellen. In jeder Reihe zwei Tiere, jedes in drei Teilen. Das Spiel legt sie aufeinander: Kopf, Augen aus augen.png, dann der geschlossene oder der offene Mund. Deshalb muss jedes Teil an seiner Stelle in der Zelle bleiben. */
  koepfe: {cell: [448, 448], rows: [
    {pigHead: "Schwein: Kopf ohne Gesicht", pigMouth: "Schwein: Mund zu, mit allem, was über den Augen liegt", pigMouthOpen: "Schwein: Mund offen, sonst dasselbe", cowHead: "Kuh: Kopf ohne Gesicht", cowMouth: "Kuh: Mund zu, mit allem, was über den Augen liegt", cowMouthOpen: "Kuh: Mund offen, sonst dasselbe"},
    {catHead: "Katze: Kopf ohne Gesicht", catMouth: "Katze: Mund zu, mit allem, was über den Augen liegt", catMouthOpen: "Katze: Mund offen, sonst dasselbe", dogHead: "Hund: Kopf ohne Gesicht", dogMouth: "Hund: Mund zu, mit allem, was über den Augen liegt", dogMouthOpen: "Hund: Mund offen, sonst dasselbe"},
    {frogHead: "Frosch: Kopf ohne Gesicht", frogMouth: "Frosch: Mund zu, mit allem, was über den Augen liegt", frogMouthOpen: "Frosch: Mund offen, sonst dasselbe", sheepHead: "Schaf: Kopf ohne Gesicht", sheepMouth: "Schaf: Mund zu, mit allem, was über den Augen liegt", sheepMouthOpen: "Schaf: Mund offen, sonst dasselbe"},
    {henHead: "Huhn: Kopf ohne Gesicht", henMouth: "Huhn: Mund zu, mit allem, was über den Augen liegt", henMouthOpen: "Huhn: Mund offen, sonst dasselbe", bearHead: "Bär: Kopf ohne Gesicht", bearMouth: "Bär: Mund zu, mit allem, was über den Augen liegt", bearMouthOpen: "Bär: Mund offen, sonst dasselbe"},
    {foxHead: "Fuchs: Kopf ohne Gesicht", foxMouth: "Fuchs: Mund zu, mit allem, was über den Augen liegt", foxMouthOpen: "Fuchs: Mund offen, sonst dasselbe", mouseHead: "Maus: Kopf ohne Gesicht", mouseMouth: "Maus: Mund zu, mit allem, was über den Augen liegt", mouseMouthOpen: "Maus: Mund offen, sonst dasselbe"},
    {elephantHead: "Elefant: Kopf ohne Gesicht", elephantMouth: "Elefant: Mund zu, mit allem, was über den Augen liegt", elephantMouthOpen: "Elefant: Mund offen, sonst dasselbe", rabbitHead: "Hase: Kopf ohne Gesicht", rabbitMouth: "Hase: Mund zu, mit allem, was über den Augen liegt", rabbitMouthOpen: "Hase: Mund offen, sonst dasselbe"}
  ]},
  /* augen.png: 6 × 6 Zellen. Dieselben Tiere wie in koepfe.png. Jedes Bild ist ein einzelnes Auge genau in der Mitte der Zelle, das Spiel zeigt es links und rechts. Die Pupille bewegt sich. */
  augen: {cell: [128, 128], rows: [
    {pigEye: "Schwein: Auge ohne Pupille", pigPupil: "Schwein: Pupille", pigEyeShut: "Schwein: Auge zu", cowEye: "Kuh: Auge ohne Pupille", cowPupil: "Kuh: Pupille", cowEyeShut: "Kuh: Auge zu"},
    {catEye: "Katze: Auge ohne Pupille", catPupil: "Katze: Pupille", catEyeShut: "Katze: Auge zu", dogEye: "Hund: Auge ohne Pupille", dogPupil: "Hund: Pupille", dogEyeShut: "Hund: Auge zu"},
    {frogEye: "Frosch: Auge ohne Pupille", frogPupil: "Frosch: Pupille", frogEyeShut: "Frosch: Auge zu", sheepEye: "Schaf: Auge ohne Pupille", sheepPupil: "Schaf: Pupille", sheepEyeShut: "Schaf: Auge zu"},
    {henEye: "Huhn: Auge ohne Pupille", henPupil: "Huhn: Pupille", henEyeShut: "Huhn: Auge zu", bearEye: "Bär: Auge ohne Pupille", bearPupil: "Bär: Pupille", bearEyeShut: "Bär: Auge zu"},
    {foxEye: "Fuchs: Auge ohne Pupille", foxPupil: "Fuchs: Pupille", foxEyeShut: "Fuchs: Auge zu", mouseEye: "Maus: Auge ohne Pupille", mousePupil: "Maus: Pupille", mouseEyeShut: "Maus: Auge zu"},
    {elephantEye: "Elefant: Auge ohne Pupille", elephantPupil: "Elefant: Pupille", elephantEyeShut: "Elefant: Auge zu", rabbitEye: "Hase: Auge ohne Pupille", rabbitPupil: "Hase: Pupille", rabbitEyeShut: "Hase: Auge zu"}
  ]},
  /* tiere.png: 4 × 3 Zellen. Ganze Tiere von der Seite, alle schauen nach rechts. Wo „ohne Kopf“ steht, setzt das Spiel den Kopf aus koepfe.png darauf. Beim Beinezählen gilt, was in blitzbirne/bilder.js bei LEGS steht. */
  tiere: {cell: [320, 320], rows: [
    {pigBody: "Schwein ohne Kopf", cowBody: "Kuh ohne Kopf", catBody: "Katze ohne Kopf", dogBody: "Hund ohne Kopf"},
    {elephantBody: "Elefant ohne Kopf", sheepBody: "Schaf ohne Kopf", henBody: "Huhn ohne Kopf", spiderBody: "Spinne"},
    {antBody: "Ameise", snakeBody: "Schlange", fishBody: "Fisch", stoolBody: "Hocker, er zählt beim Beinezählen mit"}
  ]},
  /* figuren.png: 6 × 3 Zellen. Die Spielfiguren ohne Gesicht und Beine, darunter Arme und Gesichter für alle, zuletzt die Blitzbirne. */
  figuren: {cell: [384, 384], rows: [
    {banane: "Banane", tomate: "Tomate", karotte: "Karotte", avocado: "Avocado", aubergine: "Aubergine", ananas: "Ananas"},
    {arms: "beide Arme", faceHappy: "Gesicht: lächelt", faceWow: "Gesicht: jubelt", faceDizzy: "Gesicht: schwindelig"},
    {birne: "Blitzbirne ohne Gesicht", birneHappy: "ihr Gesicht: lächelt", birneWow: "jubelt", birneWink: "zwinkert", birneDizzy: "schwindelig"}
  ]},
  /* bein.png: 1 × 1 Zellen. Ein Bein der Spielfiguren, stark vergrößert. bein-farbe.png hat dieselbe Zelle: Was dort deckend ist, bekommt die Farbe des Spielers, darüber liegt das Bild aus bein.png. */
  bein: {cell: [256, 256], rows: [
    {leg: "Bein mit Schuh"}
  ]},
  /* socken.png: 8 × 6 Zellen. In jeder Reihe eine Farbe. Das Spiel legt Socke, Muster und Bund aufeinander und mischt dabei zwei Farben. */
  socken: {cell: [192, 192], rows: [
    {sock0: "Socke in rosa", bands0: "Streifen", dots0: "Punkte", zigzag0: "Zacken", heart0: "Herz", star0: "Stern", rows0: "Längsstreifen", cuff0: "Bund und Spitze"},
    {sock1: "Socke in blau", bands1: "Streifen", dots1: "Punkte", zigzag1: "Zacken", heart1: "Herz", star1: "Stern", rows1: "Längsstreifen", cuff1: "Bund und Spitze"},
    {sock2: "Socke in gelb", bands2: "Streifen", dots2: "Punkte", zigzag2: "Zacken", heart2: "Herz", star2: "Stern", rows2: "Längsstreifen", cuff2: "Bund und Spitze"},
    {sock3: "Socke in grün", bands3: "Streifen", dots3: "Punkte", zigzag3: "Zacken", heart3: "Herz", star3: "Stern", rows3: "Längsstreifen", cuff3: "Bund und Spitze"},
    {sock4: "Socke in lila", bands4: "Streifen", dots4: "Punkte", zigzag4: "Zacken", heart4: "Herz", star4: "Stern", rows4: "Längsstreifen", cuff4: "Bund und Spitze"},
    {sock5: "Socke in orange", bands5: "Streifen", dots5: "Punkte", zigzag5: "Zacken", heart5: "Herz", star5: "Stern", rows5: "Längsstreifen", cuff5: "Bund und Spitze"}
  ]},
  /* monster.png: 6 × 4 Zellen. Die Monster vom Steckbrief: Körper, Kopfschmuck, Augen und Mund liegen aufeinander. */
  monster: {cell: [256, 256], rows: [
    {monster0: "Körper in Grün", monster1: "Körper in Orange", monster2: "Körper in Violett", monster3: "Körper in Türkis", monster4: "Körper in Rosa", monster5: "Körper in Gelb"},
    {horns: "Hörner", feelers: "Fühler", hat: "Hut", bow: "Schleife"},
    {eyes1: "ein Auge", eyes2: "zwei Augen", eyes3: "drei Augen", eyes4: "vier Augen"},
    {fangs: "Mund mit Reißzähnen", tongue: "herausgestreckte Zunge", grin: "breites Grinsen", tiny: "winziger Mund"}
  ]},
  /* requisiten.png: 8 × 11 Zellen. Was einzelne Minispiele und die Streiche brauchen. */
  requisiten: {cell: [256, 256], rows: [
    {redPaint: "Farbklecks rot", bluePaint: "blau", yellowPaint: "gelb", whitePaint: "weiß", mark0: "Schmetterling: Punkt", mark1: "Schmetterling: Stern", mark2: "Schmetterling: Herz", dial: "Uhr ohne Zeiger"},
    {redBottle: "Flasche rot", blueBottle: "blau", yellowBottle: "gelb", whiteBottle: "weiß", orangeBottle: "orange", greenBottle: "grün", violetBottle: "lila", pinkBottle: "rosa"},
    {skyBottle: "Flasche hellblau", cauldron: "Kessel, den Trank darin malt das Spiel", wizardHat: "Zauberhut", speech: "Sprechblase", coinCopper: "Münze zu 1 und 2", coinSilver: "Münze zu 5", coinGold: "Münze zu 10", priceTag: "Preisschild"},
    {balloon0: "Ballon rosa", balloon1: "Ballon gelb", balloon2: "Ballon grün", balloon3: "Ballon blau", balloon4: "Ballon orange", balloon5: "Ballon lila", caterpillar0: "Raupe: Glied, hell", caterpillar1: "Raupe: Glied, dunkel"},
    {caterpillarHead: "Raupe: Kopf", linePipe: "Rohr gerade", bendPipe: "Rohr mit Bogen", crossPipe: "Rohr mit Abzweig", lineWater: "Wasser im geraden Rohr", bendWater: "Wasser im Bogen", crossWater: "Wasser im Abzweig", tap: "Wasserhahn"},
    {tub: "Wanne", tubRim: "Rand der Wanne, liegt vor der Ente", plug: "Stecker", tv: "Fernseher", radio: "Radio", gnat: "Mücke ohne Flügel", beetle: "Marienkäfer ohne Flügel", bugWings: "Flügel für beide"},
    {splat: "erwischte Mücke", camera: "Kamera", pump: "Luftpumpe ohne Hebel", pumpLever: "Hebel der Luftpumpe", smallCar: "Auto", vanCar: "Lieferwagen", truckCar: "Lastwagen", roadFrog: "Frosch von oben"},
    {busStop: "Haltestelle, das H schreibt das Spiel", duckSleepy: "Ente, die schläft", duckBlue: "Ente mit blauem Schnabel", duckHat: "Hut für die Ente", cup: "Hütchen", note: "Musiknote", plate: "Teller", pancake: "Pfannkuchen"},
    {pattyLayer: "Burger: Fleisch", cheeseLayer: "Käse", saladLayer: "Salat", tomatoLayer: "Tomate", onionLayer: "Zwiebel", eggLayer: "Ei", bunTop: "Brötchen oben", bunBase: "Brötchen unten"},
    {toastSlice: "Toast auf dem Teller", rag: "Lappen", bin: "Mülltonne", gulpOpen: "hungriges Monster, Maul offen", gulpShut: "Maul zu", feather: "Feder", slingshot: "Schleuder", pudding: "Wackelpudding"},
    {loupe: "Schrumpfstrahl", mirror: "Spiegel", soapBubbles: "Seifenblasen"}
  ]},
  /* gross.png: 5 × 4 Zellen. Was im Spiel besonders groß zu sehen ist. */
  gross: {cell: [384, 384], rows: [
    {jelly0: "Kitzelmonster orange, ohne Gesicht", jelly1: "türkis", jelly2: "rosa", jelly3: "lila", butterfly: "Schmetterling ohne Muster"},
    {jellyFace0: "Kitzelmonster: Gesicht 0, noch ernst", jellyFace1: "Gesicht 1", jellyFace2: "Gesicht 2", jellyFace3: "Gesicht 3", jellyFace4: "Gesicht 4"},
    {jellyFace5: "Gesicht 5", jellyFace6: "Gesicht 6, lacht am meisten", bus: "Bus", drape: "eine Hälfte vom Vorhang", cream: "Sahneklecks"},
    {arrowBlue: "blauer Pfeil, das Spiel dreht ihn", arrowPink: "pinker Pfeil", arrowFace: "Gesicht vom blauen Pfeil", arrowDizzy: "Gesicht vom pinken Pfeil", creamCherry: "Kirsche auf der Sahne"}
  ]},
  /* symbole.png: 5 × 2 Zellen. Zeichen der Minispiele, die kein Bild aus einem anderen Blatt zeigen. */
  symbole: {cell: [320, 320], rows: [
    {iconPaint: "Farben", iconTrain: "Raupe", iconWindow: "Fenster", iconDrop: "Tropfen", iconSling: "Schleuder"},
    {iconPuzzle: "Puzzle", iconCards: "Karten", iconBalloon: "Ballon", iconBridge: "Brücke", iconPancakes: "Pfannkuchen"}
  ]}
};
