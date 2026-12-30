"use strict";
/* TEXTE VON WÜRFELN, DEUTSCH

   SO ÄNDERST DU EINEN TEXT
   1. Ändere nur, was zwischen "…" oder zwischen `…` steht. Davor steht der Name des Eintrags, der bleibt.
   2. Das Komma am Ende muss bleiben. Für Anführungszeichen im Text nimm „…“, nie "…".
   3. ${…} füllt die App selbst aus, zum Beispiel mit einer Zahl. Verschieben geht, ändern nicht.
   4. <b>…</b> ist fett, \n eine neue Zeile. Andere Angaben in < > bitte stehen lassen.

   paragraph`…` ist ein langer Text. Zeilen darfst du dort umbrechen, wie du willst, angezeigt wird er am Stück.
   many(n, ["Punkt", "Punkte"]) wählt Einzahl oder Mehrzahl: 1 Punkt, 2 Punkte. n ist immer eine Zahl.
   Dieses Spiel gibt es nur auf Deutsch.

   Danach die version um eins erhöhen, sonst behalten schon hinzugefügte Apps den alten Text:
   in index.html bei STANDARD und in wuerfeln/angaben.js, beide Male dieselbe Zahl.
*/
Object.assign(T, {
  title: "Würfeln",
  logo: "WÜRFELN", // Schriftzug aus Würfelsteinen

  /* ---------- Startseite ---------- */
  solo: "Allein",
  soloNote: "Gegen Oma Trudi und andere Würfelprofis.",
  soloOpen: round => `Deine Partie wartet in Runde ${round}.`,
  race: "Zusammen",
  raceNote: "Für 2 bis 6 Personen, alle am eigenen Handy.",
  guest: "Mitspieler",
  youGuest: "Du spielst mit",
  stalls: "Am Tisch", // Überschrift über den Mitspielern

  // Diese Texte stehen auch in den anderen Spielen. Hier geht es um eine Partie statt um ein Rennen.
  running: "Deine Partie läuft noch",
  dropRace: "Partie verwerfen",
  yourPet: "Deine Figur",
  hostNote: "Du eröffnest die Partie und spielst mit.",
  openRace: "Partie eröffnen",
  dropHost: "Partie verwerfen? Du bist der Spielleiter, ohne dich geht es für die anderen nicht weiter.",
  dropGuest: "Partie verwerfen? Du kannst dann nicht mehr zurück.",
  yourRace: "Deine Partie",
  opening: "Partie wird eröffnet …",
  hostWillStart: "Der Spielleiter startet die Partie.",
  theRace: "Die Partie",
  startRace: "Partie starten",
  leaveRace: "Partie verlassen",
  endRace: "Partie für alle beenden?",
  quitRace: "Partie verlassen? Du kannst nicht mehr zurück.",
  netLost: "Verbindung unterbrochen, sie kommt von selbst zurück.",
  hostStarts: "Der Spielleiter macht die nächste Partie auf.",
  nextRace: "Noch eine Partie",

  // Figuren
  pets: {
    brille: "Brille",
    krone: "Krone",
    katze: "Katze",
    pirat: "Pirat",
    koch: "Koch",
    hase: "Hase",
  },
  bots: {
    oma: "Oma Trudi",
    paul: "Pechvogel Paul",
    kapitaen: "Käpt’n Knobel",
    zoe: "Zocker-Zoe",
    opa: "Opa Glückspilz",
  },

  /* ---------- Einstellungen und Allein ---------- */
  botsLabel: "Bots als Gegner",
  noBots: "keine",
  soloDone: points => `Geschafft: ${many(points, ["Punkt", "Punkte"])}!`,
  summary: game => `13 Runden auf einem Block${game.bots ? `, dazu ${many(game.bots, ["Bot", "Bots"])}` : ""}.`,
  botsNote: "Du kannst auch ganz ohne Bots spielen. Bots würfeln und tragen selbst ein.",
  newGame: "Neue Partie",
  dropOld: "Neue Partie beginnen? Die offene Partie ist dann weg.",
  goOn: "Weiterspielen",
  openName: "Offene Partie",

  /* ---------- Im Spiel ---------- */
  yourTurn: "Du bist dran",
  turnOf: name => `${name} ist dran`,
  roundOf: (n, all) => `Runde ${n} von ${all}`,
  over: "Die Partie ist aus",
  showCard: "Zum Block",
  showDice: "Zu den Würfeln",
  roll: left => `Würfeln (noch ${left})`,
  keep: "Behalten",
  tray: "Behalten",
  firstRoll: "Der Becher ist voll. Los!",
  tapDice: "Tippe die Würfel an, die du behältst.",
  lastRoll: "Das war dein letzter Wurf.",
  allKept: "Alle fünf behalten. Übernimm den Wurf.",
  watching: name => `${name} würfelt …`,
  shaking: name => `${name} schüttelt den Becher …`,
  thinking: (n, all, name) => `Wurf ${n} von ${all}: ${name} überlegt …`,
  holding: (n, all, name, held) => `Wurf ${n} von ${all}: ${name} behält ${held} Würfel`,
  seeking: name => `${name} sucht ein Feld aus …`,
  tapField: "Tippe ein Feld an",
  dieLabel: (value, spot) => `Würfel mit ${value}, ${spot}`,
  spots: {
    table: "auf dem Filz",
    kept: "behalten",
    cup: "im Becher",
  },

  /* ---------- Der Block ---------- */
  blockLabel: "Würfelblock",
  fields: ["Einer", "Zweier", "Dreier", "Vierer", "Fünfer", "Sechser", "Dreierpasch", "Viererpasch", "Full House", "Kleine Straße",
    "Große Straße", "Jackpot", "Chance"],
  notes: ["nur 1er", "nur 2er", "nur 3er", "nur 4er", "nur 5er", "nur 6er", "alle Augen", "alle Augen", "25", "30", "40", "5 Gleiche: 50",
    "alle Augen"],
  sumRow: "Summe",
  bonusRow: "Bonus",
  toBonus: n => n < 63 ? `noch ${n} bis Bonus` : "ab 63: +35",
  totalRow: "Gesamt",
  standIn: "Bot vertritt",
  strikeAsk: field => `${field} streichen? Dort steht dann eine 0.`,
  strike: "Streichen",
  jackpotShout: "Jackpot!",
  wrote: (name, points, field) => `${name}: ${many(points, ["Punkt", "Punkte"])}, ${field}`,
  youWrote: (points, field) => `Du: ${many(points, ["Punkt", "Punkte"])}, ${field}`,
  struck: (name, field) => `${name} streicht ${field}`,
  youStruck: field => `Du streichst ${field}`,
  points: n => many(n, ["Punkt", "Punkte"]),

  /* ---------- Die Beraterin Nini ---------- */
  coach: "Nini",
  autoPlay: "Zug spielen",
  autoStop: "Stopp",
  coachBack: "Zurücklegen:",
  endRound: "Runde beenden",
  coachName: "Beraterin Nini",
  coachLoading: "Ich rechne noch …",
  coachStuck: "Mein Rechenschieber klemmt auf diesem Gerät.",
  coachWait: "Hmm, mal sehen …",
  coachStart: "Würfle los!",
  coachGoal: n => `Du landest im Schnitt bei ${n} Punkten.`,
  coachHold: "Halte", // davor vor den kleinen Würfeln
  coachOn: "und würfle weiter!", // danach
  coachNone: "Alles zurück in den Becher!",
  coachStop: (field, points) => `Behalten! ${field}, ${many(points, ["Punkt", "Punkte"])}.`,
  coachTake: (field, points) => `Nimm ${field}, ${many(points, ["Punkt", "Punkte"])}.`,
  coachStrike: field => `Streiche am besten ${field}.`,
  coachElse: "Auch gut:",
  coachElseNone: "alles neu",
  coachCross: "Streichen",
  coachPercent: n => `${n} %`,
  coachAverage: n => `Ø ${n}`,
  coachMinus: n => `−${n}`,
  coachTip: field => `Tipp: ${field}`,
  coachTipStrike: field => `Tipp: ${field} streichen`,
  coachMark: "Tipp",

  /* ---------- Am Ende ---------- */
  again: "Noch einmal",
  toOverview: "Zur Übersicht",
  bonusGot: "mit Bonus",
  bonusMissed: "ohne Bonus",
  whyEnd: "Alle 13 Runden sind gespielt.",

  /* ---------- Spielregeln ---------- */
  serverNote: paragraph`
    Spielt ihr zusammen, vermittelt der öffentliche Server 0.peerjs.com beim Beitreten.
    Er sieht den Lobby-Code und technische Daten wie die IP-Adresse.
    Finden sich eure Geräte nicht gleich, hilft ein Server von Cloudflare, der nur die IP-Adresse sieht.
    Nur wenn ihr „Über Server verbinden“ einschaltet, läuft das Spiel über Server von HiveMQ oder EMQX.
    Namen und Spielstände gehen verschlüsselt von Gerät zu Gerät.
  `,
  licenceNote: paragraph`
    Von therealcrysp, github.com/therealcrysp/html-viewer, lizenziert unter Creative Commons Namensnennung - Nicht
    kommerziell - Weitergabe unter gleichen Bedingungen 4.0 International (CC BY-NC-SA 4.0),
    creativecommons.org/licenses/by-nc-sa/4.0/deed.de.
    Schrift: Comic Relief, SIL Open Font License 1.1.
    Ohne Garantie.
  `,
  guide: {
    how: {
      title: "So geht’s",
      roll: "Du würfelst bis zu dreimal. Tippe an, was du behältst, der Rest kommt wieder in den Becher.",
      back: "Ein behaltener Würfel darf auch später wieder zurück: antippen.",
      keep: "Mit „Behalten“ oder nach dem dritten Wurf trägst du in ein freies Feld ein.",
      win: "Nach 13 Runden gewinnt, wer die meisten Punkte hat.",
      coach: paragraph`
        Die Beraterin Nini rechnet auf möglichst viele Punkte. Prozent sagt, wie oft ein Feld herauskommt,
        Ø, wie viele Punkte es dann im Schnitt sind. Eine Minuszahl heißt: So viele Punkte kostet das im Schnitt bis
        zum Ende. Würfeln bleibt trotzdem Glück.
      `,
    },
    sheet: {
      title: "Der Block",
      bonus: "Ab 63 Punkten in den oberen sechs Feldern gibt es 35 Punkte Bonus.",
      full: "Full House sind drei Gleiche und zwei andere Gleiche.",
      streets: "Die kleine Straße hat vier Zahlen in Folge, die große fünf.",
      jackpot: "Jackpot sind fünf gleiche Würfel und bringt 50 Punkte.",
      strike: "Passt nichts, trägst du irgendwo eine 0 ein. Das Feld ist dann gestrichen.",
    },
    multi: {
      title: "Zusammen spielen",
      turn: "Reihum würfelt jeder am eigenen Handy, alle sehen den Block.",
      watch: "Man sieht den anderen beim Würfeln zu. Nini schaltet jeder für sich ein.",
      away: "Wer 40 Sekunden weg ist oder 90 Sekunden nichts tut, wird von einem Bot vertreten, bis er wieder selbst etwas tut.",
    },
  },
});
(T.reasons ||= {}).running = "Diese Partie läuft schon. Versuch es danach noch einmal.";
