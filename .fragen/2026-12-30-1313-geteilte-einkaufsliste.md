---
fragen-tool: 1
titel: Geteilte Einkaufsliste (share-list) in Markdoist
status: beantwortet
---

Du fügst in Markdoist den Link einer Liste von `blaxcky.github.io/share-list` ein und kannst dort eintragen und abhaken. Änderungen erscheinen sofort auf der Webseite, und was dein Partner dort ändert, erscheint sofort in der App. Technisch geht das: Die Datenbank der Webseite lässt sich aus der App direkt lesen und live verfolgen, an der Webseite muss ich dafür nichts ändern.

Das plane ich ohne Frage so, widersprich gern in einer Anmerkung:

- **Handy und Desktop** bekommen die Funktion beide.
- **Ohne Empfang** (z. B. im Supermarkt) siehst du den letzten Stand und kannst weiter abhaken und eintragen. Die App holt das nach, sobald wieder Netz da ist, auch wenn du sie zwischendurch schließt.
- **Entfernen** nimmt nur den Link aus deiner App. Die Liste im Web und bei deinem Partner bleibt.
- **Live verbunden** ist die App nur, solange die Liste offen ist. Es gibt keine Benachrichtigung, wenn dein Partner etwas einträgt.

## 1. Wo sollen die Einträge der geteilten Liste gespeichert sein?
<!-- typ: einfach -->

Deine normalen Listen sind Markdown-Dateien im Aufgabenordner. Bei der geteilten Liste ist die Webseite das Original.

- [ ] Nur der Link kommt in den Ordner (empfohlen) — eine kleine Datei mit Titel und Link; du fügst ihn einmal ein, und er ist auf allen Geräten da. Die Einträge stehen dann nicht in Obsidian, und die App-Suche findet nur den Titel
- [ ] Zusätzlich eine Kopie der Einträge in der Markdown-Datei — in Obsidian lesbar, aber Handy und PC schreiben dieselbe Datei, das kann Sync-Konflikte geben

<!-- antwort -->
soll halt auch in eine markdown datei gespeichert werden und synchronisiert
<!-- /antwort -->

## 2. Willst du nur vorhandene Links einfügen oder auch aus der App heraus teilen?
<!-- typ: einfach -->

- [x] Nur Link einfügen (empfohlen) — neue geteilte Listen legst du weiter auf der Webseite an; am schnellsten fertig
- [ ] Auch neue geteilte Listen anlegen — die App erstellt die Liste im Web und gibt dir den Link zum Verschicken
- [ ] Neue anlegen und vorhandene Listen teilen — zusätzlich „Liste teilen“ im Menü einer normalen Liste, die dann zur Webliste wird

<!-- antwort -->
<!-- /antwort -->

## 3. Wo soll die geteilte Liste in der App stehen?
<!-- typ: einfach -->

- [ ] Unter „Listen“, immer ganz oben (empfohlen) — mit eigenem Symbol für „geteilt“; am Handy auch oben in „Mehr“ und am Desktop oben in der Seitenleiste
- [ ] Unter „Listen“, normal einsortiert — kann bei vielen Listen nach unten rutschen
- [x] Eigener Bereich „Geteilt“ — ein eigener Punkt neben Listen, Müllabfuhr und Programmieren

<!-- antwort -->
<!-- /antwort -->

## 4. Was soll in der geteilten Liste außer Eintragen und Abhaken noch gehen?
<!-- typ: mehrfach -->

Alles davon wirkt sofort auch bei deinem Partner. Die Reihenfolge per Ziehen ändern geht nicht, weil die Webseite das nicht kennt.

- [x] Einträge löschen und „Abgehakte entfernen“ — wie auf der Webseite, mit Rückgängig
- [x] Text eines Eintrags ändern — kann die Webseite selbst nicht, zeigt die Änderung aber sofort an
- [x] Titel der Liste ändern
- [x] „Checkliste einfügen“ — Nachrichtentext per KI in Einträge zerlegen, wie bei deinen normalen Listen
- [x] Link kopieren bzw. im Browser öffnen

<!-- antwort -->
<!-- /antwort -->
