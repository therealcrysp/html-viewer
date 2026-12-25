"use strict";
/* Deutsch: Texte des HTML-Öffners. Dieselben Schlüssel stehen in ru.js. */
Object.assign(T, {
  title: "HTML-Öffner", and: "und", language: "Sprache", current: "ausgewählt",
  standards: {wortgarten: {title: "Wortgarten", text: "Allein oder zusammen Wörter verbinden"}, sternreise: {title: "Sternreise", text: "Level für Level oder im Wettrennen Steine tauschen"}},
  /* Startseite */
  apps: "Apps", aboutTitle: "Wofür ist diese App?", edit: "Bearbeiten", done: "Fertig", add: "Hinzufügen", pickHtml: "HTML-Datei auswählen", emptyTitle: "Öffne deine erste App", emptyText: "Wähle eine HTML-Datei aus. Sie erscheint danach hier als App.", pickFile: "Datei auswählen", addStandard: "Standardapp hinzufügen",
  privacy: "Datenschutz und Hinweise",
  privacy1: "Die HTML-Dateien, die du hier auswählst, lädt diese Seite nicht hoch. Sie und die Daten der Apps werden nur in diesem Browser gespeichert. Safari kann sie löschen, wenn du die Seite länger nicht besuchst. Behalte deshalb immer das Original.",
  privacy2: 'Die Seite selbst liegt bei GitHub Pages. Beim Aufruf kann GitHub technische Zugriffsdaten wie deine IP-Adresse verarbeiten. Mehr dazu steht in der <a href="https://docs.github.com/de/site-policy/privacy-policies/github-general-privacy-statement" target="_blank" rel="noopener">Datenschutzerklärung von GitHub</a>.',
  privacy3: "Öffne nur Dateien, denen du vertraust, und gib in fremden Apps nichts Persönliches ein.",
  privacy4: "Standardapps kommen von dieser Seite. Sie laden keine Daten von dir hoch, Spielstände und Einstellungen bleiben in diesem Browser. Eine Ausnahme betrifft nur den Verbindungsaufbau: Spielst du in Wortgarten oder Sternreise mit anderen zusammen, sieht der öffentliche Server 0.peerjs.com den Lobby-Code und technische Daten wie deine IP-Adresse. Namen, Spielzüge und Punkte gehen direkt an die Geräte deiner Mitspieler.",
  privacy5: "Gehören Bilder, CSS oder Skripte als eigene Dateien dazu? Dann wähle alle zusammen aus.",
  privacy6: '<a href="https://github.com/therealcrysp/html-viewer" target="_blank" rel="noopener">HTML-Öffner</a> und Standardapps von therealcrysp sind lizenziert unter <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/deed.de" target="_blank" rel="noopener">Creative Commons Namensnennung - Nicht kommerziell - Weitergabe unter gleichen Bedingungen 4.0 International</a>, ohne Garantie. Ausnahmen und Einzelheiten stehen in der <a href="https://github.com/therealcrysp/html-viewer/blob/main/LIZENZ.md" target="_blank" rel="noopener">Lizenzübersicht</a>. Deine eigenen Dateien sind davon nicht betroffen.',
  /* Menü am Griff */
  handle: "Menü: alle Apps, neu laden", allApps: "Alle Apps", reload: "Neu laden", allowNet: "Internet erlauben", netStandard: "Internet nur zum Spielen mit anderen", netList: list => `Internet: ${list.join(", ")}`, netNone: "Kein Zugriff aufs Internet", peer: "Andere Geräte, direkt verbunden",
  greeting: "Über den Griff am Rand kommst du zurück zu allen Apps. Du kannst ihn verschieben.",
  /* Fenster einer App */
  name: "Name", emoji: "Emoji als Symbol (optional)", cancel: "Abbrechen", save: "Sichern", resetNet: "Internetfreigaben zurücksetzen", newVersion: "Neue Version auswählen", deleteApp: "App löschen", removeApp: "App entfernen", deleteAll: "Mit allen App-Daten löschen?", removeAll: "Mit allen App-Daten entfernen?",
  standardApp: "Standardapp", openedAt: date => `zuletzt geöffnet am ${date}`, neverOpened: "noch nicht geöffnet",
  /* Wofür ist diese App */
  aboutText: "Hier startest du kleine eigene HTML-Programme, die du mit einer KI entwickelt hast, zum Beispiel Spiele, Listen oder Rechner. Sie liegen wie Apps auf dieser Seite.",
  step1: "Kopiere den Text unten in deine KI und ergänze am Ende deine Idee.", step2: "Speichere die fertige HTML-Datei auf deinem Gerät.", step3: "Füge sie hier als App hinzu.", promptTitle: "Text für die KI",
  prompt: "Erstelle eine kleine App als eine einzige HTML-Datei. CSS und JavaScript stehen direkt in dieser Datei, ohne externe Dateien oder Bibliotheken. Die App soll ohne Internet funktionieren und sich auf dem Smartphone gut mit dem Finger bedienen lassen. Speichere Daten nur mit localStorage. Gib mir die vollständige Datei zum Herunterladen.\n\nDas soll die App können: ",
  copy: "Text kopieren", copied: "Kopiert", copyYourself: "Text ist markiert, bitte selbst kopieren", close: "Schließen",
  /* Hinzufügen */
  addApp: "App hinzufügen", ownFile: "Eigene Datei auswählen", standardApps: "Standardapps", alreadyAdded: "Schon hinzugefügt", takesOver: "Aktualisiert deine vorhandene App, ihre Daten bleiben", loading: "Wird geladen …", loadFailed: name => `„${name}“ konnte nicht geladen werden. Prüfe deine Internetverbindung.`,
  sameName: name => `„${name}“ hat denselben Dateinamen`, sameText: "Ersetze sie nur, wenn die Datei eine neue Version derselben App ist. Sie erhält dann Zugriff auf alle gespeicherten Daten der App, auch auf Zugangsschlüssel, und behält ihre Internetfreigaben.", addNew: "Als neue App hinzufügen", replace: "Bestehende App ersetzen",
  /* Rückfragen */
  no: "Nicht erlauben", yes: "Erlauben", netTitle: "Ins Internet lassen?", netText: name => `„${name}“ möchte diese Adressen erreichen und kann dorthin alles schicken, was du in der App eingibst. Erlaube es nur, wenn du der Datei vertraust. Danach startet die App neu.`, keepOut: "Gesperrt lassen", netNotSaved: "Die Auswahl gilt nur bis zum Schließen, sie konnte nicht gespeichert werden.",
  openLink: host => `${host} öffnen?`, mail: "E-Mail schreiben?", call: "Anrufen?", sms: "Nachricht schreiben?", linkText: name => `Das möchte „${name}“. Die Adresse kann Angaben aus der App enthalten.`, chars: n => `(${n} Zeichen)`, open: "Öffnen",
  file: "Datei", saveTitle: "Datei sichern?", saveText: name => `„${name}“ möchte diese Datei auf deinem Gerät ablegen.`, kb: "KB", mb: "MB",
  pasteTitle: "Zwischenablage lesen?", pasteText: name => `„${name}“ möchte lesen, was du zuletzt kopiert hast. Das kann auch ein Passwort sein.`, geoTitle: "Standort verwenden?", geoText: name => `„${name}“ möchte wissen, wo du bist. Die Erlaubnis gilt, bis du die App schließt.`,
  /* Meldungen */
  notPicked: list => `Nicht mit ausgewählt: ${list.slice(0, 4).join(", ")}${list.length > 4 ? ` und ${list.length - 4} mehr` : ""}`, notPickedOne: name => `„${name}“ wurde nicht mit ausgewählt.`, looping: name => `„${name}“ hat sich ständig neu geladen und wurde geschlossen.`, openNotSaved: "Die App ist geöffnet, konnte aber nicht für später gespeichert werden.",
  notHtml: "Das ist keine HTML-Datei.", cannotOpen: "Die Datei konnte nicht geöffnet werden.", cannotRead: (name, why) => `„${name}“ konnte nicht gelesen werden: ${why}`, appFailed: "Die App konnte nicht geöffnet werden.", notSaved: "Die Änderung konnte nicht gespeichert werden.", deleteFailed: "Löschen fehlgeschlagen.", dataNotSaved: "Die Daten der App konnten nicht gespeichert werden.",
  unexpected: why => `Unerwarteter Fehler: ${why}`, backAgain: "Noch einmal zurück, um die App zu schließen.", full: "Der Speicher der App ist voll.", denied: "Nicht erlaubt."
});
