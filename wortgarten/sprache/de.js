"use strict";
/* TEXTE VON WORTGARTEN, DEUTSCH

   SO ÄNDERST DU EINEN TEXT
   1. Ändere nur, was zwischen "…" oder zwischen `…` steht. Davor steht der Name des Eintrags, der bleibt.
   2. Das Komma am Ende muss bleiben. Für Anführungszeichen im Text nimm „…“, nie "…".
   3. ${…} füllt die App selbst aus, zum Beispiel mit einer Zahl. Verschieben geht, ändern nicht.
   4. <b>…</b> ist fett, \n eine neue Zeile. Andere Angaben in < > bitte stehen lassen.

   paragraph`…` ist ein langer Text. Zeilen darfst du dort umbrechen, wie du willst, angezeigt wird er am Stück.
   many(n, ["Punkt", "Punkte"]) wählt Einzahl oder Mehrzahl: 1 Punkt, 2 Punkte. n ist immer eine Zahl.
   In ru.js stehen dieselben Einträge in derselben Reihenfolge, mit dem deutschen Text daneben.

   Danach die version um eins erhöhen, sonst behalten schon hinzugefügte Apps den alten Text:
   in index.html bei STANDARD und in wortgarten/angaben.js, beide Male dieselbe Zahl.
*/
Object.assign(T, {
  title: "Wortgarten",
  logo: ["WORT", "GARTEN"], // Schriftzug, zwei Zeilen
  sampleWord: "WORT", // Wort im Beispiel

  // Beispielfeld beim ersten Start, 8 Steine je Zeile, ^ * sind Extras
  sample: "SONNEHUTXWALDERKREGENJAPBLUMEDOFTIGERQUIWOLKE^SMÖWEBALLFISCH*GUT",

  /* ---------- Startseite und Anzeigen ---------- */
  alone: "Allein spielen",
  together: "Zusammen spielen",
  togetherNote: "Wettrennen für 2 bis 6 Personen, am besten im selben WLAN.",
  looks: "Darstellung",
  guest: "Spieler",
  youGuest: "Du bist Spieler",
  stalls: "In den Startboxen", // Überschrift über den Mitspielern
  time: "Zeit",
  words: "Wörter",
  fresh: "Neu starten", // Knopf im Menü
  shuffle: "Neu mischen",
  longest: 'Längstes Wort <b id="longest-points"></b>',
  best: 'Meiste Punkte <b id="best-points"></b>',
  lastWords: "Letzte Wörter",
  theme: "Thema",
  stones: "Steine",
  colored: "Farbig",
  white: "Weiß",
  grey: "Grautöne",

  shopUse: "Im Spiel tippst du ein Extra unter dem Feld an und dann den Buchstaben, an dessen Stelle es soll.",

  /* ---------- Mein Garten ---------- */
  myGarden: "Mein Garten",
  nursery: "Gärtnerei",
  nurseryNote: "Bezahlt wird mit deinen Goldmünzen. Gekauftes bleibt dir.",
  shed: "Schuppen",
  putAway: "Wegräumen",
  gardenEmpty: "Noch ist alles frei. Hol dir etwas in der Gärtnerei.",
  gardenHint: "Tippe auf etwas, um es zu versetzen oder wegzuräumen.",
  placeHint: name => `${name}: Tippe auf den Platz, wo es hin soll.`,
  moveHint: name => `${name}: Tippe auf den neuen Platz oder räume es weg.`,
  bedLabel: (n, what) => `Platz ${n}: ${what}`,
  bedFree: "frei",

  guestbook: "Gästebuch",
  wasHere: "War schon zu Besuch",
  neverSeen: "War noch nicht da",
  likes: what => `Kommt gern: ${what}`,
  visitors: {
    frog: "Frosch", duck: "Ente", butterfly: "Schmetterling", bee: "Bienen", bird: "Vogel", squirrel: "Eichhörnchen",
    cat: "Katze", owl: "Eule", hedgehog: "Igel",
  },
  visitorSays: {
    frog: "Quak! Am Wasser sitzt es sich herrlich.",
    duck: "Die Ente dreht eine Runde und nickt zufrieden.",
    butterfly: "Der Schmetterling nascht an deinen Blüten.",
    bee: "Summ, summ! Hier schmeckt es den Bienen.",
    bird: "Der Vogel zwitschert dir ein kleines Lied.",
    squirrel: "Das Eichhörnchen hat hier eine Nuss versteckt.",
    cat: "Die Katze schnurrt und macht es sich gemütlich.",
    owl: "Schuhu! Die Eule mag dein warmes Licht.",
    hedgehog: "Der Igel schnuppert und fühlt sich hier wohl.",
  },

  // Dinge für den eigenen Garten
  decor: {
    flowers: "Blumen",
    bush: "Blütenbusch",
    sunflowers: "Sonnenblumen",
    mushrooms: "Pilze",
    tree: "Baum",
    lantern: "Laterne",
    bench: "Bank",
    hive: "Bienenstock",
    well: "Brunnenhaus",
    pond: "Teich",
    fountain: "Springbrunnen",
    arbour: "Laube",
  },

  /* ---------- Spielregeln ----------
     Kapitel zum Aufklappen, title ist die Überschrift. Vor jedem Satz steht ein Bild, das hängt am Namen des Eintrags.
     n kommt aus den Spielregeln. */
  guide: {
    way: {
      title: "Level",

      drop: paragraph`
        Jedes Wort kostet einen Tropfen.
        Schaffst du alle Aufgaben, bevor die Wolke leer ist, blüht der Garten auf.
      `,

      dew: n => `Ein Buchstabe mit Tau bringt ${n} Tropfen zurück.`,
      free: n => `Wörter ab ${n} Buchstaben sind gratis. Extras zünden kostet auch nichts.`,
      letter: "Fehlt nur noch ein Buchstabe, leuchtet er auf. Ein Wort damit liegt immer bereit.",

      finale: paragraph`
        Zum Schluss zünden alle Extras im Feld.
        Ist das Level geschafft, wird vorher jeder übrige Tropfen zu einem weiteren.
      `,

      hard: "Jedes fünfte Level ist schwer, jedes zehnte sehr schwer.",
    },

    things: { title: "Hindernisse und Helfer" },

    words: {
      title: "Wörter und Punkte",
      odd: "ß", // Buchstabe auf dem Bild vor spell

      pull: paragraph`
        Zieh über benachbarte Buchstaben, auch schräg und um die Ecke.
        Wackelt das Wort, geht es so nicht weiter.
      `,

      spell: "ß legst du als SS. Geläufige Namen zählen auch.",
      value: "Jeder Buchstabe bringt einen Punkt und dazu die Zahl auf seinem Stein.",
      double: n => `Ab ${n} Buchstaben zählt alles doppelt.`,
    },

    gifts: {
      title: "Extras",
      leave: "Lange Wörter lassen ein Extra liegen. Tippe es an, dann zündet es.",
      chain: "Trifft ein Extra ein anderes, zündet das mit. Jedes weitere in der Kette bringt mehr Punkte.",
    },

    free: {
      goal: "Erreiche das Punkteziel mit möglichst wenigen Wörtern. Tropfen gibt es hier nicht.",
      boom: "Ein Extra direkt neben deinem Wort zündet mit, und oft fallen brennende Extras nach.",
    },

    shop: {
      use: paragraph`
        Tippe ein Extra unter dem Feld an und dann den Buchstaben, an dessen Stelle es soll.
        Einen Tropfen kostet das nicht.
      `,

      lens: "Die Lupe zieht das längste Wort für dich. Tippe auf die Kette, dann zählt es.",
    },

    race: {
      start: "Alle spielen mit denselben Buchstaben. Gekaufte Extras gibt es hier nicht.",
      food: (food, n) => `${food} im Wort bringt ${n} Punkte extra.`,
    },
  },

  fromLetters: n => `ab ${n} Buchstaben`, // so lang muss ein Wort für ein Extra sein

  serverNote: paragraph`
    Spielt ihr zusammen, vermittelt der öffentliche Server 0.peerjs.com beim Beitreten.
    Er sieht den Lobby-Code und technische Daten wie die IP-Adresse.
    Finden sich eure Geräte nicht gleich, hilft ein Server von Cloudflare, der nur die IP-Adresse sieht.
    Nur wenn ihr „Über Server verbinden“ einschaltet, läuft das Spiel über Server von HiveMQ oder EMQX.
    Namen, Wörter und Punkte gehen verschlüsselt von Gerät zu Gerät.
  `,

  licenceNote: paragraph`
    Von therealcrysp, github.com/therealcrysp/html-viewer, lizenziert unter Creative Commons Namensnennung - Nicht
    kommerziell - Weitergabe unter gleichen Bedingungen 4.0 International (CC BY-NC-SA 4.0),
    creativecommons.org/licenses/by-nc-sa/4.0/deed.de.
    Ohne Garantie.
    Die Wortliste steht unter GPL-3.0.
  `,

  // Beschreibung der Extras in den Regeln
  gifts: {
    "^": "Trifft die ganze Reihe und Spalte.",
    "*": "Trifft alles ringsum.",
    "!": "Trifft in alle acht Richtungen bis zum Rand.",
    "%": "Liegt da, wo sonst kein Wort steckt. Trifft alles ringsum für halbe Punkte.",
  },

  // Kleines Feld der Vorführung: zwei Wörter mit drei Buchstaben, eins mit vier und 13 Buchstaben zum Auffüllen.
  // Das zweite Wort muss mit dem letzten Buchstaben des ersten beginnen, daran sieht man die Wortkette.
  demoWords: ["TOR", "REH", "ROSE"],
  demoRest: "NUMBIGDKFWAPO",

  // Grundlagen: Name, Beschreibung. Stehen neben der Vorführung vor den ersten drei Leveln
  basics: {
    word: [
      "Wörter ziehen",
      paragraph`
        Ziehe mit dem Finger von Buchstabe zu Buchstabe, auch schräg und um die Ecke.
        Ergibt es ein Wort, verschwindet es, und neue Buchstaben fallen nach.
      `,
    ],

    dew: ["Tau", "Jedes Wort kostet 1 Tropfen. Nutzt du einen Buchstaben mit Tau, bekommst du 3 zurück."],

    gift: [
      "Extras",
      paragraph`
        Lange Wörter lassen ein Extra liegen.
        Tippe es an, dann zündet es: Die Rakete räumt ihre Reihe und ihre Spalte.
      `,
    ],
  },

  // Hindernisse und Besonderes: Name, Beschreibung. Stehen in den Regeln und vor dem Level, in dem sie zum ersten Mal
  // vorkommen
  hurdles: {
    block: [
      "Eis",
      paragraph`
        Ein Wort direkt daneben oder ein Extra nimmt ihm eine Schicht, die Flocke hat drei.
        Eis hält auf, was darüber liegt, darunter wachsen neue Buchstaben.
      `,
    ],

    seed: ["Samen", "Er fällt mit den Buchstaben. Ganz unten blüht er auf."],

    bee: [
      "Biene",
      paragraph`
        Sie sitzt auf einem Buchstaben.
        Baust du ihn in ein Wort ein, sammelt sie Honig und fliegt zum nächsten.
      `,
    ],

    weed: ["Unkraut", "Wörter direkt daneben und Extras jäten es. Triffst du keins, wächst ein neues."],
    dry: ["Trockene Erde", "Liegt unter den Buchstaben. Nutze einen Buchstaben, der darauf liegt: Dann ist sie gegossen."],

    bud: [
      "Knospe",
      paragraph`
        Jedes Wort direkt daneben und jedes Extra öffnet sie ein Stück.
        Blüht sie auf, liegt an ihrer Stelle ein Extra.
      `,
    ],

    frost: [
      "Gefrorener Buchstabe",
      paragraph`
        Er fällt nicht und hält auf, was über ihm liegt.
        Du kannst ihn trotzdem in Wörtern verwenden: Dann taut er auf und bleibt noch einmal liegen.
      `,
    ],

    root: [
      "Wurzel und Ranken",
      paragraph`
        An die Ranken kommst du nicht heran.
        Triff die Wurzeln mit Wörtern direkt daneben oder mit Extras: Sind alle weg, welken die Ranken.
      `,
    ],

    worm: [
      "Raupe",
      paragraph`
        Sie frisst nach jedem Wort den Buchstaben unter sich.
        Ganz unten wird sie zum Schmetterling und lässt dir ein Extra da.
      `,
    ],

    chain: [
      "Wortkette",
      paragraph`
        Jedes Wort beginnt mit dem letzten Buchstaben des vorigen, bei seltenen mit dem davor.
        Welcher dran ist, steht oben.
        Andere Wörter sind erlaubt, zählen aber nicht mit.
      `,
    ],

    gnome: [
      "Frostwichtel",
      paragraph`
        Wörter direkt daneben und Extras treffen ihn, jeder Treffer kostet ihn einen Stern.
        Nach jedem Wort springt er weiter, und wo er saß, friert ein Buchstabe ein.
      `,
    ],

    riddle: ["Rätsel", "Wenige Wörter, und nichts fällt nach. Gieße die ganze trockene Erde."],
  },

  /* ---------- Einstellungen und erster Start ---------- */
  tips: "Hilfe durch hüpfende Wörter",
  blue: "Gültige Wörter beim Ziehen hervorheben",

  // Aussehen der Steine
  styles: {
    normal: "Normal",
    classic: "Klassisch",
    mono: "Monochrom",
  },

  auto: name => `Automatisch (${name})`, // Name der Jahreszeit

  // Jahreszeiten
  seasons: {
    fruehling: "Frühling",
    sommer: "Sommer",
    halloween: "Halloween",
    weihnachten: "Weihnachten",
  },

  askStones: "Welche Steine?",
  askLook: "Wie soll es aussehen?",
  letsGo: "Los geht’s",

  noWords: paragraph`
    Die Wortliste konnte nicht geladen werden.
    Das Spiel braucht einen aktuellen Browser, auf dem iPhone mindestens iOS 16.4.
  `,

  // Figuren und ihr Futter
  pets: {
    pferd: {name: "Pferd", food: "Heu"},
    igel: {name: "Igel", food: "Apfel"},
    hund: {name: "Hund", food: "Knochen"},
    maus: {name: "Maus", food: "Käse"},
    hase: {name: "Hase", food: "Möhre"},
    katze: {name: "Katze", food: "Fisch"},
  },

  petLabel: pet => `${pet.name} mit ${pet.food}`,

  // Besonderer Stein je Jahreszeit
  stars: {
    weihnachten: "Weihnachtskugel",
    halloween: "Kürbis",
    sommer: "Sonne",
    fruehling: "Blume",
  },

  /* ---------- Feld und Aufgaben ---------- */
  fieldLabel: n => `Spielfeld mit ${n} mal ${n} Buchstaben`,
  hint: goal => `${goal ? `Sammle ${T.pts(goal)}. ` : ""}Zieh über benachbarte Buchstaben, auch schräg.`,
  sumLong: word => `${word.length} Buchstaben + ${word.values} Buchstabenwert = ${T.pts(word.total)}`,
  sumHay: (n, food) => ` + ${n} ${food}`, // Futter im Wort

  // Namen der Extras
  names: {
    "%": "Kleine Bombe",
    "*": "Bombe",
    "^": "Rakete",
    "!": "Gewitter",
    "?": "Lupe",
  },

  collect: list => `sammle ${listed(list)}`, // mehrere Buchstaben auf einmal
  then: ". Und: ", // zwischen zwei Aufgaben

  // Aufgaben. goal.need: wie viele, goal.what: welcher Buchstabe oder welche Länge, open: was davon noch fehlt
  goal: {
    score: goal => `hole ${T.pts(goal.need)}`,
    letter: goal => `sammle ${goal.need} × ${goal.what}`,
    block: goal => `knacke ${many(goal.need, ["Eisblock", "Eisblöcke"])} mit Wörtern direkt daneben`,
    weed: () => "jäte alles Unkraut mit Wörtern direkt daneben",
    start: (goal, open) =>
      open.length > 1
        ? `finde Wörter, die mit ${listed(open)} anfangen`
        : `finde ein Wort, das mit ${open[0] || goal.what} anfängt`,
    long: goal => `finde ${many(goal.need, ["Wort", "Wörter"])} ab ${goal.what} Buchstaben`,
    ladder: (goal, open) =>
      `finde ${open.length > 1 ? "je " : ""}ein Wort mit ${listed(open.length ? open : goal.what)} Buchstaben`,
    seed: goal => `bring ${many(goal.need, ["Samen", "Samen"])} ganz nach unten`,
    boom: goal => `zünde ${many(goal.need, ["Extra", "Extras"])}`,

    // Buchstaben für den Namen einer Pflanze sammeln
    name: (goal, open) =>
      open.length === goal.what.length
        ? `sammle die Buchstaben für ${goal.what}`
        : open.length > 3
          ? `sammle die übrigen Buchstaben für ${goal.what}`
          : `sammle noch ${listed(open)} für ${goal.what}`,

    bee: goal => `bau den Buchstaben mit der Biene in ${many(goal.need, ["Wort", "Wörter"])} ein`,
    bud: goal => `lass ${many(goal.need, ["Knospe", "Knospen"])} mit Wörtern direkt daneben aufblühen`,

    // goal.last: Damit muss das nächste Wort beginnen
    chain: goal =>
      goal.last
        ? `setz die Wortkette fort: Das nächste Wort beginnt mit ${goal.last}`
        : `bilde eine Kette aus ${many(goal.need, ["Wort", "Wörtern"])}: Jedes beginnt mit dem letzten Buchstaben des vorigen`,

    dry: goal =>
      goal.need > 1 ? `gieße ${goal.need} trockene Felder mit Wörtern darauf` : "gieße das trockene Feld mit einem Wort darauf",

    frost: goal => `taue ${many(goal.need, ["Buchstaben", "Buchstaben"])} auf, indem du sie in Wörtern verwendest`,
    root: goal => `zerstöre ${many(goal.need, ["Wurzel", "Wurzeln"])} mit Wörtern direkt daneben`,
    gnome: goal => `triff den Frostwichtel noch ${goal.need > 1 ? `${goal.need}‑mal` : "einmal"} mit Wörtern direkt daneben`,
  },

  goalDone: "Geschafft",
  bestLabel: best => `Meiste Punkte: ${best.word}, ${best.points}`,
  newLetters: "Neue Buchstaben für deine Aufgabe",
  noWord: "Hier steckt kein Wort mehr.",

  /* ---------- Shop und Extras ---------- */
  // Beschreibung der Extras im Shop
  goods: {
    "*": "Räumt alle acht Nachbarn ab.",
    "^": "Räumt ihre ganze Reihe und Spalte ab.",
    "!": "Räumt in alle acht Richtungen ab.",
    "?": "Zieht für dich das längste und beste Wort.",
  },

  lensLabel: (name, n) => `${name} benutzen, ${n} übrig`,
  aim: kind => `Tippe auf einen Buchstaben: Dort kommt ${kind === "!" ? "das" : "die"} ${T.names[kind]} hin.`,
  onlyLetter: "Das geht nur auf einem Buchstaben.",
  frozen: "Dieser Buchstabe ist eingefroren.",
  placed: kind => `Zünde ${kind === "!" ? "es" : "sie"} durch Antippen, wann du willst.`,
  noneNow: "Hier steckt gerade kein Wort.",
  lensOnly: points => `Längstes Wort, ${points} Punkte. Tippe die Kette an!`,
  lensBest: (best, longest) => `Bestes Wort: ${best}. Lupe: längstes mit ${longest}`, // Zahlen sind Punkte
  lensLong: (longest, best) => `Längstes Wort: ${longest}. Lupe: bestes mit ${best}`, // Zahlen sind Punkte

  /* ---------- Meldungen beim Spielen ---------- */
  // Lob nach Länge des Worts
  praise: {
    5: "Stark!",
    6: "Super!",
    7: "Blütenpracht!",
    8: "Wahnsinn!",
    9: "Unglaublich!",
    10: "Legendär!",
  },

  link: n => `Kettenreaktion, ${n}. Glied`, // n: Nummer in der Kette
  chain: (n, last) => `${last ? "Zum Schluss" : "Kettenreaktion mit"} ${n} Extras`,
  chainCheer: n => `Kette ×${n}!`,
  spare: n => `${n} Tropfen übrig: Daraus ${n > 1 ? "werden Extras" : "wird ein Extra"}!`,
  lastChance: "Keine Tropfen mehr. Letzte Chance: alle Extras!",
  saved: "Ein Tautropfen! Du bist wieder im Spiel.",
  withGift: name => ` und ${name}`, // Extra, das ein Wort bringt
  noCost: ", kostet nichts", // hinter einem langen Wort
  tooShort: n => `Ein Wort braucht mindestens ${n} Buchstaben`,
  notYet: "ist noch kein ganzes Wort",
  gain: (n, list) => `+${n} ${list.length ? `mit ${list.join(" und ")}` : "Punkte"}`,
  tapGift: name => ` · ${name} antippen!`, // hinter einem neuen Extra
  streak: n => `${n} lange Wörter in Folge`,

  /* ---------- Schlussbilder und Weg ---------- */
  soloNote: "Lass Garten für Garten aufblühen, ohne Zeitdruck.",
  freeDone: (score, words) => `${T.pts(score)} mit ${num(words)} Wörtern.`,
  nowBlooms: garden => `Ein Garten mehr blüht: ${garden}`,
  riddleDone: "Rätsel gelöst!",
  noMore: "Keine Wörter mehr", // es liegen kaum noch Buchstaben im Feld
  noDrops: "Keine Tropfen mehr",
  onceMore: "Noch einmal", // nach einem verlorenen Level
  dropsN: n => `${num(n)} Tropfen`,
  tankNote: (n, free) => `Noch ${num(n)} Tropfen. Jedes Wort kostet einen, ab ${free} Buchstaben ist es gratis.`,
  wordsN: n => many(n, ["Wort", "Wörter"]), // Vorrat in einem Rätsel
  riddle: "Rätsel",
  riddleTask: words => `Gieße mit ${many(words, ["Wort", "Wörtern"])} alle trockenen Felder.`,
  news: "Neu in diesem Garten",
  gotIt: "Los geht’s", // Knopf unter den Neuigkeiten

  // Gärten auf dem Weg
  gardens: {
    pond: "Teichgarten",
    kitchen: "Gemüsegarten",
    rose: "Rosengarten",
    apple: "Apfelgarten",
    cherry: "Kirschgarten",
    fir: "Tannengarten",
    fountain: "Brunnengarten",
    arbour: "Laubengarten",
    palm: "Palmengarten",
    bee: "Bienengarten",
    snow: "Schneegarten",
    pumpkin: "Kürbisgarten",
    sun: "Sonnengarten",
    tulip: "Tulpengarten",
    light: "Lichtergarten",
    scarecrow: "Vogelscheuche",
    swing: "Schaukelgarten",
    basket: "Erntegarten",
    cart: "Obstgarten",
    boat: "Bootsgarten",
    duck: "Ententeich",
    boathouse: "Bootshaus",
    lavender: "Lavendelgarten",
    well: "Wunschbrunnen",
    mill: "Windmühle",
    mushroom: "Pilzgarten",
    stump: "Fuchsbau",
    treehouse: "Baumhaus",
    vine: "Rebengarten",
    barrel: "Weinkeller",
    manor: "Weingut",
    rock: "Steingarten",
    sheep: "Schafweide",
    hut: "Almhütte",
    koi: "Koiteich",
    zen: "Kiesgarten",
    pagoda: "Teehaus",
    beach: "Strandgarten",
    sandcastle: "Sandburg",
    lighthouse: "Leuchtturm",
    topiary: "Formgarten",
    urn: "Vasengarten",
    castle: "Schlösschen",
    fest: "Gartenfest",
  },

  // Gegenden, alle zehn Stufen eine neue
  lands: {
    farm: "Bauerngarten",
    orchard: "Obstwiese",
    lake: "Seeufer",
    lavender: "Lavendelfeld",
    forest: "Waldlichtung",
    vineyard: "Weinberg",
    alps: "Bergwiese",
    japan: "Teegarten",
    coast: "Meeresküste",
    palace: "Schlosspark",
  },

  // Ab der elften Gegend setzt das Spiel die Namen aus zwei Teilen zusammen: "Linden" und "hof" wird "Lindenhof".
  // Erst kommen die Anfänge, dann die Enden. Jeder Anfang muss zu jedem Ende passen.
  landParts: {
    // Bauerngarten
    farm: [
      [
        "Linden", "Mühlen", "Storchen", "Sonnen", "Klee", "Rosen", "Mohn", "Kirsch", "Honig", "Flieder", "Kornblumen",
        "Spatzen", "Gänse", "Kürbis", "Himbeer", "Birken",
      ],
      ["hof", "dorf", "gut", "acker", "winkel"],
    ],

    // Obstwiese
    orchard: [
      [
        "Apfel", "Birnen", "Pflaumen", "Quitten", "Kirsch", "Nuss", "Mandel", "Pfirsich", "Bienen", "Hummel", "Honig",
        "Hasen", "Igel", "Sommer", "Blumen", "Gold",
      ],
      ["hain", "wiese", "tal", "hügel", "anger"],
    ],

    // Seeufer
    lake: [
      [
        "Schilf", "Schwanen", "Enten", "Kranich", "Libellen", "Silber", "Spiegel", "Mond", "Nebel", "Weiden", "Erlen",
        "Perlen", "Frosch", "Biber", "Fischer", "Forellen",
      ],
      ["see", "weiher", "ufer", "steg", "insel"],
    ],

    // Lavendelfeld
    lavender: [
      [
        "Salbei", "Thymian", "Flieder", "Veilchen", "Iris", "Rosmarin", "Oliven", "Zypressen", "Hummel", "Sonnen",
        "Honig", "Malven", "Minz", "Abend", "Samt", "Kamillen",
      ],
      ["feld", "hügel", "tal", "hang", "heide"],
    ],

    // Waldlichtung
    forest: [
      [
        "Eichen", "Tannen", "Kiefern", "Ahorn", "Moos", "Pilz", "Eulen", "Fuchs", "Bären", "Heidelbeer", "Himbeer",
        "Erdbeer", "Nebel", "Elfen", "Zauber", "Hasel",
      ],
      ["wald", "hain", "lichtung", "pfad", "grund"],
    ],

    // Weinberg
    vineyard: [
      [
        "Trauben", "Sonnen", "Mandel", "Feigen", "Oliven", "Rosen", "Gold", "Rubin", "Muskat", "Zypressen", "Falken",
        "Kastanien", "Bernstein", "Herbst", "Abend", "Kupfer",
      ],
      ["hang", "hügel", "tal", "terrasse", "gut"],
    ],

    // Bergwiese
    alps: [
      [
        "Adler", "Falken", "Murmel", "Sternen", "Wolken", "Silber", "Kristall", "Donner", "Wind", "Ziegen", "Glocken",
        "Lärchen", "Schnee", "Morgen", "Sonnen", "Stein",
      ],
      ["alm", "joch", "horn", "tal", "spitze"],
    ],

    // Teegarten
    japan: [
      [
        "Blüten", "Bambus", "Lotos", "Kranich", "Ahorn", "Jade", "Seiden", "Mond", "Nebel", "Karpfen", "Kiefern",
        "Päonien", "Iris", "Laternen", "Perlen", "Morgen",
      ],
      ["tempel", "brücke", "teich", "hain", "tal"],
    ],

    // Meeresküste
    coast: [
      [
        "Möwen", "Muschel", "Bernstein", "Perlen", "Korallen", "Palmen", "Sonnen", "Piraten", "Kapitäns", "Krabben",
        "Sturm", "Kiefern", "Silber", "Türkis", "Anker", "Abend",
      ],
      ["bucht", "strand", "küste", "düne", "insel"],
    ],

    // Schlosspark
    palace: [
      [
        "Rosen", "Marmor", "Löwen", "Orangen", "Königs", "Linden", "Kastanien", "Spiegel", "Gold", "Sternen", "Tulpen",
        "Zitronen", "Pfauen", "Brunnen", "Flieder", "Silber",
      ],
      ["schloss", "park", "allee", "hof", "terrasse"],
    ],
  },

  landDone: land => `${land} in voller Blüte!`,
  landNext: land => `Als Nächstes: ${land}`,
  map: "Weg durch die Gärten",
  book: "Gartenbuch",
  toNow: "Zum aktuellen Garten",
  gardensN: n => word(n, ["Garten blüht", "Gärten blühen"]),
  bloomN: n => many(n, ["Garten blüht", "Gärten blühen"]),
  bloomOf: (n, all) => `${n} von ${all} blühen`,
  fromStage: n => `ab Stufe ${num(n)}`,
  wordsLaid: "Wörter gelegt",
  longestWord: "Längstes Wort",
  yourLongest: "Dein längstes Wort", // steht nach einem Level über den Buchstaben
  newLongest: "Dein bisher längstes Wort!",
  bookNote: "Tippe auf eine Gegend und flieg noch einmal darüber.",
  bookEmpty: "Mit jedem geschafften Level blüht hier ein Garten mehr.",
  beenThere: "Schon erblüht",
  noEnd: "Dahinter warten immer neue Gegenden.",
  freeShort: "Freies Spiel",
  looksShort: "Aussehen",
  building: "Der Garten wird angelegt …",

  resultLine: player =>
    `${many(player.count, ["Wort", "Wörter"])}${player.longest ? `, längstes: ${player.longest.word}` : ""}`,

  /* ---------- Buchstaben: Spielwerte, keine Texte ----------
     Hier nur mit Bedacht ändern, davon hängt die Schwierigkeit ab. */
  letters: {
    // So viele Punkte bringt ein Buchstabe
    values: {
      E: 1, N: 1, S: 1, I: 1, R: 1, T: 1, U: 1, A: 1, D: 1,
      H: 2, G: 2, L: 2, O: 2,
      M: 3, B: 3, W: 3, Z: 3,
      C: 4, F: 4, K: 4, P: 4,
      "Ä": 6, J: 6, "Ü": 6, V: 6,
      "Ö": 8, X: 8,
      Q: 10, Y: 10,
    },

    // So oft fällt ein Buchstabe. Größere Zahl: öfter
    weights: {
      E: 15, N: 9, S: 7, I: 6, R: 6, T: 6, U: 5, A: 6,
      D: 4, H: 4, G: 3, L: 4, O: 3, M: 3, B: 2, W: 1.5,
      Z: 1.5, C: 1.5, F: 2, K: 2, P: 1.6, "Ä": 0.7, J: 0.8, "Ü": 0.7,
      V: 0.9, "Ö": 0.5, X: 0.5, Q: 0.2, Y: 0.5,
    },

    vowels: "AEIOUÄÖÜ", // Vokale
    hard: "JQXYVÄÖÜ", // schwere Buchstaben, sie bleiben nur liegen, wenn ein Wort dazu passt
    rare: "JQXY", // seltene, das Feld legt ihre Wörter öfter an
    rarest: "Q", // der seltenste, noch öfter
    idle: "CIJOQUVXYÄÖÜ", // damit geht eine Wortkette nicht weiter, weil zu wenige Wörter so beginnen
    codes: {"Ä": "{", "Ö": "|", "Ü": "}"}, // Ersatzzeichen für die Sortierung, nicht ändern

    // Aufgabe „sammle Buchstaben“: so viele davon werden ungefähr verlangt
    goals: {
      E: 9, N: 6, S: 5, R: 5, T: 5, A: 5, I: 4, L: 4,
      U: 4, D: 3, H: 3, G: 3, O: 3, M: 3,
    },

    // Aufgabe „Anfangsbuchstaben“: Zu jedem Buchstaben dieser Wörter sucht man ein Wort. Links steht die Länge.
    // Nur Buchstaben, mit denen viele Wörter beginnen, also zum Beispiel kein U, O, I oder C.
    mottos: {
      1: ["S", "B", "E"],
      2: ["AB", "ES", "DA"],
      3: ["SEE", "RAD", "BAD", "TAL", "FEE"],
      4: ["WALD", "BERG", "HASE", "SAND", "GRAS", "FELD", "WELT", "NEST"],
      5: ["REGEN", "STERN", "BLATT", "APFEL", "NEBEL", "FALKE", "KRAKE"],
      6: ["GARTEN", "FALTER", "WETTER", "BEEREN", "TANNEN"],
      7: ["LATERNE", "BADESEE", "HAMSTER"],
      8: ["REGENTAG", "WANDERER", "SANDBANK"],
    },

    // Aufgabe „Pflanzenschild“: Diese Namen setzt man aus gesammelten Buchstaben zusammen, je Gegend die passenden.
    // 3 bis 9 Buchstaben, jede Länge kommt mindestens einmal vor. Nichts mit Ä, Ö, Ü, J, Q, V, X oder Y.
    plants: {
      farm: ["GURKE", "SALAT", "TOMATE", "KAROTTE", "ERDBEERE", "MOHNBLUME", "KORNBLUME"],
      orchard: ["LINDE", "MELONE", "HIMBEERE", "HOLUNDER", "KASTANIE", "RHABARBER"],
      lake: ["IRIS", "MINZE", "BINSE", "SEEROSE"],
      lavender: ["MINZE", "SALBEI", "KAMILLE", "ROSMARIN", "BASILIKUM"],
      forest: ["FARN", "EFEU", "BIRKE", "AHORN", "DISTEL", "HIMBEERE", "GOLDREGEN"],
      vineyard: ["ROSE", "TRAUBE", "WEINREBE"],
      alps: ["KLEE", "ENZIAN", "DISTEL", "ALMROSE", "EDELWEISS"],
      japan: ["TEE", "LOTUS", "AHORN", "BAMBUS", "GINKGO", "MAGNOLIE"],
      coast: ["DISTEL", "SANDDORN", "GOLDREGEN"],
      palace: ["TULPE", "NELKE", "DAHLIE", "ORANGE", "LORBEER", "GERANIE", "NARZISSE", "HORTENSIE", "MARGERITE"],
    },
  },
});
