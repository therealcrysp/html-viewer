"use strict";
/* ---------- Welche Zelle was ist ----------
   Jedes Blatt ist ein PNG in diesem Ordner mit gleich großen Zellen, in jeder Zelle liegt genau ein Bild. Unten steht eine Zeile je Reihe im Blatt, von links nach rechts.
   Ein Bild ändern: das PNG öffnen, in die Zelle malen, unter demselben Namen speichern, fertig. Größe und Aufteilung des Blatts bleiben gleich, der Hintergrund bleibt durchsichtig,
   und am Rand jeder Zelle bleiben ein paar Pixel frei, damit nichts in die Nachbarzelle ragt. Das Raster beginnt links oben bei 0, ohne Abstand zwischen den Zellen. Der Name vor dem Doppelpunkt ist der Name im Programm, der Text dahinter erklärt nur.
   cell: Breite und Höhe einer Zelle in Pixeln */
const TILES = {
  /* steine.png: 7 × 2 Zellen. Die zweite Reihe gilt in der Welt „Monochrom“, dieselben Steine in derselben Reihenfolge */
  steine: {cell: [256, 256], rows: [
    {a: "Herz, rot", b: "Raute, blau", c: "Achteck, grün", d: "Stern, gelb", e: "Dreieck, lila", f: "Planet mit Ring, orange", g: "Tropfen, weiß"},
    {aMono: "Herz, grau", bMono: "Raute, grau", cMono: "Achteck, grau", dMono: "Stern, grau", eMono: "Dreieck, grau", fMono: "Planet mit Ring, grau", gMono: "Tropfen, grau"}
  ]},
  /* extras.png: 7 × 2 Zellen */
  extras: {cell: [256, 256], rows: [
    {rockets: "Rakete als Extra, feuert nach oben und unten", rocket: "einzelne Rakete im Flug, Spitze nach oben", comet: "Komet", laser: "Laser", nova: "Nova", bomb: "Bombe", pulsar: "Pulsar"},
    {energy: "Energie, der Blitz für den Tank", coin: "Münze", score: "Punkte", dust: "Sternenstaub", warp: "Wurmloch", riddle: "Rätsel", rings: "Planet mit Ringen, das Zeichen für schwere Level"}
  ]},
  /* hindernisse.png: 7 × 2 Zellen */
  hindernisse: {cell: [256, 256], rows: [
    {cracked: "Block mit Rissen, eine Lage übrig", rock: "Block, zwei Lagen", plate: "Block mit Platte, drei Lagen", ice: "Eis, liegt über einem Stein", slime: "Schleim", pod: "Kapsel", shield: "Kraftfeld"},
    {coreHurt: "Generator, beschädigt", core: "Generator", prism: "Prisma", magma: "Magma", imp1: "Frostling mit einem Leben", imp2: "Frostling mit zwei Leben", imp3: "Frostling mit drei Leben"}
  ]},
  /* figuren.png: 5 × 6 Zellen, in jeder Reihe eine Figur in ihren Teilen, alle fliegen nach rechts. Das Spiel legt die Teile aufeinander und bewegt sie einzeln, deshalb muss jedes an seiner Stelle in der Zelle bleiben.
     figuren-farbe.png hat dieselben Zellen: Was dort deckend ist, bekommt die Farbe des Spielers, darüber liegt das Bild aus figuren.png. */
  figuren: {cell: [384, 288], rows: [
    {ufo: "Ufo"},
    {krake: "Krake, Körper", krakeArm1: "oberster Arm", krakeArm2: "zweiter Arm", krakeArm3: "dritter Arm", krakeArm4: "unterster Arm"},
    {robo: "Robo, Körper", roboFlame: "Flamme", roboArm: "Arm"},
    {shuttle: "Shuttle", shuttleFlame: "Flamme"},
    {astro: "Astro, Körper", astroFlame: "Flamme", astroArm1: "hinterer Arm", astroArm2: "vorderer Arm"},
    {wal: "Wal, Körper", walTail: "Schwanzflosse", walFin: "Bauchflosse", walSpout: "Fontäne"}
  ]}
};
