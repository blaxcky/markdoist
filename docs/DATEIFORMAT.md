# Markdoist – Dateiformat (Formatversionen 1 bis 3)

Eine Aufgabe ist genau eine Markdown-Datei mit YAML-Frontmatter in der obersten Ebene des gewählten Aufgabenordners. Die Dateien sind die maßgebliche Quelle; Markdoist liest sie, ohne beim bloßen Einlesen etwas zu schreiben. Alles, was Markdoist nicht kennt, bleibt byte-genau erhalten.

## Ordner

| Eintrag | Bedeutung |
|---|---|
| `*.md` (oberste Ebene) | Aufgaben. Unterordner werden nicht gelesen. |
| `.todo-trash/` | Papierkorb. Wird mitsynchronisiert; geleert wird nur ausdrücklich. |
| Namen mit führendem Punkt | werden ignoriert (auch kurzlebige `.markdoist-*.todo-tmp`-Dateien des Desktops). |
| `*.sync-conflict-…md` u. ä. | Konfliktkopien eines Sync-Programms; erscheinen als Variante, nicht als eigene Aufgabe. |

Dateien ohne Frontmatter erscheinen unter „Probleme → Nicht erkannte Dateien“ und können ausdrücklich übernommen werden.

**Dateiname:** bei der Erstellung aus dem Titel gebildet (verbotene Zeichen `/ \ : * ? " < > |`, `# ^ [ ]` und Steuerzeichen entfernt, NFC, höchstens 100 Zeichen und 240 UTF-8-Bytes inkl. Suffix und `.md`; Kollision → `… 2.md`). Maßgeblich ist immer `title`. Eine spätere Titeländerung benennt die Datei nicht um („Dateinamen an Titel angleichen“ tut es ausdrücklich).

## Kodierung und Rahmen

- UTF-8 (ungültiges UTF-8 → schreibgeschützt unter Probleme). BOM, Zeilenenden (LF/CRLF) und ein fehlender Abschlusszeilenumbruch bleiben erhalten.
- Frontmatter beginnt mit `---` in der ersten Zeile und endet an der nächsten Zeile `---`. YAML 1.2 (Core-Schema): `2026-10-14` ist ein String, `yes` ist kein Boolean.
- Doppelte Schlüssel, Syntaxfehler oder ein Frontmatter ohne Mapping machen die Datei ungültig (Probleme, keine automatische Reparatur).

## Felder

Reihenfolge beim Neuanlegen: `id`, `format_version`, `title`, `status`, `priority`, `inbox`, `due`, `scheduled`, Serienfelder (bei fester Terminliste `recurrence_dates` an Stelle von `recurrence`), `complete_instances`, `skipped_instances`, `last_completed_at`, `waste_type` (bei Müllabfuhr-Serien, nach `recurrence_instance`), `dateCreated`, `dateModified`, `completedDate`. Neue Felder in bestehenden Dateien werden am Ende angehängt; bestehende Felder werden nie umsortiert.

