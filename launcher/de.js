"use strict";
/* TEXTE DES APP-LAUNCHERS, DEUTSCH

   SO ÄNDERST DU EINEN TEXT
   1. Ändere nur, was zwischen "…" oder zwischen `…` steht. Davor steht der Name des Eintrags, der bleibt.
   2. Das Komma am Ende muss bleiben. Für Anführungszeichen im Text nimm „…“, nie "…".
   3. ${…} füllt die App selbst aus, zum Beispiel mit einer Zahl. Verschieben geht, ändern nicht.
   4. <b>…</b> ist fett, \n eine neue Zeile. Andere Angaben in < > bitte stehen lassen.

   paragraph`…` ist ein langer Text. Zeilen darfst du dort umbrechen, wie du willst, angezeigt wird er am Stück.
   many(n, ["Punkt", "Punkte"]) wählt Einzahl oder Mehrzahl: 1 Punkt, 2 Punkte. n ist immer eine Zahl.
   In ru.js stehen dieselben Einträge in derselben Reihenfolge, mit dem deutschen Text daneben.
*/
Object.assign(T, {
  title: "App-Launcher",
  and: "und",
  language: "Sprache",

  // Namen und Beschreibung der mitgelieferten Apps
  standards: {
    wortgarten: {
      title: "Wortgarten",
      text: "Verbinde Buchstaben und lass Gärten blühen",
    },

    sternreise: {
      title: "Sternreise",
      text: "Tausche Steine und reise von Planet zu Planet",
    },

    blitzbirne: {
      title: "Blitzbirne",
      text: "Das Partyspiel: verrückte Minispiele um die Wette",
    },

    quatschkopf: {
      title: "Quatschkopf",
      text: "Das Kartenspiel als Gruppenchat",
    },

    wuerfeln: {
      title: "Würfeln",
      text: "Der Würfelklassiker mit echtem Block",
    },

    rauswurf: {
      title: "Rauswurf",
      text: "Würfeln, laufen, rauswerfen",
    },

    umdieecke: {
      title: "Um die Ecke",
      text: "Restaurants, Cafés und Imbisse zu Fuß finden",
    },
  },

  /* ---------- Startseite ---------- */
  apps: "Apps",
  aboutTitle: "Wofür ist diese App?",
  edit: "Bearbeiten",
  done: "Fertig",
  add: "Hinzufügen",
  pickHtml: "HTML-Datei auswählen",
  emptyTitle: "Worauf hast du Lust?",
  emptyText: "Tippe auf eine App, dann geht es los.",
  moreGames: "Weitere Apps",
  hide: "Ausblenden",
  isNew: "Neu oder aktualisiert", // Vorgelesen, wenn vor dem Namen ein blauer Punkt steht

  // Hinweis zum Installieren. Der eine steht auf dem iPhone, der andere auf Android und am Computer
  tipTitle: "Hol dir das Symbol auf den Startbildschirm",

  tipShare: icon => paragraph`
    Tippe auf ${icon} <b>Teilen</b> (siehst du es nicht, erst auf <b>•••</b>) und dann auf
    <b>Zum Home-Bildschirm</b>.
    Mach es am besten vor dem ersten Spiel, denn Spielstände aus dem Browser kommen nicht mit.
  `,

  tipInstall: "Dann startet der App-Launcher im Vollbild, wie jede andere App.",
  install: "Installieren",

  /* ---------- Datenschutz und Hinweise ---------- */
  privacy: "Datenschutz und Hinweise",

  privacy1: paragraph`
    Die HTML-Dateien, die du hier auswählst, lädt diese Seite nicht hoch.
    Sie und die Daten der Apps werden nur in diesem Browser gespeichert.
    Safari kann sie löschen, wenn du die Seite länger nicht besuchst.
    Behalte deshalb immer das Original.
  `,

  privacy2: paragraph`
    Die Seite selbst liegt bei GitHub Pages.
    Beim Aufruf kann GitHub technische Zugriffsdaten wie deine IP-Adresse verarbeiten.
    Mehr dazu steht in der <a
    href="https://docs.github.com/de/site-policy/privacy-policies/github-general-privacy-statement"
    target="_blank" rel="noopener">Datenschutzerklärung von GitHub</a>.
  `,

  privacy3: "Öffne nur Dateien, denen du vertraust, und gib in fremden Apps nichts Persönliches ein.",

  privacy4: paragraph`
    Die mitgelieferten Spiele kommen von dieser Seite.
    Sie laden keine Daten von dir hoch, Spielstände und Einstellungen bleiben in diesem Browser.
    Eine Ausnahme betrifft nur das Verbinden: Spielst du mit anderen zusammen, sieht der öffentliche
    Server 0.peerjs.com den Lobby-Code und technische Daten wie deine IP-Adresse.
    Finden sich eure Geräte nicht gleich, hilft ein Server von Cloudflare, der nur die IP-Adresse sieht.
    Nur wenn du im Spiel „Über Server verbinden“ einschaltest, läuft es über Server von HiveMQ oder EMQX.
    Namen, Spielzüge und Punkte gehen verschlüsselt an die Geräte deiner Mitspieler.
    „Um die Ecke“ fragt nur Dienste, die du dort in den Einstellungen einschaltest. Was an wen geht, steht daneben.
  `,

  privacy5: "Gehören Bilder, CSS oder Skripte als eigene Dateien dazu? Dann wähle alle zusammen aus.",

  privacy6: paragraph`
    <a href="https://github.com/therealcrysp/html-viewer" target="_blank" rel="noopener">App-Launcher</a> und
    Spiele von therealcrysp sind lizenziert unter <a
    href="https://creativecommons.org/licenses/by-nc-sa/4.0/deed.de" target="_blank" rel="noopener">Creative
    Commons Namensnennung - Nicht kommerziell - Weitergabe unter gleichen Bedingungen 4.0 International</a>, ohne
    Garantie.
    Ausnahmen und Einzelheiten stehen in der <a
    href="https://github.com/therealcrysp/html-viewer/blob/main/LIZENZ.md" target="_blank"
    rel="noopener">Lizenzübersicht</a>.
    Deine eigenen Dateien sind davon nicht betroffen.
  `,

  /* ---------- Menü am Griff ---------- */
  handle: "Menü: alle Apps, neu laden",
  allApps: "Alle Apps",
  reload: "Neu laden",
  allowNet: "Internet erlauben",
  netStandard: "Internet nur zum Spielen mit anderen",
  netChosen: "Internet nur für Dienste, die du in der App einschaltest",
  netList: list => `Internet: ${list.join(", ")}`,
  netNone: "Kein Zugriff aufs Internet",
  peer: "Andere Geräte, direkt verbunden",
  greeting: "Über den Griff am Rand kommst du zurück zu allen Apps. Du kannst ihn verschieben.",

  /* ---------- Fenster einer App ---------- */
  name: "Name",
  emoji: "Emoji als Symbol (optional)",
  cancel: "Abbrechen",
  save: "Sichern",
  resetNet: "Internetfreigaben zurücksetzen",
  newVersion: "Neue Version auswählen",
  deleteApp: "App löschen",
  removeApp: "App entfernen",
  deleteAll: "Mit allen App-Daten löschen?",
  removeAll: "Mit allen App-Daten entfernen?",
  standardApp: version => `Version ${version}`,
  openedAt: date => `zuletzt geöffnet am ${date}`,
  neverOpened: "noch nicht geöffnet",

  /* ---------- Wofür ist diese App ---------- */
  aboutText: paragraph`
    Hier findest du fünf Spiele für zwischendurch, allein oder zusammen mit anderen, und eine App für Lokale in der Nähe.
    Außerdem kannst du eigene kleine Programme hinzufügen, zum Beispiel ein Spiel, eine Liste oder einen Rechner.
    Sie liegen dann wie Apps auf dieser Seite.
  `,

  ownTitle: "So baust du eine eigene App",

  step1: "Kopiere den Text unten in deine KI und ergänze am Ende deine Idee.",
  step2: "Speichere die fertige HTML-Datei auf deinem Gerät.",
  step3: "Füge sie hier als App hinzu.",
  promptTitle: "Text für die KI",

  // Eine leere Zeile ergibt hier einen Absatz
  prompt: paragraph`
    Erstelle eine kleine App als eine einzige HTML-Datei.
    CSS und JavaScript stehen direkt in dieser Datei, ohne externe Dateien oder Bibliotheken.
    Die App soll ohne Internet funktionieren und sich auf dem Smartphone gut mit dem Finger bedienen lassen.
    Speichere Daten nur mit localStorage.
    Gib mir die vollständige Datei zum Herunterladen.

    Das soll die App können:
  `,

  copy: "Text kopieren",
  copied: "Kopiert",
  copyYourself: "Text ist markiert, bitte selbst kopieren",
  close: "Schließen",

  /* ---------- Hinzufügen ---------- */
  addApp: "App hinzufügen",
  ownFile: "Eigene HTML-Datei öffnen",
  ownHow: "Eigene App bauen, so geht’s",
  takesOver: "Aktualisiert deine vorhandene App, ihre Daten bleiben",
  loading: "Wird geladen …",
  updating: name => `„${name}“ wird aktualisiert …`,
  loadFailed: name => `„${name}“ konnte nicht geladen werden. Prüfe deine Internetverbindung.`,
  sameName: name => `„${name}“ hat denselben Dateinamen`,

  sameText: paragraph`
    Ersetze sie nur, wenn die Datei eine neue Version derselben App ist.
    Sie erhält dann Zugriff auf alle gespeicherten Daten der App, auch auf Zugangsschlüssel, und behält ihre
    Internetfreigaben.
  `,

  addNew: "Als neue App hinzufügen",
  replace: "Bestehende App ersetzen",

  /* ---------- Rückfragen, bevor eine App etwas darf ---------- */
  no: "Nicht erlauben",
  yes: "Erlauben",
  netTitle: "Ins Internet lassen?",

  netText: name => paragraph`
    „${name}“ möchte diese Adressen erreichen und kann dorthin alles schicken, was du in der App eingibst.
    Erlaube es nur, wenn du der Datei vertraust.
  `,

  keepOut: "Gesperrt lassen",
  restartTitle: "App neu starten?",

  restartText: name => paragraph`
    „${name}“ kann die Adressen erst nach einem Neustart erreichen.
    Was du in der App noch nicht gespeichert hast, geht dabei verloren.
    Du kannst sie auch später neu starten, im Menü am Griff mit „Neu laden“.
  `,

  later: "Später",
  restart: "Neu starten",
  netNotSaved: "Die Auswahl gilt nur bis zum Schließen, sie konnte nicht gespeichert werden.",
  openLink: host => `${host} öffnen?`,
  mail: "E-Mail schreiben?",
  call: "Anrufen?",
  sms: "Nachricht schreiben?",
  linkText: name => `Das möchte „${name}“. Die Adresse kann Angaben aus der App enthalten.`,
  chars: n => `(${n} Zeichen)`, // gekürzte Adresse
  open: "Öffnen",
  file: "Datei", // Name, falls eine Datei keinen hat
  saveTitle: "Datei sichern?",
  saveText: name => `„${name}“ möchte diese Datei auf deinem Gerät ablegen.`,
  kb: "KB", // Dateigröße
  mb: "MB", // Dateigröße
  pasteTitle: "Zwischenablage lesen?",
  pasteText: name => `„${name}“ möchte lesen, was du zuletzt kopiert hast. Das kann auch ein Passwort sein.`,
  geoTitle: "Standort verwenden?",
  geoText: name => `„${name}“ möchte wissen, wo du bist. Die Erlaubnis gilt, bis du die App schließt.`,

  /* ---------- Kurze Meldungen ---------- */
  notPicked: list =>
    `Nicht mit ausgewählt: ${list.slice(0, 4).join(", ")}${list.length > 4 ? ` und ${list.length - 4} mehr` : ""}`,
  notPickedOne: name => `„${name}“ wurde nicht mit ausgewählt.`,
  looping: name => `„${name}“ hat sich ständig neu geladen und wurde geschlossen.`,
  openNotSaved: "Die App ist geöffnet, konnte aber nicht für später gespeichert werden.",
  notHtml: "Das ist keine HTML-Datei.",
  cannotOpen: "Die Datei konnte nicht geöffnet werden.",
  cannotRead: (name, why) => `„${name}“ konnte nicht gelesen werden: ${why}`,
  appFailed: "Die App konnte nicht geöffnet werden.",
  notSaved: "Die Änderung konnte nicht gespeichert werden.",
  deleteFailed: "Löschen fehlgeschlagen.",
  dataNotSaved: "Die Daten der App konnten nicht gespeichert werden.",
  unexpected: why => `Unerwarteter Fehler: ${why}`,
  backAgain: "Noch einmal zurück, um die App zu schließen.",
  full: "Der Speicher der App ist voll.", // Meldung für die geöffnete App
  denied: "Nicht erlaubt.", // Meldung für die geöffnete App
});
