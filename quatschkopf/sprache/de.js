"use strict";
/* TEXTE VON QUATSCHKOPF, DEUTSCH

   SO ÄNDERST DU EINEN TEXT
   1. Ändere nur, was zwischen "…" oder zwischen `…` steht. Davor steht der Name des Eintrags, der bleibt.
   2. Das Komma am Ende muss bleiben. Für Anführungszeichen im Text nimm „…“, nie "…".
   3. ${…} füllt die App selbst aus, zum Beispiel mit einer Zahl. Verschieben geht, ändern nicht.
   4. <b>…</b> ist fett, \n eine neue Zeile. Andere Angaben in < > bitte stehen lassen.

   paragraph`…` ist ein langer Text. Zeilen darfst du dort umbrechen, wie du willst, angezeigt wird er am Stück.
   many(n, ["Pin", "Pins"]) wählt Einzahl oder Mehrzahl: 1 Pin, 2 Pins. n ist immer eine Zahl.
   Die Fragen und Antworten stehen in karten/de.js. Dieses Spiel gibt es nur auf Deutsch.

   Danach die version um eins erhöhen, sonst behalten schon hinzugefügte Apps den alten Text:
   in index.html bei STANDARD und in quatschkopf/angaben.js, beide Male dieselbe Zahl.
*/
Object.assign(T, {
  title: "Quatschkopf",
  logo: ["Quatsch", "kopf"], // Schriftzug, zwei Zeilen

  /* ---------- Startseite ---------- */
  race: "Zusammen",
  raceNote: "Für 2 bis 8 Personen, alle am eigenen Handy.",
  solo: "Allein",
  soloNote: "Im Gruppenchat mit Oma Erna, Kevin und dem Chef.",
  soloOpen: name => `Weiter in „${name}“`, // wenn noch ein Chat offen ist
  guest: "Mitspieler",
  youGuest: "Du spielst mit",
  moreNonsense: "Noch mehr Quatsch", // Knopf unter der Beispielnachricht
  wall: "Pinnwand",
  stalls: "In der Gruppe", // Überschrift über den Mitspielern

  // Diese Texte stehen auch in den anderen Spielen. Hier geht es um eine Gruppe statt um ein Rennen.
  running: "Dein Chat läuft noch",
  dropRace: "Chat verwerfen",
  yourPet: "Dein Profilbild",
  hostNote: "Du eröffnest die Gruppe und spielst mit.",
  openRace: "Gruppe eröffnen",
  dropHost: "Chat verwerfen? Du bist der Spielleiter, ohne dich geht es für die anderen nicht weiter.",
  dropGuest: "Chat verwerfen? Mit dem Code kommst du später wieder hinein.",
  yourRace: "Deine Gruppe",
  opening: "Gruppe wird eröffnet …",
  hostWillStart: "Der Spielleiter startet den Chat.",
  theRace: "So spielt ihr",
  startRace: "Chat starten",
  leaveRace: "Chat verlassen",
  endRace: "Chat für alle beenden?",
  quitRace: "Chat verlassen? Mit dem Code kommst du später wieder hinein.",
  netLost: "Verbindung unterbrochen, sie kommt von selbst zurück.",
  kickAsk: name => `${name} aus der Gruppe entfernen?`,
  kickIt: "Entfernen",
  hostStarts: "Der Spielleiter macht den nächsten Chat auf.",
  nextRace: "Noch ein Chat",

  // Profilbilder
  pets: {
    toast: "Toast",
    kaktus: "Kaktus",
    ente: "Ente",
    donut: "Donut",
    klorolle: "Klorolle",
    spiegelei: "Spiegelei",
    socke: "Socke",
    kaese: "Käse",
    gurke: "Gurke",
    pilz: "Pilz",
    teekanne: "Teekanne",
    geist: "Geist",
  },

  /* ---------- Einstellungen ---------- */
  goalLabel: "Pins bis zum Sieg",
  limitLabel: "Zeit zum Schreiben",
  noLimit: "Ohne",
  wildLabel: "Freche Karten",
  botsLabel: "Automatische Kontakte",

  // Kurzfassung in der Lobby
  summary: game => paragraph`
    Wer zuerst ${T.pins(game.goal)} hat, gewinnt.
    ${game.limit ? `${game.limit} Sekunden zum Schreiben` : "Ohne Zeitdruck"},
    ${game.wild ? "mit frechen Karten" : "ohne freche Karten"}${game.bots ? `, dazu ${T.contacts(game.bots)}` : ""}.
  `,

  pins: n => many(n, ["Pin", "Pins"]),
  laughs: n => many(n, ["Lacher", "Lacher"]),
  contacts: n => many(n, ["automatischer Kontakt", "automatische Kontakte"]),

  /* ---------- Allein ---------- */
  goOn: "Weiterspielen",
  standing: (mine, best, goal) => `Du hast ${mine} von ${goal} Pins, vorne liegt jemand mit ${best}.`,
  leading: (mine, goal) => `Du liegst vorne, mit ${mine} von ${goal} Pins.`,
  whoIsIn: "Wen lädst du ein?",
  whoNote: "Zwei bis sieben Kontakte. Sie spielen automatisch, und jeder lacht über etwas anderes.",
  newChat: "Chat starten",
  dropOld: "Neuen Chat starten? Der offene Chat ist dann weg.",

  /* ---------- Im Chat ---------- */
  chat: "Chat",
  members: "Mitglieder der Gruppe",
  roundN: n => `Runde ${n}`,
  isAdmin: name => `${name} ist Admin`,
  youAdmin: "Du bist Admin",
  asksNow: name => `${name} sucht eine Frage aus …`,
  askNow: "Welche Frage stellst du der Gruppe?",
  tapCard: "Tippe auf eine Antwort …",
  tapTwo: "Tippe auf zwei Antworten, der Reihe nach …",
  tapSecond: "Und jetzt die zweite …",
  sendIt: "Abschicken",
  sentIt: "Gesendet",
  takeBack: "Zurückholen",
  writesOne: name => `${name} schreibt …`,
  writesMany: n => `${n} schreiben noch …`,
  wroteOf: (n, all) => `${n} von ${all} haben geschrieben`,
  opens: "Die Nachrichten öffnen sich …",
  openNext: "Nächste öffnen",
  pickBest: "Tippe auf die lustigste Nachricht.",
  pinThis: "Diese anpinnen?",
  pinIt: "Anpinnen",
  picks: name => `${name} sucht die lustigste aus.`,
  laughNow: "Tippe an, worüber du lachen musst.",
  newCards: "Neue Karten",
  stillN: n => `noch ${n}-mal`,
  writeOwn: "Selbst schreiben",
  jumpDown: "Nach unten",

  // Hinweise zwischen den Nachrichten
  pinnedBy: (admin, name) => `${admin} hat die Nachricht von ${name} angepinnt.`,
  pinnedMine: admin => `${admin} hat deine Nachricht angepinnt!`,
  youPinned: name => `Du hast die Nachricht von ${name} angepinnt.`,
  byGroup: name => `Die Gruppe hat entschieden: Der Pin geht an ${name}.`,
  byDice: name => `Das Los hat entschieden: Der Pin geht an ${name}.`,
  slowPhone: name => `${name} war zu langsam. Das Handy hat in der Hosentasche selbst geschrieben.`,
  slowMe: "Du warst zu langsam. Dein Handy hat in der Hosentasche selbst geschrieben.",
  allThere: "Alle haben geschrieben!",
  renamed: name => `Die Gruppe heißt jetzt „${name}“.`,

  // Besondere Fragen
  photo: "Foto",
  deleted: "Diese Nachricht wurde gelöscht",
  missedCall: "Verpasster Anruf",
  voiceNote: "Sprachnachricht",
  location: "Standort",
  renameIt: "Neuer Gruppenname",
  twoCards: "Zwei Antworten",
  play: name => `${name} abspielen`,
  sealed: "Noch verschlossene Nachricht", // zum Vorlesen
  laughAt: "Darüber lachen", // zum Vorlesen

  // Anstupsen
  nudge: name => `${name} anstupsen`,
  nudgedBy: name => `${name} stupst dich an!`,
  nudgeNote: "Tippe oben ein Mitglied an, das trödelt, dann vibriert dort das Handy.",

  /* ---------- Selbst schreiben ---------- */
  ownNote: "Das geht nur einmal pro Spiel, also mach was draus.",
  ownLabel: "Deine Nachricht",
  useIt: "Übernehmen",

  /* ---------- Menü ---------- */
  aloud: "Nachrichten vorlesen",
  aloudNote: "Am besten nur auf einem Handy im Raum.",
  restartChat: "Neuer Chat",

  /* ---------- Am Ende ---------- */
  crowned: name => `${name} ist der Quatschkopf!`,
  youCrowned: "Du bist der Quatschkopf!",
  whyPins: n => `Als Erstes ${T.pins(n)} gesammelt.`,
  whyEnded: "Der Chat wurde beendet.",
  crowdPrize: "Publikumsliebling",
  quickPrize: "Schnellste Finger",
  bestOf: "Die angepinnten Nachrichten",
  again: "Noch einmal",
  toOverview: "Zurück zur Übersicht",
  share: "Teilen",
  copied: "Kopiert",

  /* ---------- Pinnwand ---------- */
  wallNote: "Hier hängt, was in deinen Chats angepinnt wurde.",
  wallEmpty: "Noch hängt hier nichts. Spiel eine Runde!",
  clearWall: "Pinnwand leeren",
  clearAsk: "Pinnwand leeren? Alle Nachrichten sind dann weg.",
  clear: "Leeren",
  sentBy: name => `von ${name}`,
  byYou: "von dir",

  /* ---------- Spielregeln ---------- */
  serverNote: paragraph`
    Spielt ihr zusammen, vermittelt der öffentliche Server 0.peerjs.com beim Beitreten.
    Er sieht den Lobby-Code und technische Daten wie die IP-Adresse.
    Finden sich eure Geräte nicht gleich, hilft ein Server von Cloudflare, der nur die IP-Adresse sieht.
    Nur wenn ihr „Über Server verbinden“ einschaltet, läuft das Spiel über Server von HiveMQ oder EMQX.
    Namen, Karten und Nachrichten gehen verschlüsselt von Gerät zu Gerät.
  `,
  licenceNote: paragraph`
    Von therealcrysp, github.com/therealcrysp/html-viewer, lizenziert unter Creative Commons Namensnennung - Nicht
    kommerziell - Weitergabe unter gleichen Bedingungen 4.0 International (CC BY-NC-SA 4.0),
    creativecommons.org/licenses/by-nc-sa/4.0/deed.de.
    Ein Teil der Karten ist aus Cards Against Humanity (cardsagainsthumanity.com) übersetzt und verändert und steht
    unter CC BY-NC-SA 2.0, creativecommons.org/licenses/by-nc-sa/2.0/deed.de. Mit dem Verlag hat das Spiel nichts zu tun.
    Ohne Garantie.
  `,
  guide: {
    how: {
      title: "So geht’s",
      ask: "Reihum ist jemand Admin und stellt der Gruppe eine Frage.",
      send: "Alle anderen schicken eine ihrer sieben Antworten ab. Lesen kann sie noch niemand.",
      open: "Haben alle geschrieben, öffnen sich die Nachrichten nacheinander, in zufälliger Reihenfolge.",
      pin: "Der Admin pinnt die lustigste an. Erst dann seht ihr, von wem sie ist.",
      win: "Wer zuerst genug Pins hat, ist der Quatschkopf.",
    },

    cards: {
      title: "Deine Karten",
      pool: "Zu jeder Frage siehst du sieben Karten, die dazu passen. Jede Karte gibt es nur einmal.",
      used: "Gespielte Karten kommen auf einen Ablagestapel. Erst wenn die anderen aufgebraucht sind, kommen sie wieder.",
      swap: "Zweimal pro Spiel tauschst du deine sieben Karten gegen neue.",
      own: "Einmal pro Spiel schreibst du selbst eine Antwort.",
      pair: "Manche Fragen brauchen zwei Antworten. Die Reihenfolge zählt.",
      back: "Solange noch jemand schreibt, kannst du deine Nachricht zurückholen.",
      sound: "Manche Karten sind Geräusche. Zu hören sind sie, wenn sich die Nachricht öffnet.",
    },

    laugh: {
      title: "Lachen und anstupsen",
      react: "Musst du lachen, dann tippe auf das Lachgesicht. Wer die meisten Lacher hat, ist der Publikumsliebling.",
      vote: "Meldet sich der Admin nicht, bekommt den Pin, wer die meisten Lacher hat.",
      nudge: "Trödelt jemand, dann tippe oben auf das Profilbild. Das Handy dort vibriert.",
    },

    solo: {
      title: "Automatische Kontakte",
      play: "Oma Erna, Kevin und die anderen schreiben und lachen von selbst. Auch Admin sind sie, wenn du allein spielst.",
      taste: "Jeder findet etwas anderes lustig. Unter dem Namen steht, was.",
      fill: "Seid ihr nur zu zweit, kommt immer mindestens ein Kontakt dazu.",
    },
  },

  /* ---------- Automatische Kontakte ----------
     likes: was sie lustig finden. says: was sie nach einer Runde schreiben. */
  bots: {
    oma: {
      name: "Oma Erna",
      likes: "Mag Essen und Familiengeschichten",
      says: [
        "Ich hab’s nicht verstanden, aber ich hab gelacht. LG Oma",
        "Wer hat Hunger? Es ist noch Kuchen da.",
        "Kind, zieh dir was Warmes an.",
        "Das les ich morgen beim Friseur vor.",
        "Wie kommt das jetzt auf mein Telefon?",
        "Zu meiner Zeit hätte es dafür Hausarrest gegeben.",
        "Das druck ich mir aus und häng es an den Kühlschrank.",
        "So jung müsste man noch mal sein. LG Oma",
      ],
    },

    chef: {
      name: "Der Chef",
      likes: "Mag alles, was mit Arbeit zu tun hat",
      says: [
        "Das klären wir am Montag.",
        "Haben Sie dafür überhaupt Zeit?",
        "Ich lese hier mit.",
        "Das kommt in die Personalakte.",
        "Bitte künftig im Querformat.",
        "Humor steht nicht in Ihrem Vertrag.",
        "Ich habe innerlich gelacht. Kurz.",
        "Das war hoffentlich in der Mittagspause.",
      ],
    },

    kevin: {
      name: "Kevin",
      likes: "Mag Partys, Peinliches und Geräusche",
      says: [
        "LOOOL",
        "Bro, ich kann nicht mehr",
        "Hab mich am Döner verschluckt",
        "Alter, wer denkt sich so was aus?",
        "Screenshot ist raus",
        "Ich schwöre, genau das ist mir passiert",
        "Kann mir wer einen Fünfer leihen?",
        "Mama sagt, ich soll das Handy weglegen",
      ],
    },

    olga: {
      name: "Tante Olga",
      likes: "Mag Liebe, Drama und die Verwandtschaft",
      says: [
        "Ich lache Tränen, Wimperntusche überall!",
        "Schatz, du bist ja genauso verrückt wie ich!",
        "Das schick ich gleich allen meinen Freundinnen.",
        "Dazu schicke ich euch später eine Sprachnachricht.",
        "Kommt alle vorbei, es gibt Sekt!",
        "So was Ähnliches hatte ich mal auf Mallorca.",
        "Küsschen an alle!",
        "Wer ist eigentlich der Nette mit dem Hut?",
      ],
    },

    herbert: {
      name: "Onkel Herbert",
      likes: "Mag Essen, Feiern und kluge Sprüche",
      says: [
        "Den merk ich mir für den Stammtisch!",
        "HAHAHA. Kennt ihr den mit dem Pferd?",
        "Ich sag nur: Prost!",
        "Wo ist der Grill?",
        "Der war gut. Nicht so gut wie meiner, aber gut.",
        "Da hab ich glatt mein Bier verschüttet!",
        "Mein Knie sagt, morgen regnet’s.",
        "Einer geht noch!",
      ],
    },

    schmitz: {
      name: "Frau Schmitz",
      likes: "Mag Haushalt, Ausreden und Alltag",
      says: [
        "Geht das auch leiser?",
        "Ich schreib das auf. Mit Uhrzeit.",
        "Nach 22 Uhr wird hier nicht gelacht.",
        "Das hab ich durch die Wand gehört.",
        "Wer hat wieder vor meinem Fenster geparkt?",
        "So was hätte es beim alten Hausmeister nicht gegeben.",
        "Ich lache nicht. Das ist Husten.",
        "Das melde ich der Hausverwaltung.",
      ],
    },

    unbekannt: {
      name: "Unbekannt",
      likes: "Mag Seltsames und Düsteres",
      says: [
        "Wer bin ich, und wie komme ich in diese Gruppe?",
        "Ich sehe euch.",
        "Falsche Nummer, aber ich bleibe.",
        "…",
        "Ich wollte nur ein Sofa verkaufen.",
        "Will wirklich niemand das Sofa?",
        "Niemand weiß, dass ich hier bin. Außer euch jetzt.",
        "Nett hier.",
      ],
    },

    horst: {
      name: "Bot Horst",
      likes: "Mag Technik, Handysprüche und Geräusche",
      says: [
        "HA. HA. HA. Humor erkannt.",
        "Lachen wird geladen … 99 Prozent …",
        "Ich bin kein Roboter. Das habe ich angekreuzt.",
        "Fehler 404: Ernst nicht gefunden.",
        "Diesen Witz verstehe ich nach dem nächsten Update.",
        "Ich habe 3 Sekunden gelacht. Das ist mein Rekord.",
        "Bitte bewerten Sie diesen Witz mit fünf Sternen.",
        "Mein Akku hat auch gelacht.",
      ],
    },
  },

  /* ---------- Gruppennamen ----------
     Einer davon wird für jeden Chat ausgelost. */
  groups: [
    "Klassentreffen 2009",
    "Grillen Samstag (neu)",
    "Nachbarschaft Ahornweg",
    "WG-Putzplan",
    "Kita-Gruppe Regenbogenfische",
    "Familie (ohne Onkel Herbert)",
    "Familie (mit Onkel Herbert)",
    "Umzug am Samstag, wer hilft?",
    "Geschenk für Oma (GEHEIM)",
    "Kegelclub Alle Neune",
    "Elternabend 4b",
    "Urlaub, diesmal wirklich",
    "Orga Weihnachtsfeier",
    "Hundefreunde Süd",
    "Nur Wichtiges!!!",
    "Fahrgemeinschaft",
    "Buchclub (keiner liest)",
    "Lauftreff ab Januar",
    "Kartoffelsalat-Komitee",
    "Schrebergarten Abendsonne",
  ],
});
T.connection.lost = "Reißt die Verbindung ab, dann warte kurz. Sie kommt von selbst zurück, und deine Karten bleiben.";
