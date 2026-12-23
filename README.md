# HTML-Öffner

Öffnet lokale HTML-Dateien (`.html`, `.htm`, `.htmltoapp`) im Browser, auch in Safari auf dem iPhone und in Chrome auf Android:
https://therealcrysp.github.io/html-viewer/

Die Seite lädt ausgewählte Dateien nicht hoch. Sie laufen in einem abgeschotteten Rahmen (`iframe` mit `sandbox`).

## Mitgelieferte Apps

`Wortregen.html` (allein) und `Wortrennen.html` (2 bis 6 Personen im selben WLAN oder Hotspot) lassen sich auf der leeren Startseite oder über das Plus als Standardapp hinzufügen. Wortregen läuft danach ohne Internet, Wortrennen braucht es nur zum Verbinden. Für eine neue Fassung die Datei ersetzen und in `index.html` bei `STANDARD` die `version` erhöhen. Standardapps dürfen keine Nutzerdaten hochladen und keine personenbezogenen Daten enthalten; eine `Content-Security-Policy` in der Datei sperrt Verbindungen ins Netz. Einzige Ausnahme ist Wortrennen: Beim Verbinden vermittelt `0.peerjs.com` und sieht Lobby-Code und technische Verbindungsdaten wie die IP-Adresse, aber keine Namen, Wörter oder Punkte. Quellen und Lizenzen der Wortliste stehen im Kommentar in der Datei.

## Lizenz

Kostenlos nutzen, verändern und weitergeben ist erlaubt, aber nur mit Nennung dieses Repositorys, unter denselben Bedingungen und nicht, um damit Geld zu verdienen. Die Nutzung geschieht auf eigene Gefahr, ohne jede Garantie. Es gilt der vollständige Text in [LICENSE.md](LICENSE.md).

Ausgenommen ist die Wortliste der beiden Spiele. Sie stammt aus freien Wörterbüchern und steht unter der [GPL-3.0](LICENSE-Wortliste-GPL-3.0.txt).
