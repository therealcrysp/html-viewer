"use strict";
/* TEXTE VON RAUSWURF, DEUTSCH

   SO ÄNDERST DU EINEN TEXT
   1. Ändere nur, was zwischen "…" oder zwischen `…` steht. Davor steht der Name des Eintrags, der bleibt.
   2. Das Komma am Ende muss bleiben. Für Anführungszeichen im Text nimm „…“, nie "…".
   3. ${…} füllt die App selbst aus, zum Beispiel mit einer Zahl. Verschieben geht, ändern nicht.
   4. <b>…</b> ist fett, \n eine neue Zeile. Andere Angaben in < > bitte stehen lassen.

   paragraph`…` ist ein langer Text. Zeilen darfst du dort umbrechen, wie du willst, angezeigt wird er am Stück.
   many(n, ["Punkt", "Punkte"]) wählt Einzahl oder Mehrzahl: 1 Punkt, 2 Punkte. n ist immer eine Zahl.
   Dieses Spiel gibt es nur auf Deutsch.

   Danach die version um eins erhöhen, sonst behalten schon hinzugefügte Apps den alten Text:
   in index.html bei STANDARD und in rauswurf/angaben.js, beide Male dieselbe Zahl.
*/
const withBots = n => n ? `, dazu ${many(n, ["Bot", "Bots"])}` : "";
Object.assign(T, {
  title: "Rauswurf",
  logo: "RAUSWURF", // Schriftzug aus Steinen

  /* ---------- Startseite ---------- */
  solo: "Allein",
  soloNote: "Gegen Rasante Rita und andere Profis.",
  soloOpen: round => `Deine Partie wartet in Zug ${round}.`,
  race: "Zusammen",
  raceNote: "Für 2 bis 4 Personen, alle am eigenen Handy.",
  guest: "Mitspieler",
  youGuest: "Du spielst mit",
  stalls: "Am Tisch", // Überschrift über den Mitspielern

  // Diese Texte stehen auch in den anderen Spielen. Hier geht es um eine Partie statt um ein Rennen.
  running: "Deine Partie läuft noch",
  dropRace: "Partie verwerfen",
  yourPet: "Dein Tier",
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

  // Figuren und Farben
  yourColor: "Deine Farbe",
  colors: ["Rot", "Blau", "Gelb", "Grün"],
  pets: {
    papagei: "Papagei",
    krabbe: "Krabbe",
    schildkroete: "Schildkröte",
  },
  bots: {
    rita: "Rasante Rita",
    siggi: "Schubs-Siggi",
    hanne: "Hüpf-Hanne",
    kalle: "Kalle Kegel",
  },

  /* ---------- Einstellungen und Allein ---------- */
  botsLabel: "Bots als Gegner",
  ruleLabel: "Regeln",
  classic: "Klassisch",
  russian: "Russisch",
  summary: game => `${game.rule === "russian" ? T.russian : T.classic}: Jede Person hat vier Steine${withBots(game.bots)}.`,
  botsNote: "Mit mehr Gegnern dauert eine Partie länger.",
  newGame: "Neue Partie",
  dropOld: "Neue Partie beginnen? Die offene Partie ist dann weg.",
  goOn: "Weiterspielen",
  openName: "Offene Partie",
  openNote: (rule, n) => `${rule}, Zug ${n}`,

  /* ---------- Im Spiel ---------- */
  yourTurn: "Du bist dran",
  turnOf: name => `${name} ist dran`,
  over: "Die Partie ist aus",
  inGoal: n => `${n} im Ziel`,
  inGoalHeld: (n, held) => `${n} im Ziel, ${held} gefangen`,
  rollDie: "Würfeln",
  rollLeft: left => `Würfeln (noch ${left})`,
  tapPawn: "Tippe einen Stein an.",
  onlyMove: "Nur ein Zug ist möglich.",
  noMove: (name, mine) => mine ? "Du kannst nicht ziehen." : `${name} kann nicht ziehen.`,
  again6: (name, mine) => mine ? "Sechs! Noch einmal." : `Sechs! ${name} darf noch einmal.`,
  thinking: name => `${name} überlegt …`,
  rolling: (name, mine) => mine ? "Der Würfel rollt …" : `${name} würfelt …`,
  walking: (name, mine) => mine ? "Du ziehst …" : `${name} zieht …`,
  moved: (name, mine) => mine ? "Du hast gezogen." : `${name} hat gezogen.`,
  kicked: (by, victim) => `${by} wirft ${victim} raus!`,
  youKicked: victim => `Du wirfst ${victim} raus!`,
  kickedYou: by => `${by} wirft dich raus!`,
  captured: (by, victim) => `${by} nimmt ${victim} gefangen!`,
  youCaptured: victim => `Du nimmst ${victim} gefangen!`,
  capturedYou: by => `${by} nimmt dich gefangen!`,
  brawl: ["Zack!", "Peng!", "Autsch!"],
  bought: (name, mine) => mine ? "Du hast einen Stein freigekauft." : `${name} kauft einen Stein frei.`,
  skipBuy: "Verzichten",
  openThrow: "Anfangswurf",
  eyeThrown: (name, value, mine) => mine ? `Du wirfst eine ${value}.` : `${name} wirft eine ${value}.`,
  tie: "Gleichstand, noch einmal.",
  starts: (name, mine) => mine ? "Du fängst an." : `${name} fängt an.`,
  giftYou: "Du bekommst die Sechs. Nutze sie!",
  giftOther: name => `${name} bekommt die Sechs.`,
  giftLost: (name, mine) => mine ? "Du kannst die Sechs nicht nutzen." : `${name} kann die Sechs nicht nutzen.`,
  buyOrSkip: "Freikaufen oder verzichten?",
  openHit: "Schlag offen: Er gilt, wenn du anders weiterziehst.",
  pickTwo: "Stein antippen, Würfel per Tipp wechseln.",
  dieLost: "Ein Würfel verfällt. Tippe einen Stein an.",
  dieLabel: value => `Würfel mit ${value}`,
  dieUsed: value => `Würfel mit ${value}, genutzt`,
  dieWaiting: "Würfel, noch nicht geworfen",
  dieRolling: "Der Würfel rollt",
  pawnLabel: (name, where) => `Stein von ${name}, ${where}`,
  atHome: "im Haus",
  heldBy: name => `gefangen bei ${name}`,
  onWay: n => `auf Feld ${n}`,
  atGoalField: n => `im Ziel auf Platz ${n}`,
  standIn: "Bot vertritt",
  botPlays: "Ein Bot spielt für dich. Tippe zum Übernehmen.",
  endRound: "Runde beenden",

  /* ---------- Am Ende ---------- */
  again: "Noch einmal",
  toOverview: "Zur Übersicht",
  whyEnd: "Alle vier Steine sind im Ziel.",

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
      roll: "Du würfelst und ziehst mit einem deiner vier Steine so viele Felder weiter. Tippe den Stein an.",
      move: "Auf dem Rundweg darfst du andere überspringen. Geht nur ein Zug, läuft er von selbst.",
      six: "Nach einer 6 bist du noch einmal dran.",
      kick: "Landest du auf einem fremden Stein, muss er zurück ins Haus. Schlagen musst du nicht.",
    },
    house: {
      title: "Haus und Start",
      out: "Nur mit einer 6 kommt ein Stein aus dem Haus. Hast du eine 6 und noch Steine im Haus, musst du einen holen.",
      clear: "Warten noch Steine im Haus, muss dein Stein das Startfeld so bald wie möglich räumen.",
      three: "Ist kein Stein unterwegs und die Steine im Ziel sind aufgerückt, hast du drei Würfe für eine 6.",
    },
    russian: {
      title: "Russisch",
      open: "Am Anfang wirft jeder einen Würfel, die höchste Zahl beginnt. Bei Gleichstand werfen nur die Höchsten noch einmal.",
      dice: "Du wirfst zwei Würfel, je Zug nur einmal. Auch nach Sechs oder Pasch gibt es keinen weiteren Wurf.",
      each: "Jeder Würfel zählt einzeln, für denselben oder zwei Steine. Nutze so viele wie möglich.",
      out: "Aus dem Haus geht es nur mit einer einzelnen Sechs. Du musst keinen Stein holen.",
      catch: "Triffst du einen fremden Stein, nimmst du ihn gefangen. Schlagen musst du nicht.",
      through: "Ziehst du mit einem Stein beide Würfel, schlägst du nur auf dem letzten Feld, wie mit der Summe.",
      buy: "Eine Sechs kauft einen Gefangenen frei. Der Fänger bekommt diese Sechs und nutzt sie sofort.",
      may: "Freikaufen ist freiwillig. Geht nichts anderes, darfst du verzichten.",
      win: "Wer den vierten Stein ins Ziel bringt, gewinnt sofort, auch mit der Sechs im fremden Zug.",
    },
    goal: {
      title: "Ziel",
      exact: "Nach einer Runde geht es in die vier Zielfelder. Die Zahl muss passen.",
      jump: "Im Ziel wird nicht übersprungen.",
      win: "Wer zuerst alle vier Steine im Ziel hat, gewinnt.",
    },
    multi: {
      title: "Zusammen spielen",
      turn: "Reihum würfelt jeder am eigenen Handy, alle sehen dasselbe Brett.",
      watch: "Die eigene Farbe liegt bei jedem unten links.",
      away: "Wer 40 Sekunden weg ist oder 90 Sekunden nichts tut, wird von einem Bot vertreten, bis er wieder selbst etwas tut.",
    },
  },
});
(T.reasons ||= {}).running = "Diese Partie läuft schon. Versuch es danach noch einmal.";
