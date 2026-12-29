# Aufgabenverteilung auf die Modelle

Die Hauptinstanz leitet an, Helfer arbeiten. Gewählt wird nach der Schwierigkeit der einzelnen Aufgabe, nicht nach der Größe des Projekts.

| Helfer | Modell | Denkaufwand | Wofür |
| --- | --- | --- | --- |
| `schwer` | Opus | high, bei Bedarf xhigh | Konzept, Regeln, Architektur, komplexe Algorithmen, Balance, Mehrspieler, knifflige Fehler, Leistung, Prüfung |
| `umsetzung` | Sonnet | low bis medium, bei Bedarf high | geplante Funktionen, Oberflächen, Menüs, Animationen, Ton, Steuerung, gewöhnliche Fehler, Tests |
| `entwurf` | Haiku | low | CSS, Farben, Abstände, einzelne Texte, Umbenennen, Konfigurationswerte, kleine isolierte Korrekturen |

## Ablauf bei größeren Änderungen
1. Opus liest den Code und schreibt eine Arbeitsanweisung: Dateien, Änderungen, Abhängigkeiten, Testfälle.
2. Sonnet setzt sie um, ändert nur das Nötige, testet und dokumentiert.
3. Opus prüft: Aufgabe erfüllt, Randfälle, Wechselwirkungen, Leistung, nichts beschädigt, Tests grün. Funde konkret an Sonnet zurück.

Änderungen an zentralen Spielmechaniken oder am technischen Kern werden immer geprüft. Kleine Änderungen brauchen keine Planung.

## Grundsätze
- Nichts Funktionierendes ohne Grund umschreiben, keine unbeteiligten Dateien ändern.
- Wenig Token und Zeit, aber Qualität, Stabilität, Leistung und Wartbarkeit gehen vor.
- Bei unklaren Anforderungen erst analysieren und nachfragen.
- Helfer dürfen Helfer einer zweiten Generation starten, wenn das Nutzen bringt; diese starten keine mehr.

## Tests begrenzen
- Helfer lassen nur die Tests laufen, die ihre Änderung betreffen, jeden höchstens einmal nach der letzten Änderung. Kein Gesamtlauf durch Helfer.
- Vor der Veröffentlichung läuft ein einziger Lauf, ohne die Teile unveränderter Apps. Nach einem roten Test nur diesen wiederholen.