| Feld | Typ | Bedeutung | Lese-Standard bei Fehlen |
|---|---|---|---|
| `id` | ULID | stabile Identität | temporär aus der Dateireferenz; echte ULID beim ersten aktiven Schreiben |
| `format_version` | Ganzzahl, `1`, `2` oder `3` | interpretierte Semantik; `3` bei Serien mit `recurrence_field_shift_days`, `2` bei Serien mit fester Terminliste (siehe unten), alle anderen Dateien werden mit `1` geschrieben | versionslose Datei, wird nicht ungefragt migriert; höher als 3 → schreibgeschützt |
| `title` | String | maßgeblicher Titel | Dateiname ohne `.md` |
| `status` | `open` \| `in-progress` \| `done` | Zustand; bei Serien `done` = Serie beendet | `open`; unbekannter Wert wird als offen gelistet und bleibt erhalten |
| `priority` | `none` \| `low` \| `normal` \| `high` | Priorität | `none` |
| `inbox` | Boolean | im Eingang | `true` bei offenen Aufgaben; Nicht-Boolean → `true` mit Hinweis |
| `due` | Datum oder lokale Datumszeit | Frist | keine |
| `scheduled` | wie `due` | geplanter Bearbeitungstag | keiner |
| `dateCreated` | Zeitstempel | Erstellung | unbekannt (Sortierung nach mtime) |
| `dateModified` | Zeitstempel | letzte Änderung durch die App | unbekannt |
| `completedDate` | Zeitstempel | Abschluss bzw. Serienende | `dateModified`, sonst mtime |
| `kind` | `list` \| `shared-list` \| `dev-list` \| `dev-item` | einfache Abhakliste (siehe „Listen“), Programmier-Liste bzw. deren Eintrag (siehe „Programmieren“) statt Aufgabe | Aufgabe; ein anderer Wert bleibt erhalten und wird ignoriert |
| `share_url` | Link | bei `kind: shared-list`: Adresse der Liste im Web (siehe „Geteilte Listen“) | fehlt oder unbrauchbar: Liste lässt sich nicht abgleichen |
| `dev_list` | ULID | bei `kind: dev-item`: ID der Programmier-Liste | fehlt oder unbekannt: Eintrag steht unter „Ohne Liste“ |
| `dev_type` | `bug` \| `feature` \| `idea` | bei `kind: dev-item`: Art (Bug, Feature, Idee) | fehlt oder unbekannt: keine Art; ein unbekannter Wert bleibt erhalten |
| `title_pending` | `true` | bei `kind: dev-item`: Titel ist vorläufig (erste Wörter der Notiz) und wird durch den KI-Vorschlag ersetzt | fehlt: Titel ist endgültig; ändern ihn Hand oder KI, verschwindet das Feld |
| `waste_type` | String | Abfuhrart einer Müllabfuhr-Serie, so wie sie im Titel der importierten ICS-Termine steht (Leerraum zusammengefasst), z. B. `Restabfallbehaelter 120 l`; Schlüssel für den nächsten Import | keine Müllabfuhr-Serie |

**Datums- und Zeitwerte:**
- Datum `2026-10-14`: Kalendertag ohne Zeitzone. Fällig bis Tagesende, überfällig ab dem Folgetag.
- Lokale Datumszeit `2026-10-14T17:00`: Wanduhrzeit des Geräts („floating“). Nicht existierende Uhrzeiten (Frühjahrs-Zeitumstellung) gelten ab dem ersten gültigen Zeitpunkt nach der Lücke; in der doppelten Herbststunde gilt der frühere Zeitpunkt.
- Werte mit Offset oder `Z` (von anderen Werkzeugen) werden gelesen, für die Anzeige umgerechnet und unverändert gelassen.
- Zeitstempel `2026-10-12T08:14:03+02:00`: Instant mit lokalem Offset zum Schreibzeitpunkt.

## Listen

Eine Datei mit `kind: list` ist eine einfache Abhakliste ohne Termine. Sie erscheint nur in der Ansicht „Listen“ und in der Suche, nie in Eingang, Heute, Alle offenen oder Erledigt. Die Einträge sind die Markdown-Checklistenelemente im Body; anderer Text bleibt unverändert. Beim Anlegen schreibt Markdoist zusätzlich `status: open` und `inbox: false`, damit ältere Versionen die Liste nicht im Eingang zeigen.

```markdown
---
id: 01K8F3QZ7M2D9W4X6B1N5R8T0V
format_version: 1
title: Einkauf Samstag
kind: list
status: open
inbox: false
dateCreated: 2026-10-26T23:10:00+01:00
dateModified: 2026-10-26T23:12:41+01:00
---
- [ ] Milch
- [x] Brot
```

## Geteilte Listen

