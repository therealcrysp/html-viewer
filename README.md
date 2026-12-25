# App-Launcher

Macht aus lokalen HTML-Dateien (`.html`, `.htm`, `.htmltoapp`) Apps auf einer eigenen Startseite, auch in Safari auf dem iPhone und in Chrome auf Android:
https://therealcrysp.github.io/html-viewer/

Bis Dezember 2026 hieß die Seite HTML-Öffner. Adresse und Speicherplätze heißen weiter so, damit nichts verloren geht.

Die Seite lädt ausgewählte Dateien nicht hoch. Eine geöffnete App füllt den ganzen Bildschirm. Ein schmaler, verschiebbarer Griff am Rand führt zurück zu allen Apps und lädt neu.

Oben rechts zeigt eine Flagge die Sprache. Dahinter lassen sich Deutsch und Russisch wählen, für den Launcher und die mitgelieferten Apps. Die Wahl bleibt im Browser gespeichert, beim ersten Besuch gilt die Sprache des Geräts.

## Mitgelieferte Apps

- **Wortgarten** (`wortgarten/`): Wörter aus Buchstabensteinen ziehen. Solo zieht eine Wolke durch eine Gartenlandschaft von Garten zu Garten: Ein Generator baut die Level aus einer Startzahl und der Stufe, aus gezeichneten Bauplänen und eigenen Formen, mit Eis, Samen, Unkraut, eingefrorenen Buchstaben, trockener Erde, Wurzeln mit Ranken, Raupen und Frostwichteln und mit dreizehn Arten von Aufgaben. Dazwischen liegen Rätsel: Keine neuen Buchstaben fallen nach, und mit ein bis drei Wörtern muss alles gelöst sein. Lösung und Hilfen sind nie rückwärts zu lesen, gelten lassen die Regeln solche Wörter trotzdem. Jedes Wort kostet einen Tropfen, Tau auf einem Buchstaben bringt drei zurück, Wörter ab sieben Buchstaben sind frei. Zu mindestens einem gesuchten Buchstaben liegt immer ein Wort im Feld, der letzte leuchtet auf. Die Schwierigkeit ist eine Sinuswelle, die immer weiter steigt: Jedes fünfte Level ist schwer, jedes zehnte sehr schwer, danach fällt sie wieder ab. Gespeichert werden nur die Stufe und das laufende Level. Ist ein Level geschafft, werden übrige Tropfen zu zufälligen Extras, und alles zündet. Je 100 Punkte gibt es eine Goldmünze, im freien Spiel je 200, im Shop tauscht man sie gegen Extras, die man an die Stelle eines Buchstabens setzt, oder gegen eine Lupe, die das längste und beste Wort zieht. Echtes Geld kommt nirgends vor. Dazu gibt es das freie Spiel ohne Level, mit mehr langen Wörtern und vielen Kettenreaktionen. Beim Verbinden fliegt etwas zur Jahreszeit: Blüten, Schmetterlinge, Ahornblätter oder Schneeflocken. Auf Russisch fallen russische Buchstaben mit eigenen Werten und eigenem Wortschatz: Alltagswörter wie im Deutschen und was Russischsprachige in Deutschland täglich brauchen. Ё zählt als Е.
- **Sternreise** (`sternreise/`): Nachbarsteine tauschen, bis drei gleiche in einer Linie oder vier im Quadrat liegen. Sechs Formen (Quadrat, Vierer, L, T, Fünfer, Plus) hinterlassen je ein eigenes Extra. Solo führt ein Weg von Level zu Level: Ein Generator baut sie aus einer Startzahl und der Stufe, aus gezeichneten Bauplänen und eigenen Formen, mit Blöcken, Schleim, Kapseln, Sternenstaub, eingefrorenen Steinen, Generatoren mit Kraftfeld, Wurmlöchern, Prismen, sinkendem Magma und springenden Frostlingen. Dazwischen liegen Rätsel: Keine Steine fallen nach, und mit ein bis drei Zügen muss alles gelöst sein. Jeder Zug kostet einen Treibstoff, ein Stein mit Energie bringt drei zurück. Die Schwierigkeit ist eine Sinuswelle, die immer weiter steigt: Jedes fünfte Level ist schwer, jedes zehnte sehr schwer, danach fällt sie wieder ab. Gespeichert werden nur die Stufe und das laufende Level. Ist ein Level geschafft, wird übriger Treibstoff zu zufälligen Extras, und alles zündet. Im freien Spiel ohne Level gibt es mehr Kettenreaktionen als in den Leveln. Je 100 Punkte gibt es eine Goldmünze, im freien Spiel je 200, im Shop tauscht man sie gegen Extras, die man an die Stelle eines Steins setzt. Echtes Geld kommt nirgends vor. Fünf Welten zur Auswahl, Töne lassen sich abschalten.

Bis Fassung 18 und 6 hießen die Spiele Wortregen und Steinrennen. Die Speicherplätze heißen weiter so, damit niemand seinen Spielstand verliert, und die alten Adressen leiten weiter.

