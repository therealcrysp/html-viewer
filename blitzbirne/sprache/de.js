"use strict";
/* TEXTE VON BLITZBIRNE, DEUTSCH

   SO ÄNDERST DU EINEN TEXT
   1. Ändere nur, was zwischen "…" oder zwischen `…` steht. Davor steht der Name des Eintrags, der bleibt.
   2. Das Komma am Ende muss bleiben. Für Anführungszeichen im Text nimm „…“, nie "…".
   3. ${…} füllt die App selbst aus, zum Beispiel mit einer Zahl. Verschieben geht, ändern nicht.
   4. <b>…</b> ist fett, \n eine neue Zeile. Andere Angaben in < > bitte stehen lassen.

   paragraph`…` ist ein langer Text. Zeilen darfst du dort umbrechen, wie du willst, angezeigt wird er am Stück.
   many(n, ["Punkt", "Punkte"]) wählt Einzahl oder Mehrzahl: 1 Punkt, 2 Punkte. n ist immer eine Zahl.
   In ru.js stehen dieselben Einträge in derselben Reihenfolge, mit dem deutschen Text daneben.

   Danach die version um eins erhöhen, sonst behalten schon hinzugefügte Apps den alten Text:
   in index.html bei STANDARD und in blitzbirne/angaben.js, beide Male dieselbe Zahl.
*/
Object.assign(T, {
  title: "Blitzbirne",
  logo: ["Blitz", "birne"], // Schriftzug, zwei Zeilen

  /* ---------- Startseite ---------- */
  solo: "Allein",
  soloNote: "Jage deine Bestzeit oder übe einzeln.",
  soloBest: (time, n) => `Bestzeit ${time} für ${n} Minispiele`,
  race: "Zusammen",
  raceNote: "Für 2 bis 6 Personen, am besten im selben WLAN.",
  guest: "Mitspieler",
  youGuest: "Du spielst mit",
  stalls: "Mit dabei", // Überschrift über den Mitspielern

  // Figuren
  pets: {
    banane: "Banane",
    tomate: "Tomate",
    karotte: "Karotte",
    avocado: "Avocado",
    aubergine: "Aubergine",
    ananas: "Ananas",
  },

  /* ---------- Allein ---------- */
  lengthAsk: "Wie viele Minispiele?",
  bestFor: (n, time) => (time ? `Deine Bestzeit für ${n} Minispiele: ${time}` : `Für ${n} Minispiele hast du noch keine Bestzeit.`),
  gamesN: n => many(n, ["Minispiel", "Minispiele"]),
  startRound: "Runde starten",
  againstClock: n => `${n} Minispiele gegen die Uhr!`, // vor dem Start
  endless: "Ausdauer",
  endlessNote: "Drei Leben, jeder Fehler kostet eins. Wie weit kommst du?",
  bestFar: n => `Dein Bestwert: ${T.gamesN(n)}`,
  noFar: "Du hast noch keinen Bestwert.",
  endlessGo: "Loslegen",
  endlessSay: "Drei Leben, so weit du kommst!", // vor dem Start
  livesN: n => `${n} Leben`, // unter den Herzen
  practise: "Einzeln üben",
  practiseNote: "Tippe ein Minispiel an und spiel es, so oft du willst.",

  /* ---------- Runde des Tages ----------
     Diese Texte ersetzen die gleichnamigen aus gemeinsam/sprache. */
  dailyTitle: "Runde des Tages",
  dailyShort: "Tagesrunde", // auf dem Kalenderblatt
  dailyReward: () => "Fünf Minispiele, heute für alle dieselben.",
  dailyNoStreak: "Schaff die Runde und beginne eine Serie.",
  dailyStamp: day => `${day}., geschafft`, // für die Vorlesefunktion
  dailyBest: time => `Deine Bestzeit heute: ${time}`,
  building: "Gleich geht es los …",
  onceMore: "Noch einmal",

  /* ---------- Lobby ---------- */
  lengthLabel: "Minispiele",
  pranksLabel: "Streiche",
  summary: race => `${T.gamesN(race.goal)}, ${race.pranks ? "mit Streichen" : "ohne Streiche"}.`, // Kurzfassung in der Lobby

  /* ---------- Im Rennen ---------- */
  gameLabel: "Minispiel",
  solved: "geschafft",
  time: "Zeit",
  slipsLabel: "Fehler",
  firstOf: n => `Wer zuerst alle ${n} schafft, gewinnt!`, // vor dem Start
  slips: n => (n ? many(n, ["Fehler", "Fehler"]) : "ohne Fehler"),
  placeOf: (n, all) => `${n} von ${all}`,
  option: n => `Antwort ${n}`, // zum Vorlesen
  yourTurn: "Jetzt du!",
  tapToGo: "Tippen und los", // unter der Aufgabe
  goAgain: "Neuer Versuch",
  cheers: ["Zack!", "Bäm!", "Läuft!", "Stark!", "Wow!", "Genial!", "Blitzschnell!", "Sauber!"],
  oops: ["Hoppla!", "Autsch!", "Daneben!", "Nö!", "Knapp vorbei!", "Uiuiui!", "Falsch!"],

  home: place => (place ? `Fertig, Platz ${place}!` : "Fertig!"), // place: Platz im Ziel
  othersRun: "Die anderen spielen noch.",
  whyGoal: n => `Als Erstes alle ${n} Minispiele geschafft.`,
  whyTime: "Die Zeit ist um, die meisten Minispiele zählen.",
  resultLine: p => `${p.finish ? T.clockTime(p.time) : T.placeOf(p.score, p.goal)} · ${T.slips(p.count)}`,
  clockTime: seconds => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")} min`,

  /* ---------- Am Ende einer Runde allein ---------- */
  roundDone: "Geschafft!",
  newBest: "Neue Bestzeit!",
  bestWas: time => `Deine Bestzeit: ${time}`,
  freshRound: "Neu starten",
  toOverview: "Zurück zur Übersicht",
  livesGone: "Das war’s!", // Ausdauer, kein neuer Bestwert
  newFar: "Neuer Bestwert!",
  giveUpFar: "Aufhören? Dein Bestwert bleibt gespeichert.",
  giveUp: "Runde beenden? Deine Zeit zählt dann nicht.",
  stop: "Aufhören",

  /* ---------- Streiche ---------- */
  throwIt: "Streich spielen",
  throwAt: name => `trifft ${name}`,
  streak: n => (n > 1 ? `Noch ${n} ohne Fehler bis zum Streich` : "Noch 1 ohne Fehler bis zum Streich"),
  thrown: name => `Volltreffer bei ${name}!`,

  // Was die Getroffenen lesen
  hitBy: {
    cake: name => `${name} wirft dir eine Torte zu!`,
    ducks: name => `${name} schickt dir die Enten!`,
    jelly: name => `Wackelpudding von ${name}!`,
    tiny: name => `${name} schrumpft dich!`,
    flip: name => `${name} stellt dich auf den Kopf!`,
    mirror: name => `${name} hält dir den Spiegel vor!`,
    bubbles: name => `${name} pustet Seifenblasen!`,
  },

  wipeIt: "Wisch die Sahne weg!",

  /* ---------- Minispiele ----------
     Erst der Name, dann die Aufgabe. | zeigt, wo ein langer Name umbrechen darf, zu sehen ist es nicht. */
  games: {
    sheep: ["Schäfchen zählen", "Zähl nur die Schafe!"],
    legs: ["Beinsalat", "Wie viele Beine sind das?"],
    coins: ["Kleingeld", "Bezahle genau den Preis!"],
    socks: ["Sockenpaar", "Finde die zwei gleichen Socken!"],
    wanted: ["Steckbrief", "Wen sucht die Polizei?"],
    odd: ["Ausreißer", "Welche Ente ist anders?"],
    shadow: ["Schatten|spiel", "Wem gehört der Schatten?"],
    cats: ["Im Dunkeln", "Leuchte mit dem Finger und finde 3 Katzen!"],
    cups: ["Hütchen|spiel", "Wo sind die Kirschen?"],
    gone: ["Was fehlt?", "Merk dir alles! Was ist danach weg?"],
    choir: ["Tierchor", "Hör zu und sing nach!"],
    flies: ["Mücken|plage", "Klatsch alle Mücken! Aber keinen Marienkäfer."],
    photo: ["Gruppen|foto", "Drück ab, wenn alle in die Kamera schauen!"],
    pump: ["Dicke Luft", "Pump den Ballon in den Ring und halte ihn dort!"],
    frog: ["Hüpf rüber", "Bring den Frosch heil über die Straße!"],
    toast: ["Toast|regen", "Fang 5 Toasts mit dem Teller!"],
    ink: ["Farben|salat", "Welche Farbe hat die Schrift?"],
    scales: ["Wippe", "Wer ist schwerer?"],
    potion: ["Zauber|trank", "Misch den Trank aus zwei Farben!"],
    balloons: ["Zahlen|ballons", "Lass sie platzen, die kleinste Zahl zuerst!"],
    clock: ["Wie spät?", "Finde die richtige Uhr!"],
    train: ["Nimmer|satt", "Was frisst die Raupe als Nächstes?"],
    letters: ["Buchstaben|suppe", "Buchstabiere, was du siehst!"],
    burger: ["Burger, bitte!", "Stapel ihn wie auf dem Zettel, von unten nach oben!"],
    window: ["Fenster|putzer", "Wisch das Fenster sauber!"],
    maze: ["Mäusejagd", "Zieh die Maus zum Käse!"],
    pipes: ["Wasser marsch!", "Dreh die Rohre, bis die Wanne vollläuft!"],
    cables: ["Kabel|salat", "Welcher Stecker gehört zur Lampe?"],
    hungry: ["Futterzeit", "Nur Essbares ins Maul, der Rest in die Tonne!"],
    bus: ["Nächster Halt", "Wie viele sitzen am Ende im Bus?"],
    where: ["Zugedeckt", "Merk dir, was wo liegt!"],
    puzzle: ["Puzzle|teil", "Welches Teil passt in die Lücke?"],
    bridge: ["Brücken|bau", "Halte gedrückt, bis die Brücke genau passt!"],
    pancakes: ["Pfannkuchen|turm", "Tippe im richtigen Moment und stapel 5!"],
    butterfly: ["Schmetter|ling", "Tippe, bis beide Flügel gleich sind!"],
    arrows: ["Pfeil|chaos", "Wisch dem Pfeil nach! Pinke meinen das Gegenteil."],
    sling: ["Karotten|post", "Zieh zurück und schieß dem Hasen Karotten zu!"],
    tickle: ["Kitzel|monster", "Kitzel es, bis es umfällt!"],
  },

  howMany: "Wie viele?", // nachdem die Schafe durch sind

  // Steckbrief
  wantedTitle: "Gesucht",
  clue: {
    eyes: n => many(n, ["Auge", "Augen"]),
    top: { horns: "Hörner", feelers: "Fühler", hat: "Zylinder", bow: "Schleife" },
    jaw: { fangs: "spitze Zähne", tongue: "Zunge raus", grin: "breites Grinsen", tiny: "kleiner Mund" },
  },

  // Wippe
  scalesTask: { heavy: "Wer ist am schwersten?", light: "Wer ist am leichtesten?" },

  // Farben als Wörter, geschrieben in einer anderen Farbe
  colors: { red: "Rot", blue: "Blau", yellow: "Gelb", white: "Weiß" },

  // Zaubertrank: die gewünschten Farben und die Flaschen
  brews: { orange: "Orange", green: "Grün", violet: "Lila", pink: "Rosa", sky: "Hellblau" },
  juices: { red: "Rot", yellow: "Gelb", blue: "Blau", white: "Weiß" },

  // Uhrzeit: volle Stunde und Viertelstunden (0 bis 3)
  clockTask: (hour, quarter) => {
    const names = ["zwölf", "eins", "zwei", "drei", "vier", "fünf", "sechs", "sieben", "acht", "neun", "zehn", "elf"];
    const now = names[hour % 12];
    const next = names[(hour + 1) % 12];
    const full = hour % 12 === 1 ? "ein Uhr" : `${now} Uhr`;
    return `Welche Uhr zeigt ${[full, `Viertel nach ${now}`, `halb ${next}`, `Viertel vor ${next}`][quarter]}?`;
  },

  // Buchstabensuppe: Wörter in Großbuchstaben, höchstens 7 lang
  spell: {
    cat: "KATZE",
    dog: "HUND",
    mouse: "MAUS",
    frog: "FROSCH",
    sheep: "SCHAF",
    hen: "HUHN",
    fox: "FUCHS",
    rabbit: "HASE",
    apple: "APFEL",
    banana: "BANANE",
    pizza: "PIZZA",
    cherry: "KIRSCHE",
    duck: "ENTE",
    umbrella: "SCHIRM",
    fish: "FISCH",
    spider: "SPINNE",
    hammer: "HAMMER",
    soap: "SEIFE",
  },

  // Beschriftungen zum Vorlesen
  shutter: "Auslöser",
  pumpIt: "Pumpen",
  hop: "Springen",
  dropIt: "Fallen lassen",
  binIt: "In die Tonne",
  eatIt: "Ins Maul",

  /* ---------- Spielregeln ----------
     Kapitel zum Aufklappen, title ist die Überschrift. Vor jedem Satz steht ein Bild, das hängt am Namen des Eintrags. */
  guide: {
    play: {
      title: "So geht’s",
      same: "Alle bekommen dieselben Minispiele in derselben Reihenfolge, jeder auf seinem eigenen Handy.",
      read: "Lies kurz die Aufgabe. Mit einem Tipp geht es sofort los.",
      slip: "Vertan? Nach einer kleinen Zwangspause bekommst du eine neue Aufgabe. Jeder weitere Fehler dauert länger.",
      win: "Wer zuerst alle Minispiele schafft, gewinnt. Schluss ist, wenn drei fertig sind.",
    },

    solo: {
      best: "Allein spielst du gegen die Uhr. Für 5, 7, 10 und 15 Minispiele gibt es je eine Bestzeit.",
      daily: "Jeden Tag gibt es eine Runde aus fünf Minispielen, für alle dieselbe. Der Kalender zählt deine Serie.",
      endless: "Bei der Ausdauer kommen die Minispiele ohne Ende. Nach drei Fehlern ist Schluss.",
      practise: "Unter „Einzeln üben“ kannst du jedes Minispiel ausprobieren.",
    },

    pranks: {
      title: "Streiche",
      earn: "Drei Minispiele hintereinander ohne Fehler, und du darfst jemandem einen Streich spielen.",
      aim: "Er trifft immer den, der gerade am weitesten ist.",
      cake: "Torte: Wisch die Sahne weg, sonst siehst du nichts.",
      rest: "Enten, Pudding, Seifenblasen, Spiegel, Kopfstand und Schrumpfstrahl gehen nach ein paar Sekunden von selbst vorbei.",
    },
  },

  serverNote: paragraph`
    Spielt ihr zusammen, vermittelt der öffentliche Server 0.peerjs.com beim Beitreten.
    Er sieht den Lobby-Code und technische Daten wie die IP-Adresse.
    Finden sich eure Geräte nicht gleich, hilft ein Server von Cloudflare, der nur die IP-Adresse sieht.
    Nur wenn ihr „Über Server verbinden“ einschaltet, läuft das Spiel über Server von HiveMQ oder EMQX.
    Namen, Spielstände und Streiche gehen verschlüsselt von Gerät zu Gerät.
  `,

  licenceNote: paragraph`
    Von therealcrysp, github.com/therealcrysp/html-viewer, lizenziert unter Creative Commons Namensnennung - Nicht
    kommerziell - Weitergabe unter gleichen Bedingungen 4.0 International (CC BY-NC-SA 4.0),
    creativecommons.org/licenses/by-nc-sa/4.0/deed.de.
    Ohne Garantie.
  `,
});