Eine Datei mit `kind: shared-list` ist das Abbild einer Liste auf der Webseite [share-list](https://github.com/blaxcky/share-list). **Das Original steht im Web.** Markdoist schreibt den Stand von dort in Titel und Body und ersetzt dabei alles, was dort steht. Wer in der Datei etwas ändert, ändert die Liste im Web nicht; die Änderung geht beim nächsten Abgleich verloren. Einträge ohne Abschnitt stehen zuerst, danach je Abschnitt eine Überschrift. `dateModified` bleibt beim Abgleich unverändert, damit gleicher Stand auf jedem Gerät dieselbe Datei ergibt.

```markdown
---
id: 01MB3EMJT13MREJ37EACFD1BRM
format_version: 1
title: Wocheneinkauf
kind: shared-list
share_url: https://blaxcky.github.io/share-list/#482915730264
status: open
inbox: false
dateCreated: 2026-12-30T13:26:13+01:00
dateModified: 2026-12-30T13:26:13+01:00
---
- [x] Milch
- [ ] Brot

## Obst

- [ ] Äpfel
```

## Programmieren

Eine Datei mit `kind: dev-list` ist eine Programmier-Liste, z. B. eine je App. Ihre Einträge sind **eigene Dateien** mit `kind: dev-item` und `dev_list: <id der Liste>`; der Body eines Eintrags ist seine Notiz. Der Kreis eines offenen Eintrags setzt zuerst `status: in-progress` („In Arbeit“), erst der nächste Klick erledigt ihn; Erledigen setzt wie bei Aufgaben `status: done` und `completedDate`. Termine, Priorität und Eingang gibt es nicht. Beides erscheint nur unter „Programmieren“ und in der Suche, nie in Eingang, Heute, Alle offenen, Erledigt oder Listen. `status: open` und `inbox: false` beim Anlegen sind wie bei Listen für ältere Versionen da; dort erscheinen Einträge höchstens unter „Alle offenen“. Ein Eintrag ohne oder mit unbekanntem `dev_list` steht unter „Ohne Liste“.

Seit dem Board (10.11.2026) entsteht ein Eintrag nur aus Text: Die Notiz ist der Body, der Titel zunächst ihre ersten Wörter mit `title_pending: true`. Die KI ersetzt ihn und setzt `dev_type`; ein von Hand geänderter Titel bleibt. Der Dateiname kommt wie immer aus dem Titel bei der Erstellung, also aus dem vorläufigen, und wird nicht umbenannt.

```markdown
---
id: 01K9A2B3C4D5E6F7G8H9J0K1M2
format_version: 1
title: Markdoist
kind: dev-list
status: open
inbox: false
dateCreated: 2026-11-03T20:40:00+01:00
dateModified: 2026-11-03T20:40:00+01:00
---
```

```markdown
---
id: 01K9A2B3C4D5E6F7G8H9J0K1M3
format_version: 1
title: Absturz unter Mesa beim Start
kind: dev-item
dev_list: 01K9A2B3C4D5E6F7G8H9J0K1M2
dev_type: bug
status: open
inbox: false
dateCreated: 2026-11-03T20:41:00+01:00
dateModified: 2026-11-03T20:45:12+01:00
---
Tritt nur mit Mesa 26 auf.
```

## Wiederholungen

Eine Serie bleibt eine Datei. Felder des **aktiven Abschnitts**:

| Feld | Typ | Bedeutung |
|---|---|---|
| `recurrence` | RRULE ohne DTSTART, z. B. `FREQ=WEEKLY;BYDAY=MO` | Regel; vorhanden = Serie. `RRULE:`-Präfix und TaskNotes-Form `DTSTART:…;FREQ=…` werden gelesen und nicht umgeschrieben. |
| `recurrence_dates` | Liste von Daten | statt `recurrence`: feste Terminliste (Formatversion 2, siehe unten) |
| `recurrence_revision` | ULID | Identität des aktiven Abschnitts |
| `recurrence_start` | Datum oder lokale Datumszeit | Beginn des Regelrasters; eine Uhrzeit hier ist die feste Uhrzeit jedes Vorkommens |
| `recurrence_anchor` | `calendar` \| `completion` | fester Kalenderrhythmus oder ab tatsächlicher Erledigung |
| `recurrence_field` | `due` \| `scheduled` | Feld, das die Serie fortschreibt |
| `recurrence_offset_days` | Ganzzahl | Abstand des anderen Datumsfelds zum Vorkommen in Kalendertagen (negativ = davor) |
| `recurrence_field_shift_days` | Ganzzahl | Versatz des Bezugsfelds zum Vorkommen in Kalendertagen (Formatversion 3); fehlt = 0, das Bezugsfeld liegt am Vorkommen. Müllabfuhr: `-1`, die Frist liegt am Vortag der Abholung |
| `recurrence_instance` | Datum | Vorkommensschlüssel K des aktuell offenen Vorkommens; Einzelverschieben ändert ihn nicht |
| `complete_instances` | Liste von Daten | erledigte Vorkommen (C); Reihenfolge und Duplikate bedeutungslos |
| `skipped_instances` | Liste von Daten | übersprungene Vorkommen (S); zukünftige Einträge sind Ausnahmen |
| `last_completed_at` | Zeitstempel | Zeitpunkt der letzten Erledigung im aktiven Abschnitt |
| `recurrence_archive` | Liste von Abschnitts-Snapshots | frühere Abschnitte (siehe unten) |

**Unterstützte Regelteile:** `FREQ=DAILY|WEEKLY|MONTHLY|YEARLY`, `INTERVAL`, `COUNT`, `UNTIL` (Datum oder lokale Datumszeit, inklusiv), `BYDAY` (mit Ordinalen bei MONTHLY/YEARLY), `BYMONTHDAY`, `BYMONTH`, `BYYEARDAY`, `BYWEEKNO`, `BYSETPOS`, `WKST`. `COUNT` und `UNTIL` gemeinsam sind ungültig. Nicht unterstützt (angezeigt, byte-genau erhalten, Serienaktionen gesperrt): `FREQ=HOURLY|MINUTELY|SECONDLY`, `BYHOUR`, `BYMINUTE`, `BYSECOND`, `RSCALE`, `SKIP`, `BYEASTER`, `TZID`, `RDATE`, `EXRULE`, `EXDATE`.

**Fortschreiben:**
- `calendar`: erstes Regelvorkommen nach max(K, Aktionstag), das weder in C noch in S steht. `COUNT` zählt Regeltermine ab `recurrence_start`.
- `completion`: Regel ab dem Kalendertag der Erledigung ausgewertet; erstes Vorkommen danach, das weder in C noch in S steht. Regeln ohne BY-Teile gelten als fester Abstand ab diesem Tag mit Klemmen ans Monatsende (31.10. + 1 Monat = 30.11., jeder Kandidat vom Erledigungstag aus gerechnet); Regeln mit BY-Teilen folgen rrule. `COUNT` zählt Erledigungen im aktiven Abschnitt; Skips zählen nicht.
- Das Bezugsfeld erhält das neue Vorkommen (mit Serienuhrzeit), verschoben um `recurrence_field_shift_days`; das andere Feld erhält das Vorkommen plus `recurrence_offset_days`. `inbox` bleibt unverändert. Angehakte Markdown-Checklisten werden beim Wechsel zu einem neuen offenen Vorkommen zurückgesetzt (nicht in Code-Blöcken).
- Ist kein weiteres Vorkommen möglich, wird die Serie beendet (`status: done`, `completedDate`); `recurrence_instance` bleibt stehen.
- Fehlen in einer Fremddatei `recurrence_revision` oder `recurrence_start`, ergänzt die erste Serienaktion beide Felder mit den beim Lesen abgeleiteten Werten, damit Raster und `COUNT` danach fest verankert sind.

**Feste Terminliste (Formatversion 2):** Eine Serie mit `recurrence_dates` statt `recurrence` hat genau diese Daten als Vorkommen; so legt der Müllabfuhr-Import seine Serien an.
- Nur Kalenderart (`recurrence_anchor: calendar`), reine Daten ohne Uhrzeit. Reihenfolge und Duplikate der Liste sind bedeutungslos; Markdoist schreibt sie aufsteigend.
- Fortschreiben wie `calendar`: erster Listentermin nach max(K, Aktionstag), der weder in C noch in S steht. Ist die Liste ausgeschöpft, endet die Serie (`status: done`).
- `recurrence_start` ist der erste Listentermin und spielt für die Berechnung keine Rolle.
- Ungültig (Probleme, Serienaktionen gesperrt): `recurrence` und `recurrence_dates` zugleich, `recurrence_anchor: completion`, Einträge mit Uhrzeit oder kein gültiges Datum. Ein K außerhalb der Liste wird als Hinweis gemeldet.
- Die Regel lässt sich nicht bearbeiten; Abstand (Vorlauf), Ausnahmen, Einzelverschieben, Serie beenden und Wiederholung entfernen gehen wie bei jeder Serie. Der Archiv-Snapshot enthält dann `recurrence_dates` statt `recurrence`.

**Versatz des Bezugsfelds (Formatversion 3, seit 09.12.2026):** `recurrence_field_shift_days` legt das Bezugsfeld neben das Vorkommen. Der Vorkommensschlüssel K, `recurrence_dates`, C und S bleiben die Termine selbst (bei der Müllabfuhr die Abholtage aus dem Kalender); nur das Datum im Bezugsfeld ist K plus Versatz. Fehlt `recurrence_instance`, gilt das Bezugsfeld minus Versatz als K. Eine Frist, die von K plus Versatz abweicht, gilt als einzeln verschoben. Ältere Stände, die nur Version 2 kennen, zeigen solche Dateien schreibgeschützt, statt die Frist beim Fortschreiben wieder auf das Vorkommen zu legen.
- Der Import ergänzt neue Termine, entfernt künftige, noch offene Termine im Zeitraum der Importdatei, die dort fehlen (verlegt), und setzt eine beendete Serie in derselben Revision fort, wenn neue künftige Termine dazukommen. Vergangene, erledigte und übersprungene Termine bleiben.

**Regeländerung = neuer Abschnitt:** Eine Änderung von Regel, Start, Serienuhrzeit, Art, `COUNT` oder `UNTIL` (oder ausdrücklich „ab jetzt noch N-mal“) archiviert den aktiven Abschnitt und beginnt einen neuen mit neuer Revision und leerer Historie. Die alte Historie bleibt sichtbar und zählt nicht mit.

### Struktur von `recurrence_archive`

Jeder Eintrag ist ein Mapping (keine verschachtelten Archive):

```yaml
recurrence_archive:
  - recurrence_revision: 01K69X4D2M7Q0B5T8V3W6Y1Z4D   # eindeutig im Archiv
    recurrence: FREQ=WEEKLY;BYDAY=MO
    recurrence_start: 2026-09-28
    recurrence_anchor: calendar
    recurrence_field: due
    recurrence_offset_days: -1          # optional
    recurrence_instance: 2026-10-12
    complete_instances: [2026-09-28, 2026-10-05]
    skipped_instances: []
    status: open
    due: 2026-10-12                     # falls vorhanden
    scheduled: 2026-10-11               # falls vorhanden
    completedDate: …                    # falls vorhanden
    last_completed_at: 2026-10-05T18:00:00+02:00   # falls vorhanden
    closed_reason: rule-change          # rule-change | removed
```

Unbekannte Felder innerhalb eines Snapshots bleiben erhalten. Zwei abweichende Snapshots derselben Revision gelten als Konflikt. „Wiederholung entfernen“ archiviert den aktiven Abschnitt mit `closed_reason: removed`.

## Beispiel

```markdown
---
id: 01K69X4D2M7Q0B5T8V3W6Y1Z4C
format_version: 1
title: Wochenrückblick
status: open
priority: normal
inbox: false
due: 2026-10-16
scheduled: 2026-10-15
recurrence: FREQ=WEEKLY;BYDAY=FR
recurrence_revision: 01K69X4D2M7Q0B5T8V3W6Y1Z4D
recurrence_start: 2026-09-04
recurrence_anchor: calendar
recurrence_field: due
recurrence_offset_days: -1
recurrence_instance: 2026-10-16
complete_instances:
  - 2026-09-04
  - 2026-10-02
skipped_instances:
  - 2026-09-18
last_completed_at: 2026-10-10T10:32:00+02:00
tags: [routine]   # unbekanntes Feld, bleibt erhalten
dateCreated: 2026-09-01T19:02:11+02:00
dateModified: 2026-10-10T10:32:00+02:00
---
**Beispiel einer Müllabfuhr-Serie** – `Restmüll.md`
```markdown
---
id: 01KAB3M6Q4X0V2N8R5T7W9Y1ZC
format_version: 3
title: Restmüll
status: open
priority: none
inbox: false
due: 2026-11-12
scheduled: 2026-11-06
recurrence_dates:
  - 2026-11-13
  - 2026-12-11
recurrence_revision: 01KAB3M6Q4Y6D8F0H2J4K6M8NP
recurrence_start: 2026-11-13
recurrence_anchor: calendar
recurrence_field: due
recurrence_offset_days: -7
recurrence_field_shift_days: -1
recurrence_instance: 2026-11-13
waste_type: Restabfallbehaelter 120 l
dateCreated: 2026-10-28T19:10:00+01:00
dateModified: 2026-10-28T19:10:00+01:00
---
```

## Ablauf
- [ ] Erledigtes der Woche durchsehen
```

## Schreiben

Markdoist ändert Metadaten chirurgisch: nur die Zeilen der geänderten Schlüssel werden ersetzt, neue Felder angehängt, alle anderen Bytes (Kommentare, Anführungszeichen, unbekannte Felder, Body) bleiben gleich. Vor jedem Schreiben wird das Ergebnis erneut geparst und geprüft. Frontmatter mit YAML-Ankern/Aliasen wird nicht automatisch bearbeitet. Unmittelbar vor dem Schreiben wird die Datei erneut gelesen; hat sie sich geändert, wird eine unabhängige Änderung auf den neuen Stand angewendet, ein Konflikt am selben Feld wird gemeldet.
