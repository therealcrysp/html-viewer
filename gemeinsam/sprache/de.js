"use strict";
/* GEMEINSAME TEXTE ALLER SPIELE, DEUTSCH

   SO ÄNDERST DU EINEN TEXT
   1. Ändere nur, was zwischen "…" oder zwischen `…` steht. Davor steht der Name des Eintrags, der bleibt.
   2. Das Komma am Ende muss bleiben. Für Anführungszeichen im Text nimm „…“, nie "…".
   3. ${…} füllt die App selbst aus, zum Beispiel mit einer Zahl. Verschieben geht, ändern nicht.
   4. <b>…</b> ist fett, \n eine neue Zeile. Andere Angaben in < > bitte stehen lassen.

   paragraph`…` ist ein langer Text. Zeilen darfst du dort umbrechen, wie du willst, angezeigt wird er am Stück.
   many(n, ["Punkt", "Punkte"]) wählt Einzahl oder Mehrzahl: 1 Punkt, 2 Punkte. n ist immer eine Zahl.
   In ru.js stehen dieselben Einträge in derselben Reihenfolge, mit dem deutschen Text daneben.

   Danach die version um eins erhöhen, sonst behalten schon hinzugefügte Apps den alten Text:
   in index.html bei STANDARD und in angaben.js jedes Spiels, beide Male dieselbe Zahl.
*/
Object.assign(T, {
  and: "und", // verbindet Aufzählungen
  pts: n => many(n, ["Punkt", "Punkte"]), // Punkte mit Zahl
  minutes: n => many(n, ["Minute", "Minuten"]), // Dauer: … Minuten
  within: n => many(n, ["Minute", "Minuten"]), // nach … Minuten
  seconds: n => `${n} s`,
  placeName: (first, second) => first + second, // Namen von Gegenden und Sektoren aus zwei Teilen: Lindenhof
  nextUp: "Als Nächstes",

  /* ---------- Startseite und Beitreten ---------- */
  back: "Zurück",
  running: "Dein Rennen läuft noch",
  playOn: "Weiterspielen",
  dropRace: "Rennen verwerfen",
  rulesLink: "Spielregeln",
  allGames: "Alle Spiele", // Führt von der eigenen Seite eines Spiels zum App-Launcher
  whoAreYou: "Wer bist du?",
  host: "Spielleiter",
  hostNote: "Du eröffnest das Rennen und spielst mit.",
  guestNote: "Du hast einen Code bekommen.",
  youHost: "Du bist Spielleiter",
  yourName: "Dein Name",
  yourPet: "Deine Figur",
  hostCode: "Code vom Spielleiter",
  join: "Mitspielen",
  openRace: "Rennen eröffnen",
  sameWifi: "Am besten seid ihr alle im selben WLAN.",
  connectHelp: "Hilfe beim Verbinden",
  badCode: "Der Code besteht aus 4 Ziffern.",
  noRtc: "Dieser Browser unterstützt keine Direktverbindungen.",
  dropHost: "Rennen verwerfen? Du bist der Spielleiter, ohne dich können die anderen es nicht zu Ende bringen.",
  dropGuest: "Rennen verwerfen? Du kannst dann nicht mehr zurück.",

  /* ---------- Lobby ---------- */
  lost: "Verbindung unterbrochen …",
  searching: "Lobby wird gesucht …",
  asked: "Warte, bis dich der Spielleiter reinlässt",
  yourRace: "Dein Rennen",
  opening: "Rennen wird eröffnet …",
  youreIn: "Du bist dabei!",
  code: code => `Code ${code}`,
  codeNote: "Diesen Code geben die anderen ein. Lass das Spiel offen, bis alle da sind.",
  invited: "Du bist eingeladen!", // Überschrift beim Beitreten, wenn man den QR-Code gescannt oder den Link angetippt hat
  invite: "Einladen", // Knopf in der Lobby und Überschrift des Fensters mit dem QR-Code
  inviteNote: "Mit der Kamera scannen und im Browser mitspielen, ganz ohne Code.",
  qrLabel: "QR-Code zum Mitspielen",
  sendLink: "Link verschicken",
  copyLink: "Link kopieren",
  linkCopied: "Link kopiert",
  inviteServer: "Klappt es nicht, schalte dort vorher „Über Server verbinden“ ein.", // Zusatz, wenn das beim Spielleiter an ist
  inviteText: "Spiel mit! Tippe auf den Link, dann bist du gleich dabei.", // steht in der Nachricht vor dem Link
  joined: names => `Dabei: ${listed(names)}`,
  nobodyYet: "Noch ist niemand dabei.",
  readyNote: "Tippe auf „Bereit“, wenn es für dich losgehen kann.",
  hostWillStart: "Der Spielleiter startet das Rennen.",
  wantsIn: name => `${name || "Jemand"} möchte mitspielen`, // in der Lobby
  refuse: "Ablehnen",
  admit: "Zulassen",
  free: "frei",
  offline: "nicht verbunden",
  you: "du",
  ready: "bereit", // unter dem Namen in der Lobby
  notReady: "nicht bereit",
  getReady: "Bereit", // Knopf für alle außer dem Spielleiter
  imReady: "Du bist bereit", // derselbe Knopf, nachdem man getippt hat
  kick: name => `${name} entfernen`,
  theRace: "Das Rennen",
  moreOptions: "Mehr einstellen",
  startRace: "Rennen starten",
  waiting: "Warte auf Mitspieler",
  waitFor: names => (names.length > 1 ? `Noch ${names.length} nicht bereit` : `Warte auf ${names[0]}`),
  leaveLobby: "Lobby verlassen",
  closeLobby: "Lobby für alle schließen?",

  // Kurzfassung in der Lobby
  summary: race => paragraph`
    ${T.minutes(race.minutes)} oder bis ${T.pts(race.goal)}.
    Schwierigkeit ${T.levels[race.level] || T.levels.mittel}.
    Feld ${race.size} × ${race.size},
    ${race.extras ? "mit" : "ohne"} Extras,
    ${race.tips ? `Hilfe nach ${race.wait} Sekunden` : "ohne Hilfe"}${race.blue === false ? ", gültige Wörter werden nicht hervorgehoben" : ""}.
  `,

  player: n => `Spieler ${n}`,

  /* ---------- Verbindung und Fehler ---------- */
  noServer: paragraph`
    Dieses Handy erreicht den Vermittlungsserver nicht. Hast du gerade Internet?
    Auch ein Werbeblocker, ein VPN oder „Privates DNS“ kann 0.peerjs.com sperren.
  `,

  hostGone: "Der Spielleiter ist nicht mehr erreichbar.",

  // Was der Suche nach einer Lobby im Weg steht
  noLobby: paragraph`
    Unter diesem Code ist gerade keine Lobby offen.
    Stimmt der Code, und ist das Spiel auf dem anderen Handy noch offen?
  `,

  silent: "Das andere Handy antwortet nicht. Dort muss das Spiel offen und der Bildschirm an sein.",

  notFound: paragraph`
    Die Lobby ist da, aber eure Handys finden nicht direkt zueinander.
    Android: Erlaube Chrome in den Einstellungen des Handys „Geräte in der Nähe“.
  `,

  // Hinter der Meldung, wenn es nicht klappt: was ging und was nicht. mine und theirs: gefundene Wege von hier und von dort
  steps: s => paragraph`
    (${s.device}: Vermittler ${s.server ? "ja" : "nein"},
    Antwort ${s.host ? "ja" : "nein"},
    direkt nein ${s.mine}/${s.theirs},
    über Server ${{off: "aus", hostOff: "dort aus", silent: "keine Antwort", no: "nein"}[s.relay]})
  `,

  viaServer: "Über Server verbinden",

  viaServerNote: "Das Spiel läuft dann verschlüsselt über einen fremden Server im Internet, aber nur, wenn es direkt nicht klappt.",

  // Steht unter dem Schalter: wer ihn umstellen muss
  serverBoth: "Kommt jemand nicht herein? Das hilft nur, wenn es der Spielleiter und der Mitspieler vorher beide einschalten.",

  // Beim Spielleiter, erst wenn der Schalter bei ihm aus ist, dann, wenn er an ist.
  // Jeweils: niemand hängt, jemand kommt nicht herein und hat den Schalter an, jemand kommt nicht herein und hat ihn aus
  serverHost: [
    [
      "Kommt jemand nicht herein? Dann schaltet das vorher beide ein: du hier und der Mitspieler beim Beitreten.",
      "Gerade kommt jemand nicht herein. Bei ihm ist „Über Server verbinden“ an. Schalte es hier auch ein.",
      "Gerade kommt jemand nicht herein. Schaltet „Über Server verbinden“ beide ein: du hier und er auf seinem Handy.",
    ],
    [
      "Bei dir ist es an. Wer nicht hereinkommt, muss es beim Beitreten auch einschalten.",
      "Gerade verbindet sich jemand über den Server. Bei euch beiden ist alles eingeschaltet.",
      "Gerade kommt jemand nicht herein. Er muss „Über Server verbinden“ auf seinem Handy auch einschalten.",
    ],
  ],

  // Beim Beitreten, erst wenn der Schalter hier aus ist, dann, wenn er an ist.
  // Jeweils: Stand beim Spielleiter unbekannt, dort an, dort aus
  serverGuest: [
    [
      "Klappt es nicht? Dann schaltet „Über Server verbinden“ vorher beide ein: du hier und der Spielleiter in seiner Lobby.",
      "Beim Spielleiter ist „Über Server verbinden“ schon an. Klappt es nicht, schalte es bei dir auch ein.",
      "„Über Server verbinden“ ist bei euch beiden aus. Schaltet es beide ein: du hier und der Spielleiter in seiner Lobby.",
    ],
    [
      "Bei dir ist „Über Server verbinden“ an. Der Spielleiter muss es in seiner Lobby auch einschalten.",
      "„Über Server verbinden“ ist bei dir und beim Spielleiter an. Mehr müsst ihr nicht umstellen.",
      "Bei dir ist „Über Server verbinden“ an, beim Spielleiter aus. Er muss es in seiner Lobby einschalten.",
    ],
  ],

  way: relay => (relay ? "über Server" : "direkt"),
  ways: list => `Verbindung: ${list.join(", ")}`, // in der Lobby

  hostBroke: "Die Verbindung zum Spielleiter ist abgebrochen.",
  failed: "Die Verbindung ist fehlgeschlagen.",
  noEntry: "Du kannst dieser Lobby nicht beitreten.",
  hostClosed: "Der Spielleiter hat die Lobby geschlossen.",

  // Warum man nicht mitspielen kann
  reasons: {
    refused: "Der Spielleiter hat dich nicht zugelassen.",
    removed: "Der Spielleiter hat dich aus der Lobby entfernt.",
    running: "Dieses Rennen läuft schon. Versuch es danach noch einmal.",
    full: "Die Lobby ist schon voll.",

    language: paragraph`
      Dieses Rennen läuft auf Russisch.
      Zusammen spielt ihr nur in derselben Sprache.
      Du wählst sie im App-Launcher oben rechts bei der Flagge.
    `,

    get old() {
      return paragraph`
        Deine Version von ${T.title} ist veraltet.
        Schließ den App-Launcher ganz und starte ihn mit Internet neu, dann wird sie aktualisiert.
      `;
    },

    // Dasselbe, wenn das Spiel ohne App-Launcher im Browser läuft
    get oldPage() {
      return paragraph`Deine Version von ${T.title} ist veraltet. Lade die Seite neu, dann passt sie.`;
    },

    get oldHost() {
      return paragraph`
        Der Spielleiter hat eine veraltete Version von ${T.title}.
        Dort muss der App-Launcher ganz geschlossen und mit Internet neu gestartet werden, danach das Rennen neu
        eröffnen.
      `;
    },
  },

  /* ---------- Im Rennen und danach ---------- */
  leaveRace: "Rennen verlassen",
  track: "Rennbahn",
  netLost: "Verbindung unterbrochen, spiel weiter",
  firstTo: n => `Wer zuerst ${T.pts(n)} hat, gewinnt.`,
  home: place => (place ? `Im Ziel, Platz ${place}!` : "Im Ziel!"), // place: Platz im Ziel
  othersRun: " Die anderen laufen noch.", // steht hinter „Im Ziel“
  timeUp: "Die Zeit ist um.",
  endRace: "Rennen für alle beenden?",
  quitRace: "Rennen verlassen? Du kannst nicht mehr zurück.",
  draw: names => `Gleichstand: ${names.join(" und ")}`,
  won: "Du hast gewonnen!",
  hasWon: name => `${name || "Niemand"} hat gewonnen`,
  whyGoal: n => `Als Erstes ${T.pts(n)} erreicht.`,
  whyAlone: "Die Zeit ist um. Der Spielleiter ist nicht erreichbar, das Ergebnis ist vorläufig.",
  whyTime: "Die Zeit ist um, die meisten Punkte zählen.",
  forShop: n => `+${num(n)} für den Shop`, // Münzen nach dem Rennen
  youTag: " (du)", // hinter dem eigenen Namen
  leftRace: ", ausgestiegen", // hinter Punkten in der Rangliste
  hostStarts: "Der Spielleiter startet das nächste Rennen.",
  nextRace: "Nächstes Rennen",

  /* ---------- Im Spiel ---------- */
  toMenu: "Zum Menü",
  stage: "Stufe",
  stageN: n => `Stufe ${num(n)}`,
  onward: n => `Weiter auf Stufe ${num(n)}`,
  newGame: "Neues Spiel",
  goals: "Aufgaben",
  board: "Spielfeld",
  yourExtras: "Deine Extras",
  points: "Punkte",
  next: "Weiter",
  go: "Los!",
  left: "übrig",
  hard: ["", "Schwer", "Sehr schwer"], // normal, schwer, sehr schwer
  reached: "Geschafft!",
  atGoal: "Am Ziel!",
  finale: "Finale!",
  allOut: "Alles raus!",
  goesOn: "Weiter geht’s!",
  stageDone: n => `Stufe ${num(n)} geschafft!`,
  soClose: "Ganz knapp!", // verloren, aber es fehlte nicht viel
  notSolved: "Noch nicht gelöst", // Rätsel verloren
  stillOpen: "Das hat noch gefehlt:", // darunter stehen die offenen Aufgaben
  toWay: "Zurück zum Weg",
  lastExtras: "Und zum Schluss alle Extras!",
  restartLevel: used =>
    used ? "Dieses Level neu beginnen? Eingesetzte Extras sind dann weg." : "Dieses Level neu beginnen?",
  restartGame: "Neues Spiel beginnen? Deine Punkte werden auf 0 gesetzt.",

  /* ---------- Rätsel des Tages ---------- */
  dailyTitle: "Rätsel des Tages",
  dailyShort: "Tagesrätsel", // auf dem Kalenderblatt und über dem Feld
  dailyStart: "Heute spielen",
  dailyReward: n => `Beim ersten Lösen gibt es ${n} Münzen.`,
  dailySolved: "Heute schon gelöst.",
  dailyStreak: n => `Serie: ${many(n, ["Tag", "Tage"])} in Folge`,
  dailyNoStreak: "Löse das Rätsel und beginne eine Serie.",
  dailyStamp: day => `${day}., gelöst`, // für die Vorlesefunktion
  toCalendar: "Zum Kalender",
  toStart: "Zur Startseite",

  /* ---------- Vorführung vor einem Level ---------- */
  skip: "Überspringen",
  howTo: "So geht’s", // Überschrift, wenn die Grundlagen gezeigt werden
  pageOf: (page, all) => `${page} von ${all}`,
  showMe: name => `${name}: vorführen`, // Knopf in den Regeln, zum Vorlesen

  /* ---------- Menüs ---------- */
  done: "Fertig",
  menu: "Menü",
  cancel: "Abbrechen",
  startOver: "Neu beginnen", // Knöpfe unter Rückfragen
  drop: "Verwerfen",
  close: "Schließen",
  end: "Beenden",
  leave: "Verlassen",
  soundOn: "Ton an",
  soundOff: "Ton aus",
  rules: "Regeln",
  freeGame: "Freies Spiel",
  restart: "Jetzt neu starten",
  pending: "Diese Änderungen gelten ab dem nächsten Spiel. Startest du jetzt neu, endet dein laufendes Spiel.",
  onlyHere: "Gilt nur auf deinem Gerät.",
  sounds: "Töne",
  on: "An",
  off: "Aus",
  yes: "Ja",
  no: "Nein",
  minutesLabel: "Zeit in Minuten",
  goalLabel: "Ziel in Punkten",
  soloGoal: "Punkteziel",
  endless: "Endlos",
  levelLabel: "Schwierigkeit",

  // Schwierigkeiten
  levels: {
    leicht: "Leicht",
    mittel: "Mittel",
    schwer: "Schwer",
  },

  sizeLabel: "Feldgröße",
  extras: "Extras",
  waitLabel: "Hilfe nach",

  /* ---------- Shop ---------- */
  shop: "Shop",
  coinsShop: "Münzen und Shop",

  shopNote: paragraph`
    In Leveln und Rennen bekommst du je 100 Punkte eine Goldmünze, im freien Spiel je 200.
    Echtes Geld kostet hier nichts.
  `,

  coinsNote: paragraph`
    In Leveln und im Wettrennen bekommst du je 100 Punkte eine Goldmünze, im freien Spiel je 200.
    Im Shop tauschst du sie gegen Extras.
  `,

  shopLabel: n => `Shop, ${many(n, ["Goldmünze", "Goldmünzen"])}`,
  useLabel: (name, n) => `${name} einsetzen, ${n} übrig`,
  shopFor: name => `${name} im Shop kaufen`,
  buyLabel: (name, price) => `${name} für ${price} Goldmünzen kaufen`,
  owned: n => `Du hast ${n}`,

  /* ---------- Spielregeln ---------- */
  tapToSee: "Tippe etwas an, dann siehst du, wie es geht.",
  askGoal: "Tippe oben auf eine Aufgabe, dann steht darunter, was zu tun ist.",
  saveNote: "Feldgröße, Schwierigkeit und Punkteziel wählst du im Menü. Dein Spielstand bleibt gespeichert.",

  // In der Lobby mit Punkten und Zeit, sonst ohne
  raceGoal: (points, time) =>
    points
      ? `Wer zuerst ${points} hat, gewinnt. Schluss ist, wenn drei im Ziel sind, spätestens nach ${time}.`
      : "Wer zuerst im Ziel ist, gewinnt. Schluss ist, wenn drei im Ziel sind oder die Zeit um ist.",

  // Kapitel, die in allen Regeln stehen
  connection: {
    title: "Verbinden",
    join: "Der Spielleiter tippt in der Lobby auf „Einladen“. Die anderen scannen den QR-Code oder geben den Code ein.",
    wifi: "Am besten seid ihr im selben WLAN. Beim Beitreten braucht ihr alle Internet.",
    hotspot: "Ohne WLAN geht es mit dem Hotspot eines Handys. Die anderen schalten dann ihre mobilen Daten aus.",
    far: "Aus verschiedenen Netzen oder im Gäste-WLAN klappt es oft nur, wenn alle „Über Server verbinden“ einschalten.",
    android: "Android: Fragt Chrome nach Geräten in der Nähe, tippe auf „Zulassen“. Sonst findet es die anderen nicht.",
    lost: "Reißt die Verbindung ab, spiel einfach weiter. Sie kommt von selbst zurück.",
  },

  privacy: {
    title: "Datenschutz und Lizenz",
    local: "Spielstand und Einstellungen bleiben auf deinem Gerät.",
  },
});
