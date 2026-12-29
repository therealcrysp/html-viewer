"use strict";
/* ---------- Welche Zelle was ist ----------
   Jedes Blatt ist ein PNG in diesem Ordner mit gleich großen Zellen, in jeder Zelle liegt genau ein Bild. Unten steht eine Zeile je Reihe im Blatt, von links nach rechts.
   Ein Bild ändern: das PNG öffnen, in die Zelle malen, unter demselben Namen speichern, fertig. Größe und Aufteilung des Blatts bleiben gleich, der Hintergrund bleibt durchsichtig,
   und am Rand jeder Zelle bleiben ein paar Pixel frei, damit nichts in die Nachbarzelle ragt. Das Raster beginnt links oben bei 0, ohne Abstand zwischen den Zellen. Der Name vor dem Doppelpunkt ist der Name im Programm, der Text dahinter erklärt nur.
   cell: Breite und Höhe einer Zelle in Pixeln */
const TILES = {
  /* koepfe.png: 8 × 3 Zellen. Dinge, die automatischen Kontakte und der Unbekannte. Die Hintergrundfarbe steht nicht im Blatt, sie ist in koepfe.js */
  koepfe: {cell: [256, 256], rows: [
    {toast: "Ding: Toast mit Augen", kaktus: "Ding: Kaktus", ente: "Ding: Ente", donut: "Ding: Donut", klorolle: "Ding: Klorolle", spiegelei: "Ding: Spiegelei", socke: "Ding: Socke", kaese: "Ding: Käse"},
    {gurke: "Ding: Gurke", pilz: "Ding: Pilz", teekanne: "Ding: Teekanne", geist: "Ding: Geist", oma: "Kontakt: Oma", chef: "Kontakt: Chef", kevin: "Kontakt: Kevin", olga: "Kontakt: Olga"},
    {herbert: "Kontakt: Herbert", schmitz: "Kontakt: Schmitz", unbekannt: "Kontakt: Unbekannt", horst: "Kontakt: Horst", fremd: "Unbekannter, solange niemand weiß, von wem eine Nachricht ist"}
  ]},
  /* zeichen.png: 3 × 1 Zellen */
  zeichen: {cell: [160, 160], rows: [
    {pin: "Pin, markiert die beste Nachricht", lachen: "Lachgesicht, zählt die Lacher", krone: "Krone, über dem Admin und dem Sieger"}
  ]},
  /* quatschkopf.png: 3 × 1 Zellen, der Quatschkopf in seinen Stimmungen */
  quatschkopf: {cell: [256, 256], rows: [
    {quatsch: "Quatschkopf, streckt die Zunge heraus", quatschWow: "Quatschkopf, lacht mit offenem Mund", quatschWink: "Quatschkopf, zwinkert"}
  ]}
};