Beide gibt es allein oder als Wettrennen für 2 bis 6 Personen im selben WLAN oder Hotspot. Kommt in einem Level etwas zum ersten Mal vor, zeigt davor ein kleines Feld von 4 × 4 in einer Schleife, wie es funktioniert. Das lässt sich überspringen und in den Regeln jederzeit noch einmal ansehen. Vor jedem Rennen machen sich alle bereit, erst dann kann der Spielleiter es starten. Die Spiele lassen sich auf der leeren Startseite oder über das Plus als Standardapp hinzufügen. Allein laufen sie danach ohne Internet. Das Spielen mit anderen braucht es nur zum Verbinden. Zusammen spielen können nur gleiche Fassungen, in Wortgarten auch nur gleiche Sprachen. Standardapps dürfen keine Nutzerdaten hochladen und keine personenbezogenen Daten enthalten. Einzige Ausnahme ist das Spielen mit anderen: Beim Verbinden vermittelt `0.peerjs.com` und sieht Lobby-Code und technische Verbindungsdaten wie die IP-Adresse, aber keine Namen, Spielzüge oder Punkte. Alle Dateien werden nur gelesen. Einstellungen und Spielstände bleiben im Browser, auf dem Server landet nichts.

## Aufbau

- `index.html` und `launcher/`: der Launcher und seine Texte in jeder Sprache
- `gemeinsam/`: was beide Spiele brauchen, darunter Sprachwahl (`sprache.js`), Verbindung, die Vorführung neuer Elemente (`vorfuehrung.js`) und gemeinsame Texte
- `wortgarten/` und `sternreise/`: je Spiel eine Startseite, Stil, Regeln, Level, Anzeige und Töne in eigenen Dateien, Texte in `sprache/`. Die Wörter liegen in `wortgarten/woerter/`, gezeichnete Level in `bauplaene.js`, die kleinen Felder der Vorführungen in `vorfuehrung.js`

### Texte und Wörter ändern

- Texte: `launcher/`, `gemeinsam/sprache/`, `wortgarten/sprache/` und `sternreise/sprache/`, jeweils `de.js` und `ru.js`. Jeder Eintrag steht in einer eigenen Zeile und in beiden Sprachen in derselben Reihenfolge. In `ru.js` steht der deutsche Text daneben. Oben in jeder Datei steht, was man ändern darf.
- Wörter: `wortgarten/woerter/de.js` und `ru.js` enthalten die Wörter, die im Feld versteckt werden, getrennt nach leicht, mittel und schwer. Man kann sie von Hand ergänzen oder löschen. Alle übrigen gültigen Wörter stehen gepackt in `de-alle.js` und `ru-alle.js`.
- Danach die `version` erhöhen, wie im nächsten Absatz beschrieben. Bei Texten in `gemeinsam/` gilt das für beide Spiele, bei Texten des Launchers ist es nicht nötig.

### Level zeichnen

`wortgarten/bauplaene.js` und `sternreise/bauplaene.js` enthalten Level als Bilder aus Zeichen, eine Zeile je Reihe. Was jedes Zeichen bedeutet und wie ein neuer Plan dazukommt, steht oben in jeder Datei. Der Generator wählt für jede Stufe einen passenden Plan, spiegelt ihn und verteilt den Rest. Danach die `version` erhöhen.

### Neue Fassung und weitere Sprachen

Der Launcher lädt eine Standardapp einmal mit allen Dateien und in allen Sprachen in den Browser und setzt sie beim Öffnen zusammen. Für eine neue Fassung in `index.html` bei `STANDARD` und in `angaben.js` des Spiels die `version` auf dieselbe Zahl erhöhen. Für eine weitere Sprache kommen in `launcher/`, `gemeinsam/sprache/`, beide `sprache/`-Ordner und `wortgarten/woerter/` (dort zwei: Kürzel`.js` und Kürzel`-alle.js`) je eine Datei mit denselben Schlüsseln, dazu ihr Kürzel in `gemeinsam/sprache.js` und die Flagge in `index.html`.

## Tests

`node --test tests/*.test.js` prüft Spielregeln, Levelgenerator und Schwierigkeit beider Spiele, die Vorführungen und die Sprachpakete. `node tests/launcher.browser.js` prüft den Launcher im Browser. `node tests/steinrennen.browser.js` und `node tests/wortregen.browser.js` spielen beide Spiele im Browser durch, auch als Rennen mit drei Geräten. `node tests/sprachen.browser.js` sieht sich beide Spiele auf Russisch in allen Bildschirmgrößen an. Alle vier brauchen Playwright mit Chromium. Mit einem Bilderordner und danach `allein`, `extras`, `gesten`, `weg` oder `zusammen` (Wortgarten: `frei`, `gesten`, `weg`, `aufgaben` oder `zusammen`) läuft nur dieser Teil, so gehen alle auch gleichzeitig.

## Lizenz

„App-Launcher“ mit „Wortgarten“ und „Sternreise“ von [therealcrysp](https://github.com/therealcrysp/html-viewer) ist lizenziert unter [Creative Commons Namensnennung - Nicht kommerziell - Weitergabe unter gleichen Bedingungen 4.0 International (CC BY-NC-SA 4.0)](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.de). Einzelheiten stehen in [LIZENZ.md](LIZENZ.md), der vollständige Text in [LICENSE](LICENSE).

Ausgenommen sind die Wortlisten von Wortgarten. Sie stammen aus freien Wörterbüchern: die deutsche steht unter der [GPL-3.0](LICENSE-Wortliste-GPL-3.0.txt), die russische unter [CC BY-SA 4.0](LICENSE-Wortliste-Russisch.txt).
