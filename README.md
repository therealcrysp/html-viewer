# HTML-Öffner

Öffnet lokale HTML-Dateien (`.html`, `.htm`, `.htmltoapp`) im Browser, auch in Safari auf dem iPhone und in Chrome auf Android:
https://therealcrysp.github.io/html-viewer/

Die Seite lädt ausgewählte Dateien nicht hoch. Sie laufen in einem abgeschotteten Rahmen (`iframe` mit `sandbox`).

## Mitgelieferte Apps

- `Wortregen.html`: Wörter aus Buchstabensteinen ziehen.
- `Steinrennen.html`: Nachbarsteine tauschen, bis drei gleiche in einer Linie oder vier im Quadrat liegen. Sechs Formen (Quadrat, Vierer, L, T, Fünfer, Plus) hinterlassen je ein eigenes Extra. Solo führt ein Weg von Level zu Level: Ein Generator baut sie aus einer Startzahl und der Stufe, mit eigenen Feldformen, Blöcken, Schleim, Kapseln und acht Arten von Aufgaben. Jeder Zug kostet Treibstoff, Steine mit Energie füllen ihn wieder auf. Gespeichert werden nur die Stufe und das laufende Level. Fünf Welten zur Auswahl.

Beide gibt es allein oder als Wettrennen für 2 bis 6 Personen im selben WLAN oder Hotspot. Sie lassen sich auf der leeren Startseite oder über das Plus als Standardapp hinzufügen. Allein laufen sie danach ohne Internet. Das Spielen mit anderen braucht es nur zum Verbinden. Für eine neue Fassung die Datei ersetzen und in `index.html` bei `STANDARD` die `version` erhöhen und im Spiel die `VERSION` auf dieselbe Zahl setzen. Zusammen spielen können nur gleiche Fassungen. Standardapps dürfen keine Nutzerdaten hochladen und keine personenbezogenen Daten enthalten; eine `Content-Security-Policy` in der Datei sperrt Verbindungen ins Netz. Einzige Ausnahme ist das Spielen mit anderen: Beim Verbinden vermittelt `0.peerjs.com` und sieht Lobby-Code und technische Verbindungsdaten wie die IP-Adresse, aber keine Namen, Spielzüge oder Punkte. Quellen und Lizenzen der Wortliste stehen im Kommentar in `Wortregen.html`.

## Tests

`node --test tests/*.test.js` prüft die Spielregeln von Steinrennen. `node tests/steinrennen.browser.js` spielt es im Browser durch, auch als Rennen mit drei Geräten, und braucht Playwright mit Chromium. Mit einem Bilderordner und danach `allein`, `extras`, `weg` oder `zusammen` läuft nur dieser Teil, so gehen alle auch gleichzeitig.

## Lizenz

„HTML-Öffner“ mit „Wortregen“ und „Steinrennen“ von [therealcrysp](https://github.com/therealcrysp/html-viewer) ist lizenziert unter [Creative Commons Namensnennung - Nicht kommerziell - Weitergabe unter gleichen Bedingungen 4.0 International (CC BY-NC-SA 4.0)](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.de). Einzelheiten stehen in [LIZENZ.md](LIZENZ.md), der vollständige Text in [LICENSE](LICENSE).

Ausgenommen ist die Wortliste von Wortregen. Sie stammt aus freien Wörterbüchern und steht unter der [GPL-3.0](LICENSE-Wortliste-GPL-3.0.txt).
