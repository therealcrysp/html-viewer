# HTML-Öffner

Öffnet lokale HTML-Dateien (`.html`, `.htm`, `.htmltoapp`) im Browser, auch in Safari auf dem iPhone:
https://therealcrysp.github.io/html-viewer/

Die Seite lädt ausgewählte Dateien nicht hoch. Sie laufen in einem abgeschotteten Rahmen (`iframe` mit `sandbox`).

## Mitgelieferte App

`Wortregen.html` lässt sich auf der leeren Startseite oder über das Plus als Standardapp hinzufügen und läuft danach ohne Internet. Für eine neue Fassung die Datei ersetzen und in `index.html` bei `STANDARD` die `version` erhöhen. Standardapps dürfen keine Nutzerdaten hochladen und keine personenbezogenen Daten enthalten; eine `Content-Security-Policy` in der Datei sperrt Verbindungen ins Netz. Quellen und Lizenzen der Wortliste stehen im Kommentar in der Datei.
