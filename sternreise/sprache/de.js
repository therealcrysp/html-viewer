"use strict";
/* TEXTE VON STERNREISE, DEUTSCH

   SO ÄNDERST DU EINEN TEXT
   1. Ändere nur, was zwischen "…" oder zwischen `…` steht. Davor steht der Name des Eintrags, der bleibt.
   2. Das Komma am Ende muss bleiben. Für Anführungszeichen im Text nimm „…“, nie "…".
   3. ${…} füllt die App selbst aus, zum Beispiel mit einer Zahl. Verschieben geht, ändern nicht.
   4. <b>…</b> ist fett, \n eine neue Zeile. Andere Angaben in < > bitte stehen lassen.

   paragraph`…` ist ein langer Text. Zeilen darfst du dort umbrechen, wie du willst, angezeigt wird er am Stück.
   many(n, ["Punkt", "Punkte"]) wählt Einzahl oder Mehrzahl: 1 Punkt, 2 Punkte. n ist immer eine Zahl.
   In ru.js stehen dieselben Einträge in derselben Reihenfolge, mit dem deutschen Text daneben.

   Danach die version um eins erhöhen, sonst behalten schon hinzugefügte Apps den alten Text:
   in index.html bei STANDARD und in sternreise/angaben.js, beide Male dieselbe Zahl.
*/
Object.assign(T, {
  title: "Sternreise",
  logo: ["Stern", "Reise"], // Schriftzug, zwei Zeilen

  /* ---------- Startseite und Anzeigen ---------- */
  solo: "Solo",
  race: "Wettrennen",
  raceNote: "Für 2 bis 6 Personen, am besten im selben WLAN.",
  worlds: "Welten",
  worldsSounds: "Welten und Töne",
  fresh: "Neu starten", // Knopf im Menü
  guest: "Mitspieler",
  youGuest: "Du fliegst mit",
  stalls: "Am Start", // Überschrift über den Mitspielern
  timeLeft: "Restzeit",
  movesLabel: "Züge",
  longestRow: "Längste Reihe",
  record: "Rekord",
  bestMove: "Bester Zug",
  chain: "Kette",
  shopUse: "Einsetzen: Tippe das Extra unter dem Feld an und dann den Stein, an dessen Stelle es soll. Das kostet einen Zug.",

  // Welten
  worldNames: {
    galaxie: "Galaxie",
    lagune: "Lagune",
    vulkan: "Vulkan",
    bonbon: "Bonbon",
    mono: "Monochrom",
  },

  // Figuren
  pets: {
    ufo: "Ufo",
    krake: "Krake",
    robo: "Robo",
    shuttle: "Shuttle",
    astro: "Astro",
    wal: "Wal",
  },

  /* ---------- Spielregeln ----------
     Kapitel zum Aufklappen, title ist die Überschrift. Vor jedem Satz steht ein Bild, das hängt am Namen des Eintrags.
     n kommt aus den Spielregeln. */
  guide: {
    way: {
      title: "Level",

      fuel: paragraph`
        Jeder Zug verbraucht 1 Treibstoff.
        Schaffst du alle Aufgaben, bevor der Tank leer ist, geht es weiter zum nächsten Planeten.
      `,

      energy: n => `Räumst du einen Stein mit Energie ab, kommen ${n} Treibstoff dazu.`,
      code: "Farbfolge: Räume Gruppen in der gezeigten Reihenfolge. Andere Farben dazwischen schaden nicht.",

      riddle: paragraph`
        Rätsel: wenige Züge, und nichts fällt nach.
        Sammle den ganzen Sternenstaub ein. Jeder Versuch beginnt mit demselben Feld.
      `,

      finale: paragraph`
        Zum Schluss zünden alle Extras im Feld.
        Ist das Level geschafft, wird vorher jeder übrige Treibstoff zu einem weiteren.
      `,

      hard: "Jedes fünfte Level ist schwer, jedes zehnte sehr schwer. Du erkennst sie an den Ringen um den Planeten.",
    },

    things: { title: "Hindernisse und besondere Steine" },

    stones: {
      title: "Steine und Punkte",
      swap: "Wische über einen Stein oder tippe zwei Nachbarn nacheinander an.",

      match: paragraph`
        Drei gleiche in einer Linie oder vier im Quadrat verschwinden.
        Geht nichts mehr, wird von selbst gemischt.
      `,

      points: "Jeder Stein zählt 1 Punkt. Bei vier auf einmal zählt jeder doppelt, ab fünf dreifach.",
      chain: n => `Passt danach von selbst wieder etwas, zählt es doppelt, dann dreifach, höchstens ${n}-fach.`,
    },

    gifts: {
      title: "Formen und Extras",
      leave: "Jede Form hinterlässt ein eigenes Extra. Tippe es an oder tausche es mit einem Nachbarn, dann zündet es.",
    },

    mixes: {
      title: "Zwei Extras zusammen",
      two: "Tausche zwei Extras miteinander: Zusammen sind sie viel stärker.",
      pulsar: "Der Pulsar macht aus einer ganzen Farbe das andere Extra. Zwei Pulsare räumen alles ab.",
      comet: "Der Komet bringt das andere Extra gleich an zwei Ziele. Zwei Kometen fliegen zu dritt los.",
      rest: "Rakete, Bombe, Laser und Nova treffen gemeinsam einen viel größeren Bereich.",
    },

    free: {
      goal: "Erreiche das Punkteziel mit möglichst wenigen Zügen. Treibstoff brauchst du hier nicht.",
      endless: "Mit „Endlos“ gibt es kein Ziel. Gezählt wird nur bis zur nächsten Münze.",
      boom: "Ein Extra neben einer Explosion zündet manchmal mit, und neue Steine fallen gern in Schwärmen.",
    },

    shop: {
      use: paragraph`
        Tippe ein Extra unter dem Feld an und dann den Stein, an dessen Stelle es soll.
        Das kostet einen Zug.
      `,

      turn: "Die Rakete räumt eine Spalte. Tippst du sie noch einmal an, räumt sie eine Reihe.",
    },

    race: {
      start: "Alle starten mit demselben Feld. Gekaufte Extras gibt es hier nicht.",
      energy: n => `Ein Stein mit Energie bringt ${n} Punkte extra.`,
      help: "Liegen mehrere vor dir, bekommst du je Zug bis zu 5 Punkte Aufholhilfe.",
    },
  },

  serverNote: paragraph`
    Spielt ihr zusammen, vermittelt der öffentliche Server 0.peerjs.com beim Beitreten.
    Er sieht den Lobby-Code und technische Daten wie die IP-Adresse.
    Finden sich eure Geräte nicht gleich, hilft ein Server von Cloudflare, der nur die IP-Adresse sieht.
    Nur wenn ihr „Über Server verbinden“ einschaltet, läuft das Spiel über Server von HiveMQ oder EMQX.
    Namen, Züge und Punkte gehen verschlüsselt von Gerät zu Gerät.
  `,

  licenceNote: paragraph`
    Von therealcrysp, github.com/therealcrysp/html-viewer, lizenziert unter Creative Commons Namensnennung - Nicht
    kommerziell - Weitergabe unter gleichen Bedingungen 4.0 International (CC BY-NC-SA 4.0),
    creativecommons.org/licenses/by-nc-sa/4.0/deed.de.
    Ohne Garantie.
  `,

  // Grundlagen: Name, Beschreibung. Stehen neben der Vorführung vor den ersten drei Leveln
  basics: {
    swap: [
      "Steine tauschen",
      paragraph`
        Wische von einem Stein zu seinem Nachbarn.
        Liegen dann drei gleiche in einer Linie oder vier im Quadrat, verschwinden sie.
      `,
    ],

    energy: ["Energie", "Jeder Zug verbraucht 1 Treibstoff. Räumst du einen Stein mit Energie ab, kommen 3 dazu."],

    gift: [
      "Extras",
      paragraph`
        Vier oder mehr auf einmal lassen ein Extra liegen.
        Tippe es an, dann zündet es: Die Rakete räumt ihre ganze Bahn.
      `,
    ],
  },

  // Hindernisse und besondere Steine: Name, Beschreibung. Stehen in den Regeln und vor dem Level, in dem sie zum ersten
  // Mal vorkommen
  hurdles: {
    block: [
      "Block",
      paragraph`
        Hält fallende Steine auf.
        Jede Gruppe direkt daneben nimmt ihm eine Lage, ein Extra zertrümmert ihn sofort.
      `,
    ],

    slime: [
      "Schleim",
      paragraph`
        Räume direkt daneben etwas ab, und zwar schnell:
        Nach jedem Zug verschluckt jeder Schleim einen weiteren Stein.
      `,
    ],

    pod: ["Kapsel", "Bring sie ganz nach unten: Räume unter ihr ab oder tausche sie."],
    dust: ["Sternenstaub", "Liegt unter den Steinen. Räume genau dort etwas ab, dann ist er eingesammelt."],

    frost: [
      "Eingefrorener Stein",
      paragraph`
        Steckt fest, passt aber zu seiner Farbe.
        Räumst du ihn mit ab, schmilzt das Eis, und der Stein ist wieder frei.
      `,
    ],

    core: [
      "Generator und Kraftfeld",
      paragraph`
        Dem Kraftfeld kann nichts etwas anhaben.
        Schalte alle Generatoren aus, indem du daneben etwas abräumst: Dann bricht es zusammen.
      `,
    ],

    warp: ["Wurmloch", "Was unten hineinfällt, kommt oben am Wurmloch mit derselben Farbe wieder heraus."],
    prism: ["Prisma", "Passt zu jeder Farbe, sogar zu zweien auf einmal."],

    magma: [
      "Magma",
      paragraph`
        Sinkt nach jedem Zug ein Feld tiefer und zerstört, was dort liegt.
        Du kannst es immer zur Seite tauschen und so lenken.
      `,
    ],

    imp: [
      "Frostling",
      paragraph`
        Räume direkt neben ihm, jeder Treffer kostet ihn einen Eiszacken.
        Nach jedem Zug springt er weiter, und wo er saß, friert ein Stein ein.
      `,
    ],

    pull: ["Schwerkraft", "Hier fallen die Steine nicht nach unten. Die Pfeile am Rand zeigen, wohin sie fallen."],
    riddle: ["Rätsel", "Wenige Züge, und nichts fällt nach. Sammle den ganzen Sternenstaub ein."],
  },

  // Formen in den Regeln und was ihr Extra macht
  shapes: {
    "%": ["Quadrat", "räumt seine Nachbarn, fliegt davon und schlägt woanders noch einmal ein."],
    "|": ["Vierer", "räumt eine ganze Reihe oder Spalte, quer zur Linie."],
    "*": ["L", "trifft alles im Umkreis von zwei Steinen."],
    x: ["T", "trifft beide Diagonalen bis zum Rand."],
    "@": ["Fünfer", "räumt die Farbe des Steins, mit dem du ihn tauschst."],
    "$": ["Plus", "trifft in alle acht Richtungen. Auch L und T ab sechs Steinen werden zur Nova."],
  },

  /* ---------- Feld und Aufgaben ---------- */
  tips: "Hilfe durch hüpfende Steine",
  fieldLabel: n => `Spielfeld mit ${n} mal ${n} Steinen`,
  hint: goal =>
    goal ? `Hol ${T.pts(goal)} mit möglichst wenigen Zügen.` : "Tausche zwei Nachbarn, bis drei gleiche in einer Linie liegen.",

  // Namen der Extras
  names: {
    "-": "Rakete",
    "|": "Rakete",
    "*": "Bombe",
    "@": "Pulsar",
    "%": "Komet",
    x: "Laser",
    "$": "Nova",
    "+": "Raketenkreuz",
    "#": "Raketenbombe",
    O: "Riesenbombe",
    X: "Superlaser",
    N: "Supernova",
    "!": "Alles weg",
  },

  // Extras, die man bauen soll
  forms: {
    "%": ["Komet", "Kometen"],
    "-": ["Rakete", "Raketen"],
    "*": ["Bombe", "Bomben"],
    x: ["Laser", "Laser"],
    "@": ["Pulsar", "Pulsare"],
    "$": ["Nova", "Novas"],
  },

  // Steine, die man sammeln soll
  piles: {
    a: "Herzen",
    b: "Rauten",
    c: "Achtecke",
    d: "Sterne",
    e: "Dreiecke",
    f: "Planeten",
    g: "Tropfen",
  },

  // Mehrere Aufgaben als ein Satz, ein Verb gilt für alle Farben hintereinander. goal.need: wie viele, goal.what:
  // welche Steine
  tasks: goals =>
    listed(
      goals.map((goal, i) => {
        const verb = goals[i + 1]?.type === "color" ? "" : " sammeln"; // Bei mehreren Farben hintereinander nur einmal
        const texts = {
          color: () => `${goal.need} ${T.piles[goal.what]}${verb}`,
          score: () => `${T.pts(goal.need)} holen`,
          block: () => `${many(goal.need, ["Block", "Blöcke"])} zertrümmern`,
          code: () => `${many(goal.need, ["Gruppe", "Gruppen"])} in der gezeigten Farbfolge räumen`,
          energy: () => `${goal.need} Energie sammeln`,
          form: () => `${many(goal.need, T.forms[FORM_KIND[goal.what]])} bauen`,
          pod: () => `${many(goal.need, ["Kapsel", "Kapseln"])} nach unten bringen`,
          slime: () => "allen Schleim entfernen",
          dust: () => "allen Sternenstaub einsammeln",
          frost: () => `${many(goal.need, ["Stein", "Steine"])} auftauen`,
          core: () => `${many(goal.need, ["Generator", "Generatoren"])} ausschalten`,
          imp: () => `Frostlinge ${goal.need}-mal treffen`,
        };
        return texts[goal.type]();
      }),
    ),

  fuelN: n => `${num(n)} Treibstoff`,
  tankNote: (n, back) => `Noch ${num(n)} Treibstoff. Jeder Zug kostet 1. Energie bringt ${back} dazu.`,
  goalDone: "Geschafft", // eine einzelne Aufgabe
  moves: n => many(n, ["Zug", "Züge"]),
  riddle: "Rätsel",
  // Schwerkraft eines Levels: nach unten (kein Hinweis), oben, links, rechts
  pulls: ["", "Hier fällt alles nach oben.", "Hier fällt alles nach links.", "Hier fällt alles nach rechts."],

  riddleTask: moves => `Sammle mit ${many(moves, ["Zug", "Zügen"])} den ganzen Sternenstaub ein.`,
  longestLabel: n => (n ? `Längste Reihe: ${n} Steine` : "Längste Reihe: noch keine"),
  noMove: "Kein Zug mehr",
  mixing: "Die Steine werden gemischt",
  onceMore: "Noch einmal", // nach einem verlorenen Level

  /* ---------- Shop und Extras ---------- */
  // Beschreibung der Extras im Shop
  goods: {
    "|": "Räumt eine Spalte, gedreht eine Reihe.",
    "%": "Räumt seine Nachbarn, fliegt los und schlägt noch einmal ein.",
    x: "Trifft beide Diagonalen bis zum Rand.",
    "*": "Trifft alles im Umkreis von zwei Steinen.",
    "$": "Trifft in alle acht Richtungen.",
    "@": "Räumt eine ganze Farbe ab.",
  },

  aim: kind => {
    if (kind === "|") return "Tippe auf einen Stein. Noch ein Tipp auf die Rakete dreht sie.";
    if (kind === "-") return "Tippe auf einen Stein: Dort kommt die Rakete quer hin.";
    const the = /[*$]/.test(kind) ? "die" : "der"; // die Bombe, die Nova, sonst der
    return `Tippe auf einen Stein: Dort kommt ${the} ${T.names[kind]} hin.`;
  },

  onlyStone: "Das geht nur auf einem Spielstein.",
  placed: kind => `Zünde ${/[-|*$]/.test(kind) ? "sie" : "ihn"}, wann du willst: antippen oder tauschen.`,

  /* ---------- Meldungen beim Spielen ---------- */
  praise: ["Super!", "Klasse!", "Wahnsinn!", "Unglaublich!"], // Lob, von gut bis unglaublich
  chainOf: n => `Kette aus ${n}`,
  chainTimes: n => `Kette ×${n}`,
  strongChain: "Starke Kette!",
  allOf: kind => `Lauter ${T.forms[kind][1]}!`,
  cometWith: kind => `Komet mit ${T.names[kind]}`,
  threeComets: "Drei Kometen",
  fuelPlus: n => `+${n} Treibstoff`,
  energy: "Energie!",
  catchUp: n => `+${n} Aufholhilfe`,
  podSaved: "Kapsel gerettet!",
  shieldDown: "Kraftfeld aus!",
  spare: n => `${num(n)} Treibstoff übrig: Daraus ${n > 1 ? "werden Extras" : "wird ein Extra"}!`,
  lastChance: "Treibstoff leer. Letzte Chance: alle Extras!",
  saved: "Nachgetankt, du bist wieder im Spiel.",

  /* ---------- Schlussbilder und Weg ---------- */
  soloNote: "Fliege von Planet zu Planet durchs All.",
  building: "Der Kurs wird berechnet …",

  // Sektoren auf der Sternkarte, alle zehn Stufen ein neuer
  sectors: {
    home: "Sonnensystem",
    belt: "Asteroidengürtel",
    ice: "Eisringe",
    mist: "Nebelmeer",
    comet: "Kometenbahn",
    crystal: "Kristallwolke",
    twin: "Doppelsonne",
    yard: "Raumwerft",
    cradle: "Sternenwiege",
    hole: "Schwarzes Loch",
  },

  // Ab dem elften Sektor setzt das Spiel die Namen aus zwei Teilen zusammen: "Drachen" und "auge" wird "Drachenauge".
  // Hier stehen die Anfänge, darunter die Enden. Jeder Anfang muss zu jedem Ende passen.
  // Zu jedem Anfang gehört eine Farbe, sie stehen in derselben Reihenfolge in sternreise/sektoren.js.
  sectorHeads: [
    "Smaragd", "Saphir", "Rubin", "Bernstein", "Silber", "Kupfer", "Gold", "Azur", "Purpur", "Opal", "Perlen",
    "Polar", "Dämmer", "Schatten", "Geister", "Drachen", "Schwanen", "Adler", "Löwen", "Titan", "Kobalt", "Samt",
    "Nacht", "Funken", "Flammen", "Frost", "Spiral", "Zauber", "Sturm", "Wirbel", "Delfin", "Jade",
  ],

  sectorTails: {
    home: ["system", "kreis", "hafen", "garten", "insel"],
    belt: ["gürtel", "riff", "bogen", "feld", "strom"],
    ice: ["ring", "gletscher", "krone", "tundra", "schleier"],
    mist: ["nebel", "meer", "schleier", "tiefe", "lagune"],
    comet: ["bahn", "schweif", "strom", "straße", "flug"],
    crystal: ["wolke", "grotte", "feld", "garten", "krone"],
    twin: ["sonne", "tanz", "paar", "licht", "schein"],
    yard: ["werft", "hafen", "dock", "station", "schmiede"],
    cradle: ["wiege", "nest", "garten", "quelle", "blüte"],
    hole: ["schlund", "strudel", "tor", "auge", "trichter"],
  },

  // Die zehn Planeten jedes Sektors, der Reihe nach
  planets: {
    home: ["Mond", "Venus", "Mars", "Jupiter", "Saturn", "Titan", "Uranus", "Neptun", "Triton", "Pluto"],
    belt: ["Ceres", "Vesta", "Pallas", "Juno", "Hygiea", "Eunomia", "Psyche", "Iris", "Hebe", "Eros"],
    ice: ["Europa", "Enceladus", "Ganymed", "Kallisto", "Rhea", "Dione", "Tethys", "Mimas", "Iapetus", "Oberon"],
    mist: ["Lyra", "Perseus", "Carina", "Pegasus", "Orion", "Phönix", "Cygnus", "Kassiopeia", "Helix", "Andromeda"],
    comet: ["Halley", "Encke", "Borrelly", "Tempel", "Biela", "Wild", "Tschuri", "Hyakutake", "Neowise", "Hale-Bopp"],
    crystal: ["Quarz", "Opal", "Topas", "Achat", "Jade", "Amethyst", "Beryll", "Rubin", "Saphir", "Diamant"],
    twin: ["Vega", "Castor", "Pollux", "Mizar", "Algol", "Albireo", "Capella", "Spica", "Antares", "Sirius"],
    yard: ["Sputnik", "Wostok", "Gemini", "Apollo", "Sojus", "Voyager", "Galileo", "Cassini", "Rosetta", "Hubble"],
    cradle: ["Maia", "Elektra", "Taygeta", "Merope", "Alkione", "Kelaino", "Asterope", "Atlas", "Plejone", "Aldebaran"],
    hole: ["Styx", "Nyx", "Hydra", "Kerberos", "Charon", "Lethe", "Erebos", "Orkus", "Hades", "Sagittarius"],
  },

  // Die Planeten der weiteren Sektoren heißen nach Anfang und Ende: "Vel" und "ora" wird "Velora"
  planetHeads: [
    "Vel", "Tar", "Om", "Kest", "Zeph", "Il", "Mir", "Ard", "Lor", "Drak", "El", "Fen", "Gal", "Hel", "Ir", "Jor",
    "Cas", "Lun", "Mor", "Nar", "Orv", "Pal", "Quor", "Rhun", "Sol", "Thal", "Ast", "Vor", "Xel", "Zor",
  ],

  planetTails: [
    "ara", "ea", "idon", "ix", "ora", "une", "ios", "anth", "eris", "ula", "ion", "ameda", "yra", "us", "oria",
    "enta", "ados", "ella", "ivar", "aris", "omir", "eon",
  ],

  earth: "Erde",
  sectorDone: sector => `${sector} erkundet!`,
  sectorNext: sector => `Als Nächstes: ${sector}`,
  map: "Sternkarte",
  book: "Logbuch",
  bookNote: "Tippe auf einen Sektor und flieg noch einmal darüber.",
  bookEmpty: "Jeder geschaffte Planet wird hier eingetragen.",
  beenThere: "Schon besucht",
  noEnd: "Dahinter warten immer neue Sektoren.",
  planetsN: n => word(n, ["Planet besucht", "Planeten besucht"]),
  visitedN: n => many(n, ["Planet besucht", "Planeten besucht"]),
  visitedOf: (n, all) => `${n} von ${all} besucht`,
  fromStage: n => `ab Stufe ${num(n)}`,
  stonesN: n => word(n, ["Stein geräumt", "Steine geräumt"]),
  longestChain: "Längste Kette",
  toNow: "Zum aktuellen Planeten",
  freeShort: "Freies Spiel",

  freeDone: (score, moves, old, bought) => {
    const record = old ? ` Neuer Rekord, bisher waren es ${old}!` : "";
    const helped = bought ? " Mit gekauften Extras zählt es nicht als Rekord." : "";
    return `${T.pts(score)} mit ${many(moves, ["Zug", "Zügen"])}.${record}${helped}`;
  },

  logged: name => `Neu im Logbuch: ${name}`, // Planet geschafft
  riddleDone: "Rätsel gelöst!",
  tankEmpty: "Der Tank ist leer",

  // Karte vor einem Level, in dem etwas zum ersten Mal vorkommt
  news: "Neu in diesem Level",

  gotIt: "Los geht’s",

  yourLongest: "Deine längste Reihe", // steht nach einem Level über den Steinen
  resultLine: player => `${T.moves(player.count)}${player.top ? ` · bester +${num(player.top)}` : ""}`, // bester Zug
});
