# HTML-Öffner

Öffnet lokale HTML-Dateien (`.html`, `.htm`, `.htmltoapp`) im Browser, auch in Safari auf dem iPhone und in Chrome auf Android:
https://therealcrysp.github.io/html-viewer/

Die Seite lädt ausgewählte Dateien nicht hoch. Eine geöffnete App füllt den ganzen Bildschirm. Ein schmaler, verschiebbarer Griff am Rand führt zurück zu allen Apps und lädt neu.

## Schutz vor schädlichen Dateien

- **Abgeschottet:** Jede App läuft in zwei Rahmen (`iframe` mit `sandbox`) ohne Zugriff auf den Öffner, andere Apps oder Cookies. Der äußere trägt eine `Content-Security-Policy`, die der innere erbt und die auch bestimmt, wohin er wechseln darf.
- **Ohne Internet:** Zunächst ist jede Verbindung gesperrt. Will eine App eine Adresse erreichen, fragt der Öffner und merkt sich die Antwort je App und Adresse. Direkte Verbindungen zwischen Geräten (WebRTC) kennt keine Richtlinie, sie entfernt ein eigenes Skript.
- **Rückfragen:** Links, Dateien zum Sichern, Standort und Zwischenablage gehen nur über ein Fenster des Öffners. Nach zwei Absagen ist bis zum nächsten Öffnen Ruhe.
- **Grenzen:** Eine App speichert höchstens 10 Millionen Zeichen. Lädt sie sich ständig neu, wird sie geschlossen.

Ein Rest bleibt: In Safari kann eine App über vorab aufgebaute Verbindungen (`preconnect`) Servernamen nach außen geben. Eine App in einer Endlosschleife kann den Tab anhalten, bis er neu geladen wird. Und niemand hindert eine App daran, etwas vorzutäuschen.

## Mitgelieferte Apps

- **Wortgarten** (`Wortregen.html`): Wörter aus Buchstabensteinen ziehen. Solo zieht eine Wolke durch eine Gartenlandschaft von Garten zu Garten: Ein Generator baut die Level aus einer Startzahl und der Stufe, mit eigenen Feldformen, Eis, Samen, Unkraut und neun Arten von Aufgaben. Jedes Wort kostet einen Tropfen, Tau auf den Buchstaben füllt sie wieder auf, Wörter ab sieben Buchstaben sind frei. Die Schwierigkeit ist eine Sinuswelle, die immer weiter steigt: Jedes fünfte Level ist schwer, jedes zehnte sehr schwer, danach fällt sie wieder ab. Gespeichert werden nur die Stufe und das laufende Level. Ist ein Level geschafft, werden übrige Tropfen zu zufälligen Extras, und alles zündet. Je 100 Punkte gibt es eine Goldmünze, im freien Spiel je 200, im Shop tauscht man sie gegen Extras, die man an die Stelle eines Buchstabens setzt, oder gegen eine Lupe, die das längste und beste Wort zieht. Echtes Geld kommt nirgends vor. Dazu gibt es das freie Spiel ohne Level, mit mehr langen Wörtern und vielen Kettenreaktionen.
- **Sternreise** (`Steinrennen.html`): Nachbarsteine tauschen, bis drei gleiche in einer Linie oder vier im Quadrat liegen. Sechs Formen (Quadrat, Vierer, L, T, Fünfer, Plus) hinterlassen je ein eigenes Extra. Solo führt ein Weg von Level zu Level: Ein Generator baut sie aus einer Startzahl und der Stufe, mit eigenen Feldformen, Blöcken, Schleim, Kapseln und acht Arten von Aufgaben. Jeder Zug kostet Treibstoff, Steine mit Energie füllen ihn wieder auf. Die Schwierigkeit ist eine Sinuswelle, die immer weiter steigt: Jedes fünfte Level ist schwer, jedes zehnte sehr schwer, danach fällt sie wieder ab. Nach jedem verlorenen Versuch wird ein Level leichter, schwere nur in kleinen Schritten. Gespeichert werden nur die Stufe und das laufende Level. Ist ein Level geschafft, wird übriger Treibstoff zu zufälligen Extras, und alles zündet. Das freie Spiel ohne Level ist auf lange Ketten ausgelegt. Je 100 Punkte gibt es eine Goldmünze, im freien Spiel je 200, im Shop tauscht man sie gegen Extras, die man an die Stelle eines Steins setzt. Echtes Geld kommt nirgends vor. Fünf Welten zur Auswahl, Töne lassen sich abschalten.

Bis Fassung 18 und 6 hießen die Spiele Wortregen und Steinrennen. Die Dateinamen und Speicherplätze sind geblieben, damit niemand seinen Spielstand verliert.

Beide gibt es allein oder als Wettrennen für 2 bis 6 Personen im selben WLAN oder Hotspot. Sie lassen sich auf der leeren Startseite oder über das Plus als Standardapp hinzufügen. Allein laufen sie danach ohne Internet. Das Spielen mit anderen braucht es nur zum Verbinden. Für eine neue Fassung die Datei ersetzen und in `index.html` bei `STANDARD` die `version` erhöhen und im Spiel die `VERSION` auf dieselbe Zahl setzen. Zusammen spielen können nur gleiche Fassungen. Standardapps dürfen keine Nutzerdaten hochladen und keine personenbezogenen Daten enthalten; eine `Content-Security-Policy` in der Datei sperrt Verbindungen ins Netz. Einzige Ausnahme ist das Spielen mit anderen: Beim Verbinden vermittelt `0.peerjs.com` und sieht Lobby-Code und technische Verbindungsdaten wie die IP-Adresse, aber keine Namen, Spielzüge oder Punkte. Quellen und Lizenzen der Wortliste stehen im Kommentar in `Wortregen.html`.

## Tests

`node --test tests/*.test.js` prüft die Spielregeln von Sternreise und Wortgarten. `node tests/oeffner.browser.js` prüft den Öffner im Browser, auch mit einer Datei, die auf allen bekannten Wegen Daten hinausschicken will. `node tests/steinrennen.browser.js` und `node tests/wortregen.browser.js` spielen beide Spiele im Browser durch, auch als Rennen mit drei Geräten. Alle drei brauchen Playwright mit Chromium. Mit einem Bilderordner und danach `allein`, `extras`, `gesten`, `weg` oder `zusammen` (Wortgarten: `frei`, `gesten`, `weg` oder `zusammen`) läuft nur dieser Teil, so gehen alle auch gleichzeitig.

## Lizenz

„HTML-Öffner“ mit „Wortgarten“ und „Sternreise“ von [therealcrysp](https://github.com/therealcrysp/html-viewer) ist lizenziert unter [Creative Commons Namensnennung - Nicht kommerziell - Weitergabe unter gleichen Bedingungen 4.0 International (CC BY-NC-SA 4.0)](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.de). Einzelheiten stehen in [LIZENZ.md](LIZENZ.md), der vollständige Text in [LICENSE](LICENSE).

Ausgenommen ist die Wortliste von Wortgarten. Sie stammt aus freien Wörterbüchern und steht unter der [GPL-3.0](LICENSE-Wortliste-GPL-3.0.txt).
