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
  togetherNote: "Wettrennen für 2 bis 6 Personen im selben WLAN.",
  looks: "Darstellung",
  guest: "Spieler",
  youGuest: "Du bist Spieler",
  stalls: "In den Startboxen", // Überschrift über den Mitspielern
  time: "Zeit",
  drops: "Tropfen",
  words: "Wörter",
  fresh: "Neu starten", // Knopf im Menü
  shuffle: "Neu mischen",
  longest: 'Längstes Wort <b id="longest-points"></b>',
  best: 'Meiste Punkte <b id="best-points"></b>',
  lastWords: "Letzte Wörter",
  game: "Spiel",
  theme: "Thema",
  stones: "Steine",
  colored: "Farbig",
  white: "Weiß",
  grey: "Grautöne",

  shopUse: paragraph`
    Einsetzen: Tippe das Extra unter dem Feld an und dann den Buchstaben, an dessen Stelle es soll.
    Die Lupe zieht sofort das längste Wort.
    Tippe dann nur noch auf die Kette.
    Bringt ein anderes Wort mehr Punkte, wechselst du mit der Lupe dorthin.
  `,

  /* ---------- Spielregeln ---------- */
  ruleWay: "Der Weg",

  ruleWayText: paragraph`
    Deine Wolke zieht von Garten zu Garten.
    Schaffst du die Aufgaben, blüht der Garten auf und du steigst eine Stufe höher.
    Jedes fünfte Level ist schwer, jedes zehnte sehr schwer.
    Danach wird es erst einmal wieder leichter, aber jede Welle liegt höher als die vorige.
  `,

  ruleDrops: paragraph`
    <b>Tropfen:</b> Jedes Wort kostet einen.
    Steht ein Tautropfen auf einem Buchstaben, bekommst du für ihn <b data-rule="DEW"></b> Tropfen zurück.
    Wörter ab <b data-rule="RAINBOW_AT"></b> Buchstaben sind gratis, und rund ums Feld ranken Blüten.
    Extras zünden kostet auch nichts.
    Tippst du eine Aufgabe an, steht darunter, was zu tun ist.
  `,

  ruleStart: paragraph`
    <b>Gesuchte Buchstaben:</b> Zu mindestens einem davon liegt immer ein Wort im Feld.
    Suchst du nur noch einen, leuchtet er auf.
  `,

  ruleRiddle: paragraph`
    <b>Rätsel:</b> Alle Buchstaben liegen schon da, und keiner fällt nach.
    Gieße mit wenigen Wörtern die ganze trockene Erde.
    Oft geht das nur, wenn ein langes Wort ein Extra bringt und du es an der richtigen Stelle zündest.
  `,

  obstacles: "Hindernisse und Besonderes",

  ruleFree: paragraph`
    Erreiche das Punkteziel mit möglichst wenigen Wörtern.
    Hier liegen öfter lange Wörter bereit, und es kracht ständig: Liegt ein Extra direkt neben deinem Wort, zündet
    es mit.
    Oft fallen brennende Extras nach, zünden beim Landen und bringen wieder neue.
    Dein Spielstand bleibt gespeichert.
  `,

  ruleShop: paragraph`
    Tippe ein Extra unter dem Feld an und dann einen Buchstaben: Dort kommt es hin.
    Der Buchstabe verschwindet ohne Punkte, einen Tropfen kostet das nicht.
    Nur die Lupe wirkt sofort: Sie zieht für dich das längste Wort, und du tippst nur noch auf die Kette.
    Bringt ein anderes Wort mehr Punkte, wechselst du mit der Lupe dorthin.
    Im Wettrennen gibt es keine gekauften Extras.
  `,

  ruleRace: paragraph`
    Alle starten mit denselben Buchstaben.
    <span data-room="yes">Wer zuerst <b id="rule-goal"></b> hat, gewinnt.
    Schluss ist, wenn drei im Ziel sind, spätestens nach <b id="rule-minutes"></b>.</span>
    <span data-room="no">Wer zuerst im Ziel ist, gewinnt.
    Schluss ist, wenn drei im Ziel sind oder die Zeit um ist.</span>
  `,

  ruleHay: '<span data-pet-text="food"></span> im Wort bringt <b data-rule="HAY"></b> Punkte extra.',

  ruleWords: paragraph`
    Zieh auch schräg und um die Ecke. ß legst du als SS.
    Geläufige Namen zählen auch.
    Wackelt das Wort, geht es mit diesem Buchstaben nicht weiter.
  `,

  rulePoints: paragraph`
    1 Punkt je Buchstabe plus die Zahl auf dem Stein.
    Ab <b data-rule="DOUBLE_AT"></b> Buchstaben zählt alles doppelt.
  `,

  ruleExtras: "Lange Wörter hinterlassen ein Extra. Je länger, desto stärker.",

  ruleChain: paragraph`
    <b>Kettenreaktion:</b> Trifft ein Extra ein anderes, zündet das mit.
    Das erste bringt den halben Wert der getroffenen Buchstaben, das zweite den ganzen, das dritte das
    Anderthalbfache und so weiter.
    Sammeln lohnt sich also.
  `,

  ruleFinale: paragraph`
    <b>Finale:</b> Ist ein Level geschafft, wird jeder übrige Tropfen zu einem zufälligen Extra irgendwo im Feld.
    Starke sind selten.
    Dann zünden alle.
    Auch sonst zünden am Schluss alle Extras, die noch liegen.
    Das zählt mit und kann ein Level retten.
  `,

  serverNote: paragraph`
    Der öffentliche Server 0.peerjs.com vermittelt beim Beitreten.
    Er sieht den Lobby-Code und technische Daten wie die IP-Adresse.
    Namen, Wörter und Punkte gehen direkt von Gerät zu Gerät.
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
    "%": "Trifft alles ringsum, bringt aber nur halb so viel.",
  },

  // Kleines Feld der Vorführung: zwei Wörter mit drei Buchstaben, eins mit vier und 13 Buchstaben zum Auffüllen
  demoWords: ["REH", "TAL", "ROSE"],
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
    weed: ["Unkraut", "Wörter direkt daneben und Extras jäten es. Triffst du keins, wächst ein neues."],
    dry: ["Trockene Erde", "Liegt unter den Buchstaben. Nutze einen Buchstaben, der darauf liegt: Dann ist sie gegossen."],

    frost: [
      "Eingefrorener Buchstabe",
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

    gnome: [
      "Frostwichtel",
      paragraph`
        Wörter direkt daneben und Extras treffen ihn, jeder Treffer kostet ihn einen Stern.
        Er springt gern davon, und wo er saß, friert ein Buchstabe ein.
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
    "!": "Räumt in alle acht Richtungen bis zum Rand ab.",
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
    scarecrow: "Vogelscheuchengarten",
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
  newLongest: "Dein bisher längstes Wort!",
  bookNote: "Tippe auf eine Gegend und flieg noch einmal darüber.",
  bookEmpty: "Mit jedem geschafften Level blüht hier ein Garten mehr.",
  freeShort: "Freies Spiel",
  looksShort: "Aussehen",
  sowing: "Der Garten wird angelegt …",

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
  },
});
