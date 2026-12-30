# Plan: Markdoist – Markdown-Todo-App (Fedora/Electron + Android/React Native mit Expo)

**Stand:** 2026-10-17. Alle Rückfragen aus FRAGEN.md (F001–F018) sind beantwortet und eingearbeitet. Neu seit 2026-10-12: Nutzung der Expo-Skills und des Expo-MCP (Abschnitt 2.3).

## Stand der Umsetzung (18.10.2026)

M0–M8 sind umgesetzt und abgenommen; Version 1.0 ist veröffentlicht. Am 18.10.2026 wurde die Umsetzung vollständig gegen diese Spezifikation abgeglichen; die gefundenen Lücken (Vorschau vor Serienaktionen, Ausnahmen übernehmen, Robustheit nach 7.1/7.3/7.6, fehlende AK-Tests u. a.) sind geschlossen. Nachweise, Messwerte und alle [V]-Abweichungen stehen in [`docs/ABNAHME.md`](docs/ABNAHME.md), das Dateiformat in [`docs/DATEIFORMAT.md`](docs/DATEIFORMAT.md). Repository: https://github.com/blaxcky/markdoist (öffentlich, keine Lizenz).

**Umgesetzt am 28.10.2026 (M9):** Müllabfuhr mit ICS-Import (4.7), Serien mit fester Terminliste (5.7) und die kompaktere untere Leiste am Handy (4.5). Abnahmenotiz in `docs/ABNAHME.md`.

**Umgesetzt am 30.12.2026:** Geteilte Listen: Link einer share-list-Liste einfügen und live mit dem Web abhaken, Bereich „Geteilt“ (4.15).

**Umgesetzt am 26.12.2026:** Termine im Titel der Erfassung erkennen („heute“, „jeden Tag“) auf Desktop und Android (4.14).

**Umgesetzt am 21.12.2026:** Neues Aussehen am Desktop: einheitliche Bewegung, Abhaken mit Strich, Menüs und Dialoge mit Herkunft, Detaildialog nach Inhalt, leichtere Seitenleiste, schlankes Erfassen, Filter als Chips (4.3–4.5). Android folgt gesondert.

**Umgesetzt am 09.12.2026:** Müllabfuhr-Frist am Vortag der Abholung; bestehende Abfuhrarten stellt der Desktop einmalig um (4.7, 5.7, Formatversion 3).

**Umgesetzt am 26.11.2026:** Maustasten Zurück/Vor am Desktop (4.5).

**Umgesetzt am 23.11.2026:** Diktieren bei normalen Aufgaben, in der Erfassung und im Detail: Titel genau wie erkannt, Beschreibung bereinigt (4.13).

**Umgesetzt am 13.11.2026:** „Checkliste einfügen“: unformatierten Text per KI als Einträge an eine Liste anhängen (4.11).

**Umgesetzt am 15.11.2026:** Claude als Text-Anbieter für Bereinigung, Titelvorschlag und „Checkliste einfügen“ (4.12, Schritt 1), Erkennung über Groq und Gemini (Schritt 2), lokale Erkennung am Desktop (Schritt 3) und auf Android (Schritt 4).

**Umgesetzt am 11.11.2026:** Seitenleiste am Desktop und Blatt „Mehr“ am Handy in Bereichen mit aufklappbaren Listen (4.5).

**Umgesetzt am 10.11.2026:** Programmieren als Board mit Art und automatischem Titel (4.10). Ersetzt die Listenansicht aus 4.8 und erweitert 4.9.

**Umgesetzt am 07.11.2026:** Diktieren für Notizen von Programmier-Einträgen (4.9).

**Umgesetzt am 03.11.2026:** Bereich „Programmieren“ (4.8). Desktop-E2E grün; Android-E2E (alle 20 Flows, inkl. Flow 38) am 04.11.2026 grün.

## Auftrag an die Umsetzung

**Die Umsetzung ist beauftragt.** Dieses Dokument ist die verbindliche Spezifikation. Vorgehen:

- Beginne mit Meilenstein M0 (Abschnitt 8) und arbeite die Meilensteine in Reihenfolge ab. Jeder Meilenstein endet mit grünen automatisierten Tests.
- Freigegeben sind: Anlegen des öffentlichen Repositorys `blaxcky/markdoist` mit der GitHub CLI, Setzen der Secrets, Erzeugen des Signierschlüssels, Einrichten der Workflows, erster Push und erstes Release. Zusätzliche Werkzeuge dürfen installiert werden (F014).
- Umfang von v1 ist nur, was nicht ausdrücklich als **„nach 1.0“** markiert ist. Abschnitt 12 listet alle zurückgestellten Punkte. Für zurückgestellte Punkte werden keine Gerüste vorab angelegt.
- Vor jeder Arbeit an `apps/mobile` (Expo/React Native) zuerst den Skill `expo:expo-overview` laden, dann den passenden Fach-Skill aus Abschnitt 2.3. Für aktuelle Expo-Doku und die Prüfung der laufenden App im Emulator den Expo-MCP nutzen (ebenfalls 2.3). Festlegungen dieses Plans haben Vorrang vor Skill-Standards.
- Bei echter fachlicher Unklarheit: Fragen gesammelt über das Fragen-Tool stellen (Skill `fragen`, Dateien unter `.fragen/`, siehe `CLAUDE.md`), nie im Chat oder über AskUserQuestion. Bis zur Antwort mit der nächstmöglichen unabhängigen Arbeit weitermachen.
- Mit **[F]** markierte Festlegungen sind nicht verhandelbar. Mit **[V]** markierte Vorschläge dürfen angepasst werden, wenn die Umsetzung es erfordert; die Abweichung wird kurz in der Abnahmenotiz des Meilensteins festgehalten.

## Kontext

Du willst eine persönliche, lokal arbeitende Todo-App mit einer Markdown-Datei pro Aufgabe. Sie soll auf Fedora als Electron-App und auf Android als React-Native-App (mit Expo) laufen. Ein externes Sync-Programm, das du bereits eingerichtet hast, gleicht den Ordner ab.

## Entscheidungen aus FRAGEN.md

| Frage | Ergebnis | Wirkt auf |
|---|---|---|
| F001 Name | **Markdoist**, applicationId `de.markdoist.aufgaben` | 1, 2.1, 10 |
| F002 Dateiname | lesbarer Name aus dem Titel bei der Erstellung, bereinigt; maßgeblich bleibt `title` im YAML; keine automatische Umbenennung | 3.1 |
| F003 Unterordner | nur die oberste Ebene wird eingelesen | 3.1 |
| F004 Papierkorb | `.todo-trash/` im Aufgabenordner, wird mitsynchronisiert; Leeren nur von Hand, kein automatisches Löschen in v1 | 3.1, 4.4 |
| F005 Zeitumfang | Stufe (2): optional eine feste Uhrzeit pro Vorkommen; mehrere Vorkommen pro Tag und stündliche Regeln sind nicht in v1 | 3.2, 5, 6 |
| F006 Erledigungszeit je Vorkommen | nein, wie TaskNotes nur Datumslisten | 5.5 |
| F007 Manuelle Reihenfolge | nein | 3.1, 4.3 |
| F008 Globale Schnellerfassung (Desktop) | nein | 4.5 |
| F009 Android-Schnellerfassung | ja, App-Verknüpfung „Neue Aufgabe“ am App-Symbol | 2.2, 4.5, 9 |
| F010 Fedora-Paket | RPM per `dnf` über das GitHub-Release; zusätzlich AppImage für die lokale Installation (Entscheidung vom 21.10.2026); kein Flatpak | 10.1 |
| F011 Android-Auslieferung | GitHub baut die APK und stellt sie bereit; Installation am Handy über Obtainium; React Native mit Expo. Details siehe F015–F018. | 2, 8, 9, 10.2 |
| F012 Sync | Ordner liegt am Handy unter `Documents/…`, Obsidian liest ihn mit; um die Synchronisation kümmert sich die App nicht | 1, 7.4, 7.5, 8 |
| F013 Bestehende Dateien | kein automatischer Import; manuell hinzugefügte Dateien werden tolerant gelesen | 3.2, 7.1 |
| F014 Werkzeuge | Expo ist gesetzt; zusätzliche Installationen sind erlaubt | 10 |
| F015 Repository | öffentlich, Name `markdoist`; angelegt und verwaltet mit der GitHub CLI (`gh`). Das angemeldete Konto ist `blaxcky`, das Repository heißt also `blaxcky/markdoist`; es existiert noch nicht. | 2.1, 8, 10 |
| F016 Veröffentlichung | **jeder Push auf `main` wird ein Release** zum Testen (Option a) | 8, 9, 10.2 |
| F017 RPM über GitHub | ja, das RPM wird mitgebaut und an dasselbe Release gehängt | 10.1 |
| F018 Handy und Tests | Android 16 (API 36). **Keine Prüflisten am Handy**: Alle Android-Prüfungen mache ich selbst im Emulator mit API 36 und kennzeichne sie so. Du nutzt die App einfach. | 8, 9, 10.2 |

**Entscheidungen aus `.fragen/2026-10-17-1624-repo-und-lizenz.md` (17.10.2026):**
- Repository-Anlage, Secrets und Push führt die Umsetzung aus; die Freigabe bestätigst du im Claude-Code-Dialog (der Auto-Modus blockiert öffentliche Aktionen sonst).
- **Keine Lizenz** [F]: alle Rechte vorbehalten, keine Lizenzdatei; RPM-Lizenzfeld `UNLICENSED`. Später änderbar.
- Expo-CLI ist angemeldet; der Expo-MCP kann für Emulator-Prüfungen genutzt werden (2.3).

**Entscheidung aus `.fragen/2026-10-18-1242-serienstatus.md` (18.10.2026):** Das Statusfeld einer wiederkehrenden Aufgabe bietet kein „Erledigt“ an. Erledigen und Beenden laufen nur über die Serienknöpfe („Vorkommen erledigen“, „Erledigen und Serie beenden“, „Serie ohne Erledigung beenden“); Wischen, Leertaste und Listen-Checkbox erledigen das aktuelle Vorkommen. Eine beendete Serie zeigt „Erledigt“ weiter als aktuellen Wert (3.2).

**Zusätzliche Entscheidung (Chat, 12.10.2026) [F]:** Wird eine Wiederholung auf „noch fünfmal“ geändert, gelten **ab der Änderung fünf weitere Vorkommen**. Frühere Erledigungen werden nicht angerechnet; die alte Historie bleibt in derselben Datei erhalten (3.2, 5.1, 5.4).

**Entscheidungen aus `.fragen/2026-10-26-2303-listen.md` (26.10.2026, neue Funktion „Listen“, Abschnitt 4.6):**
- Einfache Abhaklisten ohne Termine (Einkauf, Packliste, Gesprächsthemen) ergänzen die Aufgaben. Sie erscheinen in keiner Aufgabenansicht.
- Abgehakte Einträge wandern in einen einklappbaren Bereich „Abgehakt (n)“ am Listenende.
- Eine nicht mehr gebrauchte Liste wird gelöscht (Papierkorb, Undo); es gibt kein „Abschließen“.
- Android: fünfter Reiter „Listen“ (am 28.10.2026 ersetzt durch „⋯ Mehr → Listen“, siehe unten); kein Eintrag „Neue Liste“ in der App-Verknüpfung.
- Sammelaktionen: „Abgehakte entfernen“, „Alle Haken zurücksetzen“, Reihenfolge per Ziehen. Kein Duplizieren.
- Übersicht: zuletzt geänderte Liste zuerst.

**Entscheidungen aus `.fragen/2026-11-09-2148-geplant.md` (09.11.2026, neue Ansicht „Geplant“, Abschnitte 4.1, 4.2a, 4.5):**
- Der Eingang ist nur die Sammelstelle für frisch erfasste, noch nicht zugeteilte Aufgaben. Eine Aufgabe mit wirksamem `due` oder `scheduled` steht **nicht mehr im Eingang**, sondern in der neuen Ansicht „Geplant“. **Das ersetzt „Eingang **und** Heute“ aus 4.1 und AK-02.**
- Das gilt nur in der Anzeige: Termin setzen schreibt weiter kein `inbox: false`. Wird der Termin entfernt, steht die Aufgabe wieder im Eingang.
- „Geplant“ zeigt alle offenen Aufgaben mit Termin, egal ob `inbox`, gruppiert nach Tag. Verstrichene Termine stehen oben unter „Früher“, danach „Heute“, „Morgen“ und die weiteren Tage.
- Android-Leiste: Eingang, Heute, Geplant, Alle, ⋯ Mehr (fünf Reiter). **Das ersetzt die vier Reiter vom 28.10.2026.**

**Entscheidungen aus `.fragen/2026-10-28-1849-muellabfuhr.md` (28.10.2026, neue Funktion „Müllabfuhr“, Abschnitte 4.5, 4.7, 5.7):**
- Die Abholtermine der Müllabfuhr kommen einmal im Jahr als ICS-Datei und werden importiert. Je Abfuhrart entsteht **eine Serie mit fester Terminliste**, keine Einzelaufgabe je Abholtag. Frist am Abholtag, geplant eine Woche vorher.
- Ein verstrichener, nicht abgehakter Abholtermin bleibt überfällig, bis er abgehakt oder übersprungen wird, wie jede Aufgabe (5.2). Je Abfuhrart steht so höchstens ein überfälliger Eintrag.
- Import nur am Desktop. Am Handy werden die Termine angezeigt und erledigt.
- **Untere Leiste am Handy: Eingang, Heute, Alle, ⋯ Mehr** (seit 09.11.2026 mit „Geplant“ nach Heute, siehe oben). „Mehr“ öffnet ein Blatt mit den drei Einträgen Erledigt, Listen und Müllabfuhr; jeder öffnet seine Übersicht. **Das ersetzt die Entscheidung vom 26.10.2026 „fünfter Reiter Listen“.**
- Das ⋮-Menü der Kopfzeile bleibt unverändert (Neu einlesen, Verlauf, Probleme, Papierkorb, Einstellungen).
- Vorlage ist die vom Nutzer bereitgestellte ICS-Datei im Ordner `abfuhrtermine/`. Sie enthält die Wohnadresse und gehört deshalb nicht ins öffentliche Repository (`.gitignore`); Tests verwenden eine anonymisierte Nachbildung.

**Entscheidungen aus `.fragen/2026-10-23-2320-wiederholungen.md` (23.10.2026, Testrunde Wiederholungen, Bericht `docs/TEST-WIEDERHOLUNGEN.md`):**
- „Ab Erledigung“ mit Regel ohne BY-Teile rechnet als fester Abstand ab dem Erledigungstag mit Klemmen ans Monatsende (31.10. + 1 Monat = 30.11.); rrule-Verhalten gilt nur noch für Completion-Regeln mit BY-Teilen (5.2).
- Kalenderserien mit COUNT bleiben wie in 5.2: versäumte Termine verlängern die Serie nicht.
- Außerdem festgelegt: Fehlen in einer Fremddatei `recurrence_revision` oder `recurrence_start`, ergänzt die erste Serienaktion beide Felder mit den beim Lesen abgeleiteten Werten (3.2, 5.4) Das gilt für jede schreibende Serienaktion einschließlich Bezugsfeld ändern und Wiederöffnen.

Das Projektverzeichnis `/home/markus/GitHub/local-first-todo` enthält bislang nur die Planungsdokumente. Festgestellte Umgebung (in M0 erneut prüfen):
- Node 22.22
- Android SDK in `~/Android/Sdk` (Plattformen 35/36, Build-Tools 35–37, Emulator-Images 36/37)
- JDK 21 und 25, aber kein JDK 17
- `rpmbuild`, `podman` und `syncthing`

**Dokumente:**
- `PLAN1.md` (diese Datei): Spezifikation und Entwicklungsplan.
- `FRAGEN.md`: Archiv der Rückfragen F001–F018 mit Antworten, wird nicht mehr erweitert.
- `.fragen/`: neue Rückfragen über das Fragen-Tool (siehe `CLAUDE.md`).

Technische Annahmen werden in den Meilensteinen überprüft; eine fertige Planung ersetzt diesen Nachweis nicht.

---

# TEIL A – Spezifikation

# Spezifikation: Markdoist (Stand: 2026-10-12)

**Legende:**
- **[F]** = von dir festgelegt.
- **[V]** = mein Umsetzungsvorschlag oder Standardwert. Er gilt, solange du nicht widersprichst.
- **nach 1.0** = bewusst aus v1 ausgenommen, siehe Abschnitt 12.

## 1. Feststehende Anforderungen (Kurzfassung) [F]

- **Name:** Markdoist, Android-applicationId `de.markdoist.aufgaben` (F001).
- **Plattformen:** Electron auf Fedora, React Native mit **Expo** auf Android (F011/F014). Die App arbeitet vollständig lokal und offline; einzige Ausnahme ist das Diktieren (4.9, 4.12), das nur mit hinterlegtem Schlüssel eines Anbieters und nur auf Knopfdruck ins Netz geht; dazu kommt der Download des lokalen Spracherkennungsmodells auf Knopfdruck. Mit lokaler Erkennung und ohne Bereinigung bleibt auch das Diktieren offline. Es gibt keinen eigenen Sync-Server. Dein bestehendes Sync-Programm gleicht den Ordner ab; die App muss es weder kennen noch einrichten (F012).
- **Auslieferung:**
  - Android: GitHub baut die APK und stellt sie als Release bereit; du installierst sie über Obtainium (F011).
  - Fedora: RPM, Installation mit `dnf` (F010).
  - Nutzer ist nur eine Person.
- **Dateien:**
  - Eine Aufgabe entspricht genau einer Markdown-Datei mit YAML-Frontmatter.
  - Eine Wiederholungsserie bleibt eine Datei.
  - Der Ordner ist frei wählbar, voraussichtlich ein Unterordner eines Obsidian-Vaults. Am Handy liegt er unter `Documents/…`, was SAF freigeben kann. Es entsteht keine Abhängigkeit von Obsidian.
  - Eingelesen wird nur die oberste Ordnerebene (F003).
  - Die Dateien bleiben mit externen Editoren bearbeitbar.
  - TaskNotes dient nur als Vorbild; Formatkompatibilität ist keine Anforderung.
- **Funktionsumfang v1:**
  - Listen, Schnellerfassung, Suche und Filter.
  - Status, Priorität, `due` (Frist) und `scheduled` (geplanter Bearbeitungstag), beide unabhängig und optional.
  - Umfassende Wiederholungen.
  - Markdown-Editor mit Vorschau und Checklisten.
  - Formularfelder für die YAML-Eigenschaften.
- **Nicht in v1:** Projekte, Unteraufgaben, Abhängigkeiten, Kalender, Kanban, Anhänge, Erinnerungen und Benachrichtigungen. (Natürlichsprachige Erfassung stand bis 26.12.2026 auch hier, jetzt 4.14.) Dafür werden auch keine Gerüste vorab angelegt.
- **Eingang:**
  - Jede neu erfasste Aufgabe landet im Eingang, auch wenn sie aus „Heute“ heraus erfasst wird. Bekommt sie einen Termin, wechselt sie in „Geplant“ (Entscheidung 09.11.2026).
  - Neue Aufgaben übernehmen keinen Termin aus der gerade geöffneten Ansicht.
  - „Ohne Termin“ und „im Eingang“ sind verschiedene Zustände.
  - Wird eine Serie fortgeschrieben, kommt sie nicht zurück in den Eingang.
  - „Alle offenen Aufgaben“ ist gut erreichbar.
- **Heute:**
  - Der Hauptbereich enthält Aufgaben, deren `due` heute oder früher liegt.
  - Ein eigener Unterbereich enthält die `scheduled`-Aufgaben.
- **Wiederholungen:**
  - Zwei Arten: Kalenderrhythmus und „when done“ (ab tatsächlicher Erledigung).
  - Regeln werden mit einer RRULE-Bibliothek berechnet, nicht über feste Presets.
  - Die Historie (erledigte und übersprungene Vorkommen) steht in derselben Frontmatter.
  - Die Listenposition der Historie hat keine fachliche Bedeutung.
  - Mehrfache Verarbeitung derselben Aktion bleibt ohne zusätzliche Wirkung.
  - Nach einer Regeländerung gilt eine neu gesetzte Anzahl nur für den neuen Serienabschnitt; die bisherige Historie bleibt in derselben Datei erhalten [F].
- **Speichern:**
  - Die Markdown-Dateien sind die maßgebliche Quelle; der Index lässt sich jederzeit neu daraus aufbauen.
  - Unbekannte Felder und der Notiztext bleiben erhalten.
  - Bloßes Einlesen schreibt nichts.
  - Konfliktvarianten bleiben erhalten.
  - Android greift über das Storage Access Framework (SAF) zu.

## 2. Architektur

### 2.1 Struktur [V]

Ein gemeinsames Repository (pnpm-Workspaces) mit einem plattformfreien TypeScript-Kern. Darauf setzen zwei getrennte Oberflächen und zwei getrennte Speicheradapter auf.

```
local-first-todo/            (auf GitHub: blaxcky/markdoist, öffentlich, F015)
  PLAN1.md, FRAGEN.md
  docs/DATEIFORMAT.md        (später aus Abschnitt 3 abgeleitet)
  .github/workflows/         ci.yml (Prüfungen), release.yml (APK + RPM bei jedem Push auf main)
  packages/core/     Datenmodell, Frontmatter-Parser/-Serializer, Datumslogik, Wiederholungen,
                     Abfragen (Eingang/Heute/…), Suche, Filter, Sortierung, Aktionen,
                     Konflikterkennung. Rein funktional, keine Datei- oder Plattform-APIs.
  packages/app/      StorageAdapter-Schnittstelle, Index/Store (zustand), Schreibwarteschlange,
                     Undo-Journal, deutsche Texte und Datumsformatierung, gemeinsame React-Hooks.
  apps/desktop/      Electron: Main-Prozess (Dateisystem, Watcher, IPC), Preload, Renderer (React DOM)
  apps/mobile/       React Native mit Expo (Prebuild + Gradle; Release-Build in GitHub Actions)
                     + modules/saf-storage (Kotlin, Expo-Modul) + Config-Plugin für die App-Verknüpfung
```

Bewertung deines Architekturvorschlags: **übernommen.**
- Der gemeinsame Kern enthält alles, was fachlich fehleranfällig ist: Datumsregeln, Wiederholungen, Formaterhalt und Ansichtslogik. Diese Teile werden einmal geschrieben und einmal getestet.
- Die React-Oberflächen bleiben getrennt (React DOM bzw. React Native). Zustand und Hooks teilen sie sich über `packages/app`.
- Eine gemeinsame Oberfläche über react-native-web lehne ich ab: Sie brächte für eine Desktop-App mit Tastaturbedienung mehr Kompromisse als Ersparnis.

**StorageAdapter** (auf beiden Plattformen derselbe fachliche Vertrag; die Plattform verantwortet auch ihr dauerhaftes Journal und die Wiederherstellung):

```ts
interface StorageAdapter {
  list(scope: "tasks" | "trash"): Promise<FileMeta[]>; // name, ref, mtime/size nullable
  read(ref): Promise<{ text: string; hash: string; mtime: number | null }>;
  write(ref, text, expectedHash): Promise<WriteResult>;   // Konflikt, wenn aktueller Hash ≠ expectedHash
  create(name, text): Promise<FileMeta>;       // liefert den tatsächlich vergebenen Namen
  moveToTrash(ref, expectedHash) / restoreFromTrash(ref, expectedHash)
  rename(ref, newName, expectedHash) / deletePermanently(ref, expectedHash)
  recover(): Promise<RecoveryCase[]>;          // offene Vorgänge vor weiteren Schreibaktionen
  watch?(onChange): Unsubscribe;               // nur Desktop
}
```

Dies ist eine Vertragsskizze, kein Anwendungscode. Schreiboperationen liefern die tatsächlich gültige Referenz und den Namen zurück; insbesondere nach SAF-Umbenennen/Verschieben darf eine alte URI nicht weiterbenutzt werden. Ergebnisse unterscheiden Erfolg, Konflikt, fehlende Berechtigung, fehlende Datei, vollen Speicher und unklaren Ausgang. Pro Datei werden Aktionen serialisiert. Auf dem Desktop schreibt nur eine App-Instanz; weitere Starts aktivieren sie. Wiederholungen eines unklar ausgegangenen Vorgangs werden erst nach Journalprüfung zugelassen (7.3).

### 2.2 Bibliotheken [V]

| Bereich | Wahl | Begründung |
|---|---|---|
| Monorepo | pnpm-Workspaces (`node-linker=hoisted` für Metro), TypeScript strict, ESLint, Prettier | Ein Repo, gemeinsame Typen; `hoisted` vermeidet die bekannten Symlink-Probleme von Metro. |
| Datum/Zeit | `temporal-polyfill` (Version in M0 pinnen; PlainDate, PlainDateTime, Instant, gezielte Zeitzonenauflösung) | Kalenderberechnung bleibt unabhängig von UTC. Für Fristen mit Uhrzeit, Offset-Importe und die doppelte Sommerzeitstunde wird dagegen eine Zeitzonenauflösung benötigt (3.3). Gerätezone und Uhr werden injiziert; native bzw. Polyfill-Unterstützung auf Hermes wird in M0 geprüft. Kein pauschales Versprechen, ohne Zeitzonen-API auszukommen. |
| Wiederholungen | `rrule` (rrule.js) 2.8.x, gekapselt hinter einer eigenen `RecurrenceEngine`-Schnittstelle | Bewährte, sehr verbreitete Teilportierung von python-dateutil. Unterstützt alle FREQ-Werte, INTERVAL, COUNT, UNTIL, BYDAY mit Ordinalen, BYMONTHDAY, BYSETPOS, BYYEARDAY, BYWEEKNO, BYMONTH, BYHOUR/BYMINUTE und WKST. Markdoist nutzt in v1 davon nur den Umfang aus Abschnitt 6. Bekannte Einschränkungen siehe Abschnitt 6. Die letzten Versionen (2.8.x) stammen von 2023/24, die Bibliothek wird kaum noch weiterentwickelt; deshalb die Kapselung. |
| Wiederholungen (Alternative) | `rrule-temporal` (geprüft, nicht gewählt) | Temporal-nativ, unterstützt RFC 7529 SKIP und deutsche Textausgabe. Das Projekt ist aber noch jung (≈ 120 Sterne). Es bleibt eine Reserveoption hinter derselben Schnittstelle. |
| RRULE-Validierung | eigener Tokenizer mit Positivliste | rrule.js ist beim Parsen zu nachsichtig. Unbekanntes muss erkannt und unverändert erhalten werden (Abschnitt 6). |
| Testreferenz | Golden-Fixtures aus python-dateutil (nur zur Entwicklung) | Unabhängige Referenzimplementierung für die Erwartungswerte. |
| YAML | `yaml` 2.x (eemeli) | Standard ist YAML 1.2 Core; `2026-10-14` bleibt dabei ein String. YAML 1.1 würde daraus ein UTC-`Date` machen, ein klassischer stiller Verschiebungsfehler. Quellbereiche (`range`) und CST ermöglichen chirurgische Änderungen (7.2). |
| Markdown-Vorschau | `markdown-it` (`html: false`, linkify) + eigene Checkbox-Regel | Läuft in Electron und Hermes. Auf Android wird dasselbe HTML in einer WebView gezeigt, damit beide Vorschauen gleich aussehen. Checkboxen lassen sich zeilengenau umschalten. Auf Android passen sich Tabellen der Breite an (Umbruch, Silbentrennung, notfalls kleinere Schrift), und die Vorschau ist so hoch wie ihr Inhalt; gescrollt wird nur das Blatt (27.12.2026). |
| Desktop | aktuelles stabiles Electron (in M0 festgelegt), `electron-vite`, React 19, CodeMirror 6 (Markdown), `chokidar` 4, `electron-builder` (Ziel: nur RPM), Playwright (Electron-E2E) | Standardwerkzeuge. CodeMirror ist ein schlanker, erweiterbarer Editor. chokidar ist der robuste Watcher. electron-builder erzeugt das RPM. |
| Android [F: Expo] | React Native über das **Expo SDK** (aktuelle stabile Version, gepinnt). Expo wird so genutzt: Continuous Native Generation (`expo prebuild`), Expo Modules API für das eigene Kotlin-Modul, Config-Plugins für native Einstellungen, `expo-dev-client` für Entwicklungs-Builds. **Kein Expo Go**: Expo Go kann keine eigenen nativen Module laden. **Kein EAS Build**: Releases baut GitHub Actions (siehe 10.2); für Build und Release ist kein Expo-Konto nötig. Das Konto wird nur für den Expo-MCP in der Entwicklung genutzt (2.3). | Expo ist von dir vorgegeben (F011/F014). Mit dem Expo-Modules-API lässt sich das SAF-Modul sauber einbinden; der Build bleibt mit Gradle reproduzierbar und läuft lokal wie in GitHub Actions. |
| Android-Schnellerfassung | statische App-Verknüpfung „Neue Aufgabe“ (`shortcuts.xml` über ein eigenes kleines Config-Plugin), öffnet `markdoist://capture` | F009. Kein zusätzliches Paket nötig; der Deep-Link öffnet direkt den Erfassungsdialog. |
| CI/Auslieferung | GitHub Actions: Prüfungen bei jedem Push; jeder Push auf `main` startet den Release-Workflow (F016). Er baut die signierte APK und das RPM (F017) und hängt beide an ein GitHub-Release; Obtainium verfolgt diese Releases. Repository und Secrets werden mit der GitHub CLI eingerichtet (F015). | F011. Der Signierschlüssel liegt nur als verschlüsseltes GitHub-Secret vor, nie im Repository. |
| Android-Speicher | eigenes Kotlin-Modul `saf-storage` (Expo-Modul) | Kontrolliert Baumauswahl mit `takePersistableUriPermission`, Metadatenabfragen, `"wt"`-Schreiben, Journal, MIME-Typ, Verschieben und Umbenennen. Der Umfang ergibt sich aus den Fehler- und Wiederherstellungsfällen in M1; eine feste Zeilenzahl wird nicht zugesichert. |
| Android-UI | React Navigation, FlashList, react-native-webview, `@react-native-community/datetimepicker`, react-native-gesture-handler, Maestro (E2E auf dem Emulator) | Etablierte Bausteine. Maestro kann auch den SAF-Ordnerdialog automatisieren. |
| Diktieren (4.9) | Android: `expo-audio` (Aufnahme), `expo-secure-store` (API-Schlüssel im Keystore), `expo-file-system` (Aufnahme löschen). Desktop: `MediaRecorder` im Renderer, Electron `safeStorage` und `fetch` im Main-Prozess. Seit 4.12: `@anthropic-ai/sdk` für Claude (geteilt), sherpa-onnx für die lokale Erkennung (Android: offizielles AAR in einem eigenen Expo-Modul, Desktop: `sherpa-onnx-node`) | Expo-Standardmodule für SDK 58. Claude über das offizielle SDK; sherpa-onnx ist die einzige Engine mit offiziellen Anbindungen für beide Plattformen. |
| Zustand | zustand | Klein, läuft identisch unter React DOM und React Native. |
| Konfliktansicht | `diff` (jsdiff) | Zeilendiff für die Gegenüberstellung von Varianten. |
| IDs | ULID (eigene kleine Funktion; Zufall über `crypto.getRandomValues`, auf Android über `expo-crypto`) | Stabil, sortierbar, ohne zentrale Vergabe. |
| Tests | Vitest + fast-check (Eigenschaftstests) | Prüft unter anderem, dass die Reihenfolge der Historie egal ist und dass Aktionen idempotent sind. |

**Electron-Sicherheit [V]:** `contextIsolation`, `sandbox` und kein `nodeIntegration`. Der Renderer erreicht über IPC nur ordnerbezogene Operationen. Links öffnen extern über `shell.openExternal` und nur für http(s).

### 2.3 Expo-Skills und Expo-MCP in der Umsetzung [V]

Für die Android-App nutzt die Umsetzung die Skills des Expo-Plugins und den Expo-MCP. Sie liefern aktuelle Expo-Muster und -Doku und erlauben, die laufende App im Emulator zu prüfen. Sie ändern keine Festlegung dieses Plans: [F]-Punkte und die Bibliotheksauswahl in 2.2 gehen den Standardempfehlungen der Skills vor. Will ein Skill etwas anderes (etwa `@expo/ui` statt `@react-native-community/datetimepicker` oder Expo Router statt React Navigation), wird das als [V]-Abweichung begründet und in der Abnahmenotiz festgehalten, nicht stillschweigend getauscht.

**Skills und wo sie greifen:**

| Skill | Einsatz | Meilenstein |
|---|---|---|
| `expo:expo-overview` | Einstieg vor jeder Expo-Aufgabe; gemeinsame Setup-Regeln (SDK-Pinning, `expo install` für passende Versionen) | alle mit `apps/mobile` |
| `expo:expo-upgrade` | SDK-Version wählen und pinnen, Abhängigkeiten mit `expo install --check` abgleichen, spätere SDK-Updates | M0, laufend |
| `expo:expo-dev-client` | lokaler Development-Build im Emulator (nur der lokale Teil; TestFlight/EAS entfällt) | M0, M1 |
| `expo:expo-module` | Kotlin-Modul `saf-storage` mit der Expo Modules API; Config-Plugins (App-Verknüpfung, `shortcuts.xml`, Manifest) | M1, M5 |
| `expo:expo-native-ui` | Android-gerechte Oberfläche, Farben, Bedienelemente, hell/dunkel | M5, M6 |
| `expo:expo-design-system` | gemeinsame Tokens und Bausteine, damit alle Ansichten einheitlich wirken | M5, M6 |
| `expo:expo-ui` | Prüfung, ob `@expo/ui` (Jetpack Compose) für Auswahl, Schalter, Menüs oder Bottom-Sheets besser passt; Abweichung von 2.2 nur wie oben beschrieben | M5, M6 |
| `expo:expo-animation` | Wischgesten und Rückmeldungen mit Gesture Handler und Reanimated | M5 |
| `expo:expo-skill-feedback` | Rückmeldung an Expo, wenn ein Skill fehlt, irreführt oder sich nicht bewährt hat | bei Bedarf |

Nicht genutzt: alle `eas-*`-Skills (kein EAS Build, Update, Hosting, Workflows oder EAS-Simulator, siehe 10.2), `expo-router` und `expo-project-structure` (Navigation und Ordnerstruktur sind in 2.1/2.2 festgelegt), `expo-app-clip` und `expo-brownfield` (kein iOS, keine native Bestandsapp), `expo-data-fetching` (die App arbeitet ohne Netzwerk; die zwei Aufrufe des Diktierens in 4.9 laufen mit einfachem `fetch`).

**Expo-MCP (`plugin:expo:expo`):**
- **Genutzt (Server):** `search_documentation` und `read_documentation` für aktuelle Expo-Doku, bevor Expo-APIs, Config-Plugins oder Prebuild-Einstellungen geschrieben werden; `add_library` als Alternative zu `pnpm expo install`.
- **Genutzt (lokal, ab SDK 54):** `automation_take_screenshot`, `automation_tap`, `automation_find_view`, `collect_app_logs` und `open_devtools` gegen den Development-Build im API-36-Emulator. Damit prüft die Umsetzung Oberflächenänderungen während der Entwicklung selbst. Interaktive Elemente erhalten dafür stabile `testID`s, die auch Maestro nutzt. Lokale Werkzeuge gibt es auf Linux nur für Android; das passt zum Ziel.
- **Nicht genutzt:** `build_*`, `workflow_*`, `simulator_*`, `sandbox_*`, `observe_*`, `testflight_*`, `appstore_*`, `playstore_*` und `usage_budget_*`. Sie gehören zu EAS bzw. den Stores, die der Plan ausschließt.
- **Abnahme bleibt bei Maestro:** MCP-Screenshots und -Taps ersetzen die Maestro-Flows nicht. Abnahmekriterien gelten erst mit grünen Maestro-Flows.
- **Datenschutz:** Lokale Screenshots und Logs laufen über den Expo-Server zurück zum Werkzeug. Im Emulator werden deshalb nur Testdaten verwendet, nie deine echten Aufgaben.
- **Keine Abhängigkeit der Auslieferung:** `expo-mcp` ist nur Entwicklungsabhängigkeit. CI, Release-Workflow und die gebaute APK brauchen weder das Paket noch ein Expo-Konto. Fällt der MCP aus, geht die Umsetzung ohne ihn weiter (Doku im Browser, Prüfung über Maestro und adb).

## 3. Dateiformat

### 3.1 Ordner und Dateien

- **Aufgabenordner [F]:** frei wählbar. Eingelesen wird **nur die oberste Ebene** (F003). Unterordner werden nicht durchsucht, neue Aufgaben entstehen immer in der obersten Ebene.
- **Erkennung [V]:**
  - Jede `.md`-Datei mit einer YAML-Frontmatter (Mapping) gilt als Aufgabe.
  - Dateien ohne Frontmatter erscheinen unter „Probleme → Nicht erkannte Dateien“. Die Aktion „Als Aufgabe übernehmen“ schreibt dort ausdrücklich eine Frontmatter.
  - Versteckte Dateien und Ordner (Name beginnt mit `.`) werden ignoriert.
  - Konfliktkopien des Sync-Programms werden als Konfliktvariante behandelt, nicht als eigene Aufgabe (7.4).
- **Dateiname [F, F002]:** Ein lesbarer Name wird bei der Erstellung aus dem Titel gebildet, z. B. `Zahnarzttermin vereinbaren.md`. Wegen Sonderzeichen kann er vom Titel abweichen; maßgeblich ist immer `title` im YAML.
  - Bereinigung:
    - Folgende Zeichen werden entfernt: `/ \ : * ? " < > |` sowie Steuerzeichen und `# ^ [ ]` (stören Obsidian-Links).
    - Unicode wird nach NFC normalisiert.
    - Führende und abschließende Punkte und Leerzeichen werden gekürzt.
    - Der Name ist höchstens 100 Zeichen lang.
    - Zusätzlich höchstens 240 UTF-8-Bytes einschließlich Kollisionssuffix und `.md`; ohne ein Unicode-Zeichen zu zerschneiden kürzen. Wird der bereinigte Name leer, `Aufgabe <kurze ID>.md` verwenden.
  - Bei einer Namenskollision wird eine Zahl angehängt: `… 2.md`.
  - Ändert sich der Titel, wird die Datei **nicht** automatisch umbenannt. Dafür gibt es die ausdrückliche Aktion „Dateinamen an Titel angleichen“.
  - Maßgeblich für den Titel ist immer `title` im YAML.
- **Papierkorb [F, F004]:** `.todo-trash/` im Aufgabenordner. Der Ordner wird mitsynchronisiert, dadurch ist Wiederherstellen auf allen Geräten möglich. Obsidian ignoriert Punkt-Ordner. Endgültig gelöscht wird nur über „Papierkorb leeren“. Automatisches Löschen nach einer Frist ist eine mögliche spätere Erweiterung, in v1 aber nicht vorgesehen.
- **Synchronisierbare Nutzerdaten [F, F007]:** In v1 entstehen keine. Es gibt keine manuelle Reihenfolge und daher keine Zusatzdateien außer dem Papierkorb.
- **Technische Caches** liegen nur im App-Datenverzeichnis, nie im Aufgabenordner (Desktop: `~/.config/markdoist/`, Android: app-privater Speicher).
- **Vorhandene Dateien [F, F013]:** Es gibt keinen Import beim Start. Von Hand hinzugefügte Dateien werden tolerant gelesen (Standards siehe 3.2) und erst bei einer Nutzeraktion geschrieben.

### 3.2 YAML-Schema

| Feld | Typ / Werte | Pflicht? | Bedeutung | Lese-Standard bei Fehlen [V] | Herkunft |
|---|---|---|---|---|---|
| `id` | ULID-String | geschrieben immer | stabile Identität, bleibt bei Umbenennen und Verschieben gleich | temporäre, ordnerbezogene Identität aus der Dateireferenz. Die App vergibt eine echte ULID erst beim ersten **aktiven** Schreiben. | [V] |
| `format_version` | positive Ganzzahl, zunächst `1` | bei neuen Dateien | Version der von Markdoist interpretierten Semantik | fehlt = tolerant gelesene Altfassung, siehe unten | [V] |
| `title` | String | geschrieben immer | maßgeblicher Titel | Dateiname ohne `.md`, mit Hinweis | [F] |
| `status` | `open` \| `in-progress` \| `done` | geschrieben immer | Zustand. Bei einer Serie: `done` = Serie beendet (gesetzt nur über die Serienknöpfe, Entscheidung 18.10.2026) | `open`. Unbekannter Wert (z. B. `waiting`): wird als offen gelistet, Warnsymbol, Rohwert bleibt erhalten. | [F]-Feld, Werte [V] |
| `priority` | `none` \| `low` \| `normal` \| `high` | geschrieben immer | Priorität | `none`. Unbekannter Wert: `none` + Hinweis, Rohwert bleibt. | [F]-Feld, Werte [V] |
| `inbox` | YAML-Boolean `true`/`false` | geschrieben immer | Eingangszustand | `true` bei offenen Aufgaben (extern angelegte Dateien gehen nicht verloren). Nicht-Boolean (z. B. `"yes"`): `true` + Hinweis. | [V] |
| `due` | Datum `YYYY-MM-DD` oder lokale Datumszeit `YYYY-MM-DDTHH:mm` | optional | Frist | keine Frist. Ungültiger Wert: wird ignoriert, Hinweis, bleibt unverändert. | [F] |
| `scheduled` | wie `due` | optional | geplanter Bearbeitungstag | wie `due` | [F] |
| `recurrence` | RRULE-Wert nach RFC 5545 **ohne** DTSTART, z. B. `FREQ=WEEKLY;BYDAY=MO` | optional | Regel; vorhanden = Serie | keine Serie. Präfix `RRULE:` und die TaskNotes-Form `DTSTART:…;FREQ=…` werden gelesen und nicht umgeschrieben. | [F]-Feld, Form [V] |
| `recurrence_dates` | Liste von Daten `YYYY-MM-DD` | statt `recurrence` bei einer Serie mit fester Terminliste (5.7) | die Termine der Serie; vorhanden = Serie | keine Serie. Zusammen mit `recurrence`, mit Uhrzeiten oder ungültigen Einträgen: Probleme, Serienaktionen gesperrt, Rohwert bleibt. | [V], Entscheidung 28.10.2026 |
| `recurrence_revision` | ULID-String | bei neu angelegter/geänderter Serie | Identität des aktiven Serienabschnitts; neue Regel oder neue Begrenzung = neue Revision | temporäre Alt-Revisionskennung; wird erst bei einer ausdrücklichen Serienaktion materialisiert | [V] |
| `recurrence_archive` | Liste abgeschlossener Abschnitts-Snapshots, siehe 5.1 | optional | frühere Regeln mit ihrer Historie; zählen nicht im aktiven Abschnitt | leer | [V], erhält die Historie nach [F] |
| `recurrence_start` | Datum oder lokale Datumszeit | bei Serie | Beginn des Regelrasters (DTSTART). Eine Uhrzeit hier ist die feste Uhrzeit jedes Vorkommens (F005, 5.1). | DTSTART aus `recurrence` → `recurrence_instance` → Datum des Bezugsfelds → Datum aus `dateCreated`; bei fester Terminliste der erste Listentermin (5.7) | [V] |
| `recurrence_anchor` | `calendar` \| `completion` | bei Serie | Wiederholungsart: Kalenderrhythmus oder ab Erledigung | `calendar` | [F]-Konzept, Werte [V] |
| `recurrence_field` | `due` \| `scheduled` | bei Serie | welches Aufgabenfeld die Serie fortschreibt | `due`, wenn `due` gesetzt ist, sonst `scheduled` | [V] |
| `recurrence_offset_days` | Ganzzahl | optional | Abstand des **anderen** Datumsfelds zum Vorkommen in Kalendertagen (negativ = davor) | fehlt es und sind beide Felder gesetzt, wird der Abstand beim Fortschreiben aus den aktuellen Werten abgeleitet (5.3) | [V] |
| `recurrence_field_shift_days` | Ganzzahl | optional, bei Müllabfuhr-Serien `-1` | Versatz des **Bezugsfelds** zum Vorkommen in Kalendertagen (negativ = davor). Das Vorkommen K bleibt der Termin selbst, nur das Datum im Bezugsfeld ist K plus Versatz (4.7, 5.7). Verlangt `format_version: 3`. | 0: Bezugsfeld am Vorkommen | [V], Wunsch 09.12.2026 |
| `recurrence_instance` | Vorkommensschlüssel (Datum innerhalb einer Revision) | bei laufender Serie | regulärer Termin des aktuell offenen Vorkommens; bei Ende ohne Folgetermin bleibt der letzte Schlüssel stehen. Einzelverschieben ändert ihn nicht. | Datum des Bezugsfelds, sonst erstes Regelvorkommen ab `recurrence_start`; fehlende Grundlage = Diagnose, niemals stillschweigend heute | [V] |
| `complete_instances` | Liste von Vorkommensschlüsseln | optional | erledigte Vorkommen des aktiven Abschnitts | leer. Reihenfolge und Duplikate haben keine Bedeutung. | [F]-Prinzip |
| `skipped_instances` | Liste von Vorkommensschlüsseln | optional | übersprungene Vorkommen. Zukünftige Einträge wirken als Ausnahmen. | leer | [F]-Prinzip |
| `last_completed_at` | Zeitstempel mit Offset | optional | tatsächlicher Zeitpunkt der letzten Vorkommenserledigung im aktiven Abschnitt; wird nur bei neuer Erledigung gesetzt | fehlt. Erster Termin einer neuen Serie = `recurrence_start`; bei inkonsistenter Historie keine erfundene Erledigungsbasis (5.2). | [F] (in deiner Ausgangsbeschreibung vorgeschlagen; bleibt trotz F006, siehe 5.5) |
| `kind` | `list` \| `dev-list` \| `dev-item` | bei Listen und Programmieren | Liste (4.6), Programmier-Liste bzw. deren Eintrag (4.8) statt Aufgabe | Aufgabe; ein anderer Wert bleibt erhalten und wird ignoriert | [V], Entscheidungen 26.10. und 03.11.2026 |
| `dev_list` | ULID-String | bei `kind: dev-item` | ID der Programmier-Liste, zu der der Eintrag gehört (4.8) | fehlt oder unbekannt: Eintrag steht unter „Ohne Liste“ | [V], Entscheidung 03.11.2026 |
| `waste_type` | String | bei Müllabfuhr-Serien | Abfuhrart so, wie sie im Titel der ICS-Termine steht (Leerraum zusammengefasst), z. B. `Restabfallbehaelter 120 l`. Kennzeichnet die Serie für die Müllabfuhr-Ansicht und ist der Schlüssel für den nächsten Import (4.7). | keine Müllabfuhr-Serie | [V], Entscheidung 28.10.2026 |
| `dateCreated` | Zeitstempel mit Offset | geschrieben immer | Erstellzeitpunkt | unbekannt. Sortierung fällt auf die Datei-mtime zurück. | [V] |
| `dateModified` | Zeitstempel mit Offset | geschrieben immer | letzte Änderung **durch die App** | unbekannt | [V] |
| `completedDate` | Zeitstempel mit Offset | bei `done` | Abschluss einer Einzelaufgabe bzw. Ende einer Serie | `dateModified`, sonst mtime | [V] |
| *alle anderen* | beliebig | – | bleiben byte-genau erhalten (z. B. `tags`, `aliases`, Kommentare) | – | [F] |

Die Feldnamen folgen deinen Vorschlägen. Dadurch mischen sie camelCase (`dateCreated`) und snake_case (`complete_instances`) [V].

**Formatversion und ältere Leser [V]:** Neue Dateien erhalten `format_version: 1`. Versionslose Dateien bleiben beim Lesen und bei unabhängigen Feldänderungen unverändert; eine ausdrückliche Serienaktion übernimmt sie nach validierter Vorschau in Version 1. Eine höhere als die unterstützte Formatversion oder eine unbekannte Struktur in den Serienfeldern führt zum schreibgeschützten Anzeigen unter Probleme, auch für Body-Änderungen. Kein automatisches Downgrade. Künftige semantische Erweiterungen, etwa mehrere Vorkommen pro Tag, benötigen eine neue Formatversion und Migrationstests; sie sind nicht pauschal „ohne Formatbruch“. Dateien werden als valides UTF-8 verarbeitet; bei ungültiger Kodierung kein Schreiben. **Formatversion 2** (28.10.2026) = Version 1 plus Serien mit fester Terminliste (5.7). Nur Dateien mit `recurrence_dates` werden mit `format_version: 2` geschrieben, alle anderen bleiben bei 1. Ein App-Stand, der nur Version 1 kennt, zeigt solche Dateien schreibgeschützt, statt eine Abfuhrart beim Abhaken als Einzelaufgabe zu erledigen. **Formatversion 3** (09.12.2026) = Version 2 plus `recurrence_field_shift_days`; nur Dateien mit diesem Feld tragen 3. Ein Stand, der nur Version 2 kennt, zeigt sie schreibgeschützt, statt die Müllabfuhr-Frist beim Abhaken wieder auf den Abholtag zu legen. Die spätere Formatdokumentation beschreibt auch die vollständige Struktur von `recurrence_archive` aus 5.1.

Schreibweise beim Neuanlegen [V]:
- Reihenfolge der Felder: id, format_version, title, status, priority, inbox, due, scheduled, recurrence…, complete_instances, skipped_instances, last_completed_at, dateCreated, dateModified, completedDate. Bei fester Terminliste steht `recurrence_dates` an Stelle von `recurrence`, `waste_type` folgt auf `recurrence_instance` (5.7).
- Neue Felder in bestehenden Dateien werden am Ende der Frontmatter angehängt. Bestehende Felder werden nie umsortiert.
- Die App schreibt Historienlisten aufsteigend sortiert, damit sie lesbar bleiben. Beim Lesen spielt die Reihenfolge keine Rolle.

### 3.3 Datums- und Zeitwerte [V]

- **Datum** `2026-10-14`: ein Kalendertag ohne Zeitzone. Er wird nie in `Date`/UTC umgewandelt.
- **Lokale Datumszeit** `2026-10-14T17:00`: Wanduhrzeit des Geräts, ohne Offset („floating“). „Montag 9:00“ bleibt so über Sommer- und Winterzeit hinweg 9:00 Uhr.
  - Bewusste Abweichung von TaskNotes, das DTSTART in UTC (`Z`) speichert: Eine UTC-Bindung würde lokale Termine bei jeder Zeitumstellung um eine Stunde verschieben.
  - Werte mit Offset oder `Z` in `due`/`scheduled` (etwa von anderen Werkzeugen) werden gelesen, für die Anzeige in lokale Wanduhrzeit umgerechnet und unverändert gelassen, solange niemand sie bearbeitet.
- **Zeitstempel** (`dateCreated`, `dateModified`, `completedDate`, `last_completed_at`): `2026-10-12T08:14:03+02:00`, also ein Instant mit lokalem Offset zum Schreibzeitpunkt.
- **„Heute“** ist das lokale Kalenderdatum der Geräteuhr. Es wird um Mitternacht, beim Zurückwechseln in die App, bei Uhr-/Zeitzonenwechsel und beim Neueinlesen neu ausgewertet. Der Kern erhält Uhr und Gerätezone ausdrücklich als Eingaben. Überfällig-Anzeigen mit Uhrzeit werden zusätzlich am nächsten Fristzeitpunkt aktualisiert.
- **Überfällig:**
  - `due` als Datum: überfällig ab dem Folgetag. Die Frist gilt bis zum Ende des Tages.
  - `due` mit Uhrzeit: die gespeicherte Wanduhrzeit in der aktuellen Gerätezone einmal eindeutig auflösen und mit dem aktuellen Instant vergleichen; überfällig bei `jetzt > Frist-Instant`. Bei importierten Werten mit Offset gilt deren eindeutiger Instant, bis der Nutzer sie in eine lokale Frist ändert.
- **Sommerzeit:**
  - Nicht existierende Uhrzeiten werden auf den ersten gültigen Zeitpunkt nach der Zeitlücke gelegt: in `Europe/Berlin` am 28.03.2027 wird 02:30 zu 03:00 aufgelöst. Sie gelten ab diesem Übergang als verstrichen. Das ist eine ausdrückliche Produktregel; Temporals Standardverschiebung auf 03:30 genügt dafür nicht.
  - In der doppelt vorkommenden Stunde im Herbst gilt der frühere Instant. Eine Frist um 02:30 am 31.10.2027 bleibt nach dem ersten Überschreiten auch im zweiten Durchlauf um 02:15 überfällig. Dafür sind die Zeitzonenregeln nötig, nicht nur ein Vergleich von Stunden und Minuten.
  - Auflösung und Vergleich werden auf beiden Plattformen gleich getestet; für reine Datumswerte und das Kalender-Regelraster wird weiterhin keine UTC-Umrechnung verwendet.
- **Reisen:** Termine folgen der Zeitzone des jeweiligen Geräts (floating). Unterschiedliche Gerätezeitzonen werden nicht abgeglichen.
- **Wochenbeginn:** Montag (`WKST=MO`). Anzeige deutsch, z. B. `Mo, 12.10.2026`, `17:00`.

### 3.4 Beispieldateien

**a) Neue Eingangsaufgabe** – `Zahnarzttermin vereinbaren.md`
```markdown
---
id: 01K7C9V3QH2T8M4N6P0R5S1W9X
format_version: 1
title: Zahnarzttermin vereinbaren
status: open
priority: none
inbox: true
dateCreated: 2026-10-12T08:14:03+02:00
dateModified: 2026-10-12T08:14:03+02:00
---
Praxis Dr. Weber anrufen (0221 123456): Kontrolle und Zahnreinigung.
```

**b) Kalenderwiederholung** – `Wochenrückblick.md`

Jeden Freitag fällig, geplant jeweils am Donnerstag davor. Die Datei enthält ein unbekanntes Feld und einen Kommentar.

- 09-18 übersprungen (Urlaub).
- Das Vorkommen 10-02 wurde verspätet am Sa 10.10. erledigt. Weiter ging es deshalb zum nächsten zukünftigen Termin 10-16.
- 10-09 ist damit versäumt und steht weder in `complete_instances` noch in `skipped_instances`.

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
  - 2026-09-11
  - 2026-09-25
  - 2026-10-02
skipped_instances:
  - 2026-09-18
last_completed_at: 2026-10-10T10:32:00+02:00
tags: [routine]   # unbekanntes Feld, bleibt erhalten
dateCreated: 2026-09-01T19:02:11+02:00
dateModified: 2026-10-10T10:32:00+02:00
---
## Ablauf
- [ ] Erledigtes der Woche durchsehen
- [ ] Eingang leeren
- [ ] Nächste Woche grob planen

Notizen bleiben beim Fortschreiben erhalten.
```

Wird das Vorkommen 10-16 erst am Mo 19.10. erledigt, ergibt sich:
- `complete_instances` erhält 2026-10-16.
- Das nächste Vorkommen ist das erste nach max(10-16, 10-19), also **Fr 23.10.**: `due: 2026-10-23`, `scheduled: 2026-10-22` (Abstand −1).
- `recurrence_instance` wird 2026-10-23.
- Die Checkboxen werden auf `[ ]` zurückgesetzt.

**c) When-done-Wiederholung** – `Bettwäsche wechseln.md`

Vierzehn Tage nach der tatsächlichen Erledigung. Die Serie ist an `scheduled` gebunden und hat keine Frist.
- Das Vorkommen 09-05 wurde am 07.09. erledigt, daraus folgte 09-21.
- Das Vorkommen 09-21 wurde verspätet am 03.10. erledigt, daraus folgte **17.10.** (03.10. + 14).

```markdown
---
id: 01K6B2N8R4T6V8X0Z2C4E6G8J0
format_version: 1
title: Bettwäsche wechseln
status: open
priority: low
inbox: false
scheduled: 2026-10-17
recurrence: FREQ=WEEKLY;INTERVAL=2
recurrence_revision: 01K6B2N8R4T6V8X0Z2C4E6G8J1
recurrence_start: 2026-09-05
recurrence_anchor: completion
recurrence_field: scheduled
recurrence_instance: 2026-10-17
complete_instances:
  - 2026-09-05
  - 2026-09-21
last_completed_at: 2026-10-03T18:20:00+02:00
dateCreated: 2026-09-02T21:40:00+02:00
dateModified: 2026-10-03T18:20:00+02:00
---
Bezüge im Schrank links, oberstes Fach.
```

**d) Regeländerung: noch fünfmal, bisherige Historie behalten [F]**

Eine Montagsserie hat bereits die Vorkommen 28.09. und 05.10.2026 erledigt. Am 12.10. wird im Editor „noch fünfmal, jeden Montag, Beginn 12.10.“ gespeichert:
- Der bisherige Abschnitt einschließlich seiner beiden Erledigungen wird unter `recurrence_archive` abgelegt.
- Der aktive Abschnitt erhält eine neue `recurrence_revision`, `recurrence: FREQ=WEEKLY;BYDAY=MO;COUNT=5`, `recurrence_start: 2026-10-12`, `recurrence_instance: 2026-10-12` und leere C/S-Listen; `last_completed_at` des alten Abschnitts zählt nicht weiter.
- Seine fünf Kalendertermine sind **12.10., 19.10., 26.10., 02.11. und 09.11.2026**. Der erste angezeigte Termin ist bereits einer der fünf, kein zusätzliches sechstes Vorkommen.
- Nach fünf regulären Erledigungen enthält die gemeinsame Historienansicht sieben erledigte Vorkommen; für das neue COUNT zählen nur die fünf im aktiven Abschnitt. Bei Completion werden entsprechend fünf neue Erledigungen gezählt; die künftigen Termine hängen von deren tatsächlichen Tagen ab.

## 4. Regeln für Ansichten und Grundaktionen

### 4.1 Eingang [F]/[V]

- Ansicht „Eingang“: alle Aufgaben mit `status ≠ done`, wirksamem `inbox = true` und **ohne** wirksames `due`/`scheduled` [F, 09.11.2026]. Der Eingang ist die Sammelstelle für noch nicht zugeteilte Aufgaben; ein Termin gilt als Zuteilung.
- **Erfassen** [F]: Die Schnellerfassung braucht nur einen Titel; eine Notiz ist optional. Erfasst wird von jeder Ansicht aus per Taste oder Plus-Button. Die neue Datei erhält:
  - `inbox: true`, `status: open`, `priority: none`;
  - **kein** `due`/`scheduled`, auch nicht bei Erfassung aus „Heute“. Ausnahme: Der Titel nennt selbst einen Termin („heute“, „jeden Tag“), siehe 4.14.
- Setzt der Nutzer ausdrücklich einen Termin (über „Erfassen & bearbeiten“ oder direkt danach im Detail), bleibt `inbox: true` in der Datei. Die Aufgabe verschwindet aus dem Eingang und steht in Geplant und, falls zutreffend, in Heute [F, 09.11.2026; vorher „Eingang **und** Heute“]. Wird der Termin entfernt, steht sie wieder im Eingang.
- Das Kennzeichen „Eingang“ in Zeilen und im Detail folgt der Ansicht: Eine Aufgabe mit `inbox: true` und Termin trägt kein Kennzeichen „Eingang“; im Detail heißt der Zustand dann „Geplant“. „Einsortiert“ bleibt wählbar und setzt `inbox: false`.
- **„Einsortiert“** (Aus Eingang entfernen) setzt `inbox: false`, und nur diese Aktion tut das. „Zurück in den Eingang“ setzt ausdrücklich `inbox: true` [V].
- Termin setzen, ändern oder entfernen ändert `inbox` nie [F]. Erledigen und Wiederöffnen ändern `inbox` ebenfalls nicht [V].
- Das Fortschreiben einer Serie ändert `inbox` nie [F].
- Sortierung [V]: neueste zuerst (`dateCreated`), umschaltbar.

### 4.2 Heute [F]/[V]

Zwei Bereiche auf einer Seite. Jede Aufgabe erscheint höchstens einmal [F-Startvorschlag übernommen].

| Bereich | Bedingung | Sortierung [V] |
|---|---|---|
| **Fällig** | `status ≠ done` und Datumsteil von `due` ≤ heute | Überfällige zuerst (`due` aufsteigend), dann Priorität absteigend, dann Titel |
| **Geplant** | `status ≠ done`, Datumsteil von `scheduled` ≤ heute, nicht in „Fällig“. Untergruppen „Heute eingeplant“ und „Früher eingeplant“ (scheduled < heute) | Aufgaben mit `due` zuerst (`due` aufsteigend), dann `scheduled` aufsteigend, Priorität, Titel |

- Fristen gehen in „Heute eingeplant“ und „Früher eingeplant“ vor (Wunsch vom 10.11.2026): Eine eingeplante Aufgabe mit künftiger Frist steht über allen Aufgaben, die nur ein Planungsdatum haben, auch wenn deren Planungsdatum früher liegt. So verschwindet eine Frist nicht unter einer langen Liste von „irgendwann“-Aufgaben, bis sie fällig ist.
- Datumsanzeige in der Aufgabenzeile [F, 26.11.2026, `.fragen/2026-11-26-2324-datumsanzeige.md`], überall auf Desktop und Android: Die Frist steht vorne mit Kalendersymbol und Farbstufe. Liegt sie in der Zukunft, steht „bis“ davor, ab übermorgen dazu die verbleibenden Tage in Klammern („bis morgen“, „bis Donnerstag (6d)“, „bis 3. Dez (7d)“) [F, 27.11.2026]. Heute fällige und überfällige Fristen zeigen „Heute“ bzw. „Gestern“/Datum wie bisher. Das Planungsdatum steht nur bei Aufgaben ohne Frist in der Zeile, klein und grau ohne Symbol („ab heute“, „ab 20. Nov“); so sieht man, seit wann sie offen sind. Hat die Aufgabe eine Frist, entfällt es in der Zeile überall, auch unter „Fällig“: „bis Donnerstag (5d)“ sagt schon, dass sie geplant ist, und der Beginn steht im Detail [Wunsch vom 09.12.2026]. Es bekommt nie eine Farbstufe, damit Grün immer „heute fällig“ heißt.
- Eine überschrittene Frist bekommt die Kennzeichnung „überfällig“. Ein verstrichenes `scheduled` gilt **nicht** als überfällig; es erscheint nur in „Früher eingeplant“.
- Aufgaben in Heute haben immer einen Termin und stehen darum nie im Eingang (4.1); ein Kennzeichen „Eingang“ entfällt hier seit 09.11.2026.
- Bei einer Serie zählt das wirksame aktuelle Vorkommen (5.2).
- Aufgaben ohne `due` und `scheduled` erscheinen nur im Eingang (falls `inbox`) bzw. unter Alle offenen.
- Ungültige Datumsfelder werden einzeln ignoriert und unter Probleme gemeldet. Ein gültiges `scheduled: heute` erscheint weiterhin in Geplant, auch wenn `due` ungültig ist; ein gültiges heutiges `due` entsprechend in Fällig. Erst ohne gültigen passenden Termin fehlt die Aufgabe in Heute. Für unklare Serienfortschreibung gilt die ausdrückliche Sperre aus 5.2.

### 4.2a Geplant [F]/[V] (09.11.2026)

- Alle Aufgaben mit `status ≠ done` und wirksamem `due` oder `scheduled`, unabhängig von `inbox`. Listen und Programmieren nie. Bei Serien zählt das wirksame aktuelle Vorkommen (5.2); eine Serie in Klärung ohne Vorschlag hat keinen Termin.
- Gruppiert nach dem früheren der beiden Daten: zuerst „Früher“ (vor heute, verstrichene Fristen behalten ihre Kennzeichnung „überfällig“), dann „Heute“, „Morgen“ und je weiterer Tag eine Gruppe „Mi 11.11.“ (Jahr nur, wenn abweichend). Leere Gruppen entfallen.
- Sortierung in der Gruppe: früheres Datum, dann `due`, `scheduled`, Priorität, Titel. Filter und wählbare Sortierung (4.3) wirken innerhalb der Gruppen.
- Eine Aufgabe kann zugleich in Heute und Geplant stehen; Geplant ist die vollständige Terminübersicht.

### 4.3 Weitere Ansichten [V]

- **Alle offenen Aufgaben:** alle Aufgaben mit `status ≠ done`, einschließlich der Eingangsaufgaben (mit Kennzeichen) und der geplanten.
  - Standardsortierung: `due` aufsteigend (ohne Frist zuletzt), dann `scheduled`, Priorität, Titel.
  - Über Filter „Eingang: nein“ bleiben einsortierte Aufgaben ohne Termin dauerhaft auffindbar.
- **Erledigt:**
  - Erledigte Einzelaufgaben und beendete Serien, nach `completedDate` absteigend.
  - Darunter „Erledigte Vorkommen (letzte 30 Tage)“, abgeleitet aus den Vorkommensdaten der aktiven und archivierten C-Listen (5.5), nicht aus unbekannten tatsächlichen Erledigungszeitpunkten.
- **Probleme:** wird nur angezeigt, wenn nicht leer. Enthält ungültige Dateien, nicht unterstützte Werte und Regeln, Konflikte, doppelte IDs und nicht erkannte Dateien.

**Filter** (in jeder Ansicht kombinierbar; UND zwischen Merkmalen, ODER innerhalb einer Mehrfachauswahl):
- Status
- Priorität
- Eingang (egal/ja/nein); „ja“ heißt: steht im Eingang (4.1), also `inbox: true` ohne Termin
- `due` (egal / keine / überfällig / heute / nächste 7 Tage / Zeitraum)
- `scheduled` (egal / keine / früher eingeplant / heute / nächste 7 Tage / Zeitraum); die Option heißt ausdrücklich nicht „überfällig“
- Wiederholung (egal / keine / Kalender / ab Erledigung / fehlerhaft)

**Filter zum Antippen am Desktop** (Entscheidung 21.12.2026): Im Menü „Anzeige“ sind Sortierung und Filter Chips statt Auswahlfelder und Kästchen, die Richtung ist ein Umschalter. „Egal“ heißt: nichts angetippt; erneutes Antippen hebt die Auswahl auf. Aktive Filter stehen als entfernbare Chips neben der Aufgabenzahl, auch in den Übersichten von Listen und Programmieren.

Das Filtermodell ist ein serialisierbares Objekt. Gespeicherte eigene Listen (gespeicherte Filter) sind nicht Teil von v1, lassen sich aber später ohne Umbau ergänzen. Sie sind nicht dasselbe wie die Abhaklisten aus 4.6.

**Sortierung:** Fälligkeit, Planung, Priorität (high > normal > low > none), Titel (deutsche Sortierfolge), Erstelldatum. Leere Werte stehen immer zuletzt.

**Suche:**
- Erfasst Titel und Markdown-Inhalt.
- Groß-/Kleinschreibung und diakritische Zeichen werden ignoriert („Bettwasche“ findet „Bettwäsche“, „ss“ findet „ß“).
- Mehrere Wörter: alle müssen vorkommen.
- Titeltreffer stehen vor Inhaltstreffern.
- Standard: nur offene Aufgaben, umschaltbar auf „inkl. erledigt“.
- Umsetzung ohne Suchbibliothek: In-Memory-Suche über normalisierten Text. Bei einigen Tausend Dateien reicht das in Millisekunden.

### 4.4 Erledigen, Wiederöffnen, Löschen [V]

- **Einzelaufgabe erledigen:** `status: done` und `completedDate: <jetzt>`.
- **Wiederöffnen:** `status: open`, `completedDate` wird entfernt.
- Ein bereits erfüllter Zielzustand ist ein No-op, auch bei Zeitstempeln. Die Regeln für Wiederöffnen einer Serie stehen in 5.4.
- **Löschen:** Die Datei wandert in den Papierkorb `.todo-trash/` [F, F004]. „Wiederherstellen“ verschiebt sie zurück; bei Namenskollision wird eine Zahl angehängt.
- **Undo:**
  - Aufgaben-Undo bzw. „Rückgängig“ im Verlauf stellt den exakten vorherigen Dateiinhalt und bei Dateioperationen den vorherigen Ort/Namen wieder her. Rücknahme einer Neuanlage legt die Datei in den Papierkorb; sie wird nicht unwiederbringlich gelöscht. „Papierkorb leeren“ ist ausdrücklich endgültig und hat kein Undo.
  - Bedingung: Die Datei ist seitdem unverändert (Hash-Vergleich).
  - Das Undo-Journal ist gerätelokal, umfasst die letzten 50 Aktionen und überdauert einen Neustart.
  - **Verlauf** (Entscheidung 28.10.2026): eigener Punkt im Drei-Punkte-Menü (Android) bzw. in der Seitenleiste (Desktop), statt eines „Rückgängig“-Knopfs in der Meldung. Er zeigt die Einträge des Undo-Journals, neueste zuerst und nach Tagen gruppiert, je mit Art der Aktion, Uhrzeit und Titel; jeder Eintrag lässt sich einzeln zurücknehmen. Gesperrt mit Hinweis sind Einträge, auf deren Datei eine neuere Aktion im Journal folgt („Erst die neuere Aktion zurücknehmen“), deren Datei sich seitdem anders geändert hat oder die es nicht mehr gibt. Zurückgenommene Einträge bleiben als „Zurückgenommen“ sichtbar (höchstens die letzten 20). Desktop behält zusätzlich Ctrl+Z und den Knopf in der Kopfleiste für die letzte Aktion.
- **Detailansicht:** Formularfelder für alle Kernfelder, Markdown-Editor und Vorschau.
  - Textänderungen werden automatisch gespeichert, 1,5 s nach der letzten Eingabe und beim Verlassen.
  - Ein gerätelokaler Entwurf wird bereits während der Eingabe fortlaufend gesichert, unabhängig vom verzögerten Schreiben in die Markdown-Datei (7.6). „Gespeichert“ wird erst nach erfolgreichem Dateischreiben angezeigt.
  - Jede tatsächliche App-Änderung setzt `dateModified`; No-ops und die exakte Wiederherstellung durch Undo sind ausgenommen.
- **Status `in-progress`:** wird bei einer Serie beim Fortschreiben auf `open` zurückgesetzt.
- **Rückmeldung beim Abhaken** (Desktop und Android, gemeinsamer Ablauf `completionFlow` in `packages/app`):
  - Der Haken zeigt sofort den Zielzustand mit kurzem Aufspringen; das Schreiben startet im selben Moment.
  - Die Liste bleibt stehen, bis die Zeile fertig ist: Haken mindestens 250 ms halten, Zeile 150 ms ausblenden, Lücke 220 ms einklappen, die Zeilen darunter rücken nach.
  - Bleibt die Aufgabe nach dem Schreiben in der Ansicht (Serie in Alle oder Eingang), geht nur der Haken zurück. Schlägt das Schreiben fehl, springt die Zeile zurück und die Fehlermeldung erscheint (7.6).
  - Desktop (21.12.2026): Statt des Aufspringens füllt sich der Kreis von innen, der Haken zeichnet sich und ein Strich läuft durch den Titel. Die Zeiten des Ablaufs bleiben gleich. Kommt eine Zeile durch „Rückgängig“ oder eine Erfassung hinzu, klappt sie weich auf. Bereits ausgeblendete Zeilen bleiben weg, auch wenn gleich danach eine weitere abgehakt wird.
  - Bei reduzierter Bewegung (System-Einstellung) entfallen Halten, Aufspringen und Einklappen.
- **Rückmeldung beim Anlegen und Löschen** (Desktop und Android, im `Repository`; Entscheidung 28.10.2026):
  - Eine neue Aufgabe oder Liste steht sofort in der Ansicht, das Erfassungsblatt schließt bzw. die Liste oder das Detail öffnet sich sofort; geschrieben wird im Hintergrund. Aktionen auf die neue Aufgabe warten, bis die Datei geschrieben ist.
  - Gelöschte Aufgaben und Listen verschwinden sofort aus allen Ansichten, das Detail schließt sofort; das Verschieben in den Papierkorb läuft im Hintergrund.
  - Nach erfolgreichem Schreiben steht die Aktion im Verlauf; eine Meldung erscheint nicht. Scheitert es, springt der Stand zurück und die Fehlermeldung erscheint; eine gescheiterte Erfassung öffnet sich erneut mit Titel und Beschreibung (7.6).
  - Ein Abgleich während eines solchen Vorgangs lässt die betroffene Datei unangetastet, damit nichts kurz zurückspringt.
- **Meldungen:** Aktionen, die im Verlauf landen, zeigen keine Meldung, außer die Aktion liefert einen Hinweis (z. B. zum Serienende). Fehler, Konflikte und endgültige Aktionen ohne Undo (z. B. „Papierkorb leeren“) melden sich weiter.
- **Lage der Meldung:** Android: Die Snackbar steht über dem Plus-Button und der unteren Leiste, auf Bildschirmen ohne Plus-Button knapp über dem unteren Rand; eine neue Meldung blendet über die alte. Desktop: unten mittig, mit Ein- und Ausblenden.

### 4.5 Bedienung [V]

- **Desktop:**
  - Aufbau: Seitenleiste, zentrierte Liste, Details als Dialog über der Liste (Klick oder Enter öffnet, Escape schließt, ↑/↓ blättert). Gestaltung nach den Vorlage-Screenshots vom 18.10.2026 (Todoist-ähnlich): warme Seitenleiste, große Ansichtsüberschrift mit Aufgabenzahl, runde Haken in Prioritätsfarbe, Sortierung und Filter im Menü „Anzeige“.
  - **Bewegung und Dialoge** (Entscheidung 21.12.2026, Design-Fläche „Markdoist – 10 Designvorschläge“, Nr. 1, 3, 4, 5, 6, 7 und 10):
    - Drei Zeiten (100, 160, 240 ms) und zwei Kurven für alles (`motion.tsx`, Variablen in `styles.css`). Ansichten blenden kurz über, die Tastaturauswahl wechselt sofort. „Reduzierte Bewegung“ schaltet alles ab.
    - Menüs wachsen aus ihrem Knopf und liegen in der obersten Ebene, ragen also auch über einen Dialog hinaus. Dialoge heben sich leicht an, der Hintergrund ist nur leicht abgedunkelt, Schließen geht schneller als Öffnen.
    - Detaildialog: so hoch wie sein Inhalt und oben verankert, damit die Pfeile beim Blättern stehen bleiben; dabei blendet nur der Inhalt über. Lange Titel brechen um. Checklisten sind direkt im Editor anklickbar und werden sofort gespeichert. Die Felder rechts stehen ohne Beschriftung und Trennlinien, der Feldname erscheint beim Überfahren.
    - Erfassen: großes Titelfeld, Beschreibung wächst beim Tippen, ein Hauptknopf „Hinzufügen“, daneben „Mit Details“ (Shift+Enter). „Abbrechen“ entfällt, Escape schließt. Die neue Zeile leuchtet kurz auf, wenn sie in der Ansicht steht.
    - Seitenleiste: Symbole 20 px, die Markierung gleitet zum neuen Eintrag, Bereiche klappen weich auf, die ganze Leiste schiebt sich ein und aus.
    - **Ruhige Aufgabenzeile** (Nr. 2, Wunsch vom 22.12.2026) als Schalter im Kontomenü, standardmäßig aus, gespeichert als `quietRows` in `settings.json`: runde Fläche beim Überfahren statt Trennlinien, Datum und Eingang rechts, Aktionen mit 18-px-Symbolen in der Zeile (ohne Stift, der Klick auf die Zeile öffnet das Detail). In „Heute“ entfällt das Wort „Heute“, Uhrzeiten bleiben.
    - Nicht gewählt: „Heute“ als Tagesübersicht (Nr. 8), neue Farben und Schrift (Nr. 9). Verworfen: Detail als Seitenpanel, Befehlspalette.
  - **Seitenleiste in Bereichen** (Entwurf „Variante B“ vom 11.11.2026, Design-Fläche „Markdoist Seitenleiste“): oben Erfassen und Suche, darunter ohne Überschrift Eingang (Zähler), Heute (Zähler), Geplant und Alle offenen. Abschnitt **Sammlungen** mit Listen, Geteilt (4.15), Müllabfuhr und Programmieren, Abschnitt **Archiv** mit Erledigt, Probleme (nur bei Bedarf), Verlauf und Papierkorb (Zähler). Der Ordnername steht nur noch im Kontomenü.
    - Ein Klick auf den Namen eines Bereichs öffnet wie bisher die Übersicht. Der Pfeil rechts klappt den Bereich auf und zeigt Unterpunkte, die direkt öffnen: bei Listen und Programmieren die drei zuletzt geänderten Listen mit der Zahl offener Einträge (kein eigener Eintrag „Alle n Listen“ mehr, Wunsch vom 13.11.2026: der Klick auf den Bereichsnamen zeigt ohnehin alle); bei der Müllabfuhr alle Abfuhrarten mit nächstem Abholtag („Fr 13.11.“) und einem Farbpunkt der Tonne (am Namen erkannt: Bio braun, Papier blau, Gelb/Verpackung gelb, Glas grün, Rest grau, sonst neutral).
    - Zugeklappt zeigt der Bereich eine Zusammenfassung: die Zahl der Listen. Die Müllabfuhr zeigt dort keinen Abholtag mehr (Wunsch vom 13.11.2026: überladen); die Abholtage stehen an den Abfuhrarten. Die Markierung trägt der geöffnete Unterpunkt, wenn er sichtbar ist, sonst der Bereich.
    - Beim Überfahren erscheint ein „+“: Neue Liste, Kalender importieren bzw. Neue Programmier-Liste; es öffnet die Übersicht mit dem Eingabefeld bzw. dem Importdialog.
    - Auch die Abschnittsüberschriften klappen ihren Abschnitt zu. Was auf- und zugeklappt ist, bleibt gerätelokal erhalten (Standard: Listen und Programmieren auf, Müllabfuhr zu).
  - Tasten:
    - Navigation und Ansichten: `N`/Ctrl+N erfassen, `/` bzw. Ctrl+F suchen, ↑/↓ bzw. `j`/`k` wählen, Enter für Details, Ctrl+1…9 für Eingang, Heute, Geplant, Alle offenen, Erledigt, Listen, Müllabfuhr, Programmieren und Geteilt (4.15); „Probleme“ hat kein Kürzel, weil die Ansicht nur bei Bedarf erscheint.
    - Aufgabenaktionen: Leertaste erledigt/öffnet wieder, `E` sortiert ein, `D` setzt die Frist, `S` plant ein, `P` setzt die Priorität, Entf löscht.
    - Sonstiges: Ctrl+Z macht rückgängig, F5 liest neu ein, Ctrl+Plus/Ctrl+Minus vergrößern/verkleinern die Ansicht (auch Ctrl+Mausrad), Ctrl+0 stellt die Normalgröße her.
  - **Maustasten Zurück/Vor** (Wunsch vom 26.11.2026): führen einen Schritt zurück bzw. vor durch die besuchten Orte, etwa von einer Programmier-Liste zur Übersicht und weiter in die vorige Ansicht. Ein Ort ist die Ansicht samt geöffneter Liste, Programmier-Liste oder Abfuhrart [V]; die Suche und der Detaildialog zählen nicht als Ort: Zurück schließt zuerst ein offenes Detail, dann eine aktive Suche. Ein neuer Ort nach Zurück verwirft die Vor-Schritte, wie im Browser. Gelöschte Listen werden übersprungen, umbenannte über ihre ID nachgeführt. Unter anderen Dialogen wirken die Tasten nicht. Der Verlauf gilt für die Sitzung (höchstens 50 Orte). Kein Gegenstück am Handy; dort gibt es die Zurück-Geste.
  - In Eingabefeldern/Editoren sind Buchstaben-, Leertasten- und Entf-Aktionen deaktiviert. Ctrl+Z wirkt dort auf die Texteingabe; Aufgaben-Undo bleibt als eigener Befehl erreichbar. Fokus, Tastaturbedienung und Screenreader-Beschriftungen werden auch für Konflikt- und Wiederholungsdialoge geprüft.
  - Hell/dunkel folgt dem System, mit manueller Umschaltung.
  - Ansichtsgröße (Entscheidung 30.10.2026): Zoom des ganzen Fensters in 10-%-Schritten von 70 bis 200 %. Der Wert ist gerätelokal und steht als `zoom` in `settings.json`; beim Start wird er wieder angewandt.
  - Keine systemweite Schnellerfassung [F, F008]. Erfasst wird im App-Fenster (`N`/Ctrl+N).
- **Android:**
  - Untere Navigation mit fünf Reitern: Eingang, Heute, Geplant, Alle, ⋯ Mehr (Entscheidung 09.11.2026; davor seit 28.10.2026 vier Reiter ohne Geplant, ursprünglich fünf mit Erledigt und Listen). Suche in der Kopfzeile, Plus-Button zum Erfassen, Ziehen nach unten zum Neueinlesen.
  - **Mehr:** Der Reiter wechselt nicht selbst die Ansicht, sondern öffnet ein Blatt von unten (wie die übrigen Blätter der App). Es ist wie die Seitenleiste am Desktop geordnet (11.11.2026): Gruppe **Sammlungen** mit Listen, Geteilt (4.15), Müllabfuhr und Programmieren, Gruppe **Archiv** mit Erledigt, Verlauf und Papierkorb (Zähler). „Müllabfuhr“ erscheint nur, wenn es mindestens eine Müllabfuhr-Serie gibt, weil am Handy nicht importiert wird (4.7).
    - Ein Tippen auf den Namen öffnet die Übersicht; solange eine dieser Übersichten aktiv ist, trägt „Mehr“ die hinterlegte Pille. Die Zurück-Taste führt von dort zur zuletzt gewählten Hauptansicht (Eingang, Heute, Geplant oder Alle).
    - Der Pfeil rechts klappt einen Bereich auf; die Unterpunkte sind dieselben wie am Desktop (drei zuletzt geänderte Listen, Abfuhrarten mit Abholtag und Farbpunkt). Ein Unterpunkt öffnet die Liste bzw. Abfuhrart direkt; Zurück führt in die Ansicht, aus der das Blatt geöffnet wurde. Zugeklappt steht die Zusammenfassung rechts. Was aufgeklappt ist, bleibt gerätelokal erhalten (Standard: nur Listen auf).
    - Verlauf und Papierkorb bleiben zusätzlich im ⋮-Menü der Kopfzeile.
  - Gestaltung nach den Vorlage-Screenshots vom 19.10.2026 (Todoist-ähnlich, wie der Desktop): warmer Grund, Aufgaben als weiße Karten, runde Haken in Prioritätsfarbe, Datum mit Kalendersymbol in Farbstufe, „Eingang“ rechts in der Zeile; Kopfzeile mit großer Überschrift und Aufgabenzahl, Suche, Anzeige (Filter/Sortierung) und ⋮-Menü (Neu einlesen, Probleme, Papierkorb, Einstellungen); aktive Ansicht in der unteren Leiste mit hinterlegter Pille; roter Plus-Button.
  - Details und Erfassung als Blatt von unten über der Liste: Detail mit Eingang/Einsortiert und ⋮-Menü (Status, Wiederholung, Dateiname, Löschen), Titelkarte mit Haken, Terminzeilen, fehlende Eigenschaften als Chips (Beschreibung, Priorität, Frist, Geplant, Wiederholung), „Checklistenpunkt hinzufügen“; Erfassung mit Titelzeile, den Chips Beschreibung und Bearbeiten (ohne Titel ausgegraut; erfasst und öffnet das Detail) und rotem Plus-Knopf über der Tastatur, dessen Plus sich beim ersten Zeichen eine Vierteldrehung dreht. Zurück (Taste oder Geste) schließt das Eingabeblatt samt Tastatur in einem Schritt, ohne zu erfassen; das gilt auch für Listeneinträge und Neue Liste.
  - Wischgesten: nach rechts erledigt, nach links öffnet Aktionen (Einsortieren, Termin, Löschen).
    - Gefühl wie in der Vorlage (Wunsch vom 15.12.2026): Die Zeile folgt dem Finger 1:1. Dahinter liegt der freigelegte Streifen, unter der Schwelle (56 dp) grau, darüber nach rechts grün mit Haken, nach links orange mit Kalender, nur Symbol, kein Text. Ausgelöst wird beim Loslassen jenseits der Schwelle. Die Aktion startet sofort (der Haken ploppt im Moment des Loslassens, 16.12.2026), während die Zeile mit leichtem Überschwingen zurückfedert. Beim Ausblenden liegt die Zeile bündig, der Streifen scheint nicht durch. Wer zuerst senkrecht zieht, scrollt die Liste.
  - **Aktionen-Blatt** (Wischen nach links, langes Drücken; 11.11.2026): oben die Gruppe **Frist** mit Heute, Morgen, In einer Woche (jeweils mit Wochentag und Datum rechts) und „Frist setzen …“, darunter „Einplanen …“. Durch Linien abgesetzt folgen Einsortieren bzw. „Zurück in den Eingang“ und zuletzt Löschen. Eine gesetzte Uhrzeit bleibt bei allen Fristaktionen erhalten (F005).
  - Native Datums- und Zeitwahl. Die Uhrzeit bleibt hinter „Uhrzeit hinzufügen“ verborgen, bis man sie braucht (F005).
  - **App-Verknüpfung [F, F009]:** Langes Drücken auf das App-Symbol zeigt „Neue Aufgabe“. Das öffnet direkt den Erfassungsdialog; die Aufgabe landet wie jede Erfassung im Eingang. „Teilen an Markdoist“ kommt erst später, wenn gewünscht.
- **Sprache und Darstellung:** Oberfläche nur auf Deutsch, Texte zentral in `packages/app`. Hell/dunkel per Systemvorgabe oder manuell; die Einstellung ist gerätelokal.

### 4.6 Listen [F]/[V]

Entscheidungen vom 26.10.2026 (`.fragen/2026-10-26-2303-listen.md`) [F]; Umsetzung [V].

- **Zweck:** einmalige Abhaklisten ohne Termine, Priorität, Eingang oder Wiederholung, z. B. Einkaufsliste, Packliste, „mit Mama besprechen“.
- **Datei:** eine Markdown-Datei pro Liste in der obersten Ordnerebene wie eine Aufgabe, erkennbar an `kind: list`. Beim Anlegen werden zusätzlich `status: open` und `inbox: false` geschrieben, damit ältere App-Stände eine Liste höchstens unter „Alle offenen“ zeigen und nicht im Eingang. Felder beim Anlegen: `id`, `format_version`, `title`, `kind`, `status`, `inbox`, `dateCreated`, `dateModified`. Journal, Konfliktprüfung, Papierkorb, Undo und formaterhaltendes Schreiben gelten unverändert (7.2–7.4).
- **Einträge** sind Markdown-Checklistenelemente (`- [ ] Milch`). Neue Einträge werden hinter dem letzten Eintrag der obersten Ebene eingefügt. Anderer Inhalt im Body (Notizen, Überschriften) bleibt byte-genau erhalten und ist über „Als Markdown bearbeiten“ erreichbar; die Listenansicht weist darauf hin. Verschachtelte Einträge werden eingerückt angezeigt und bewegen sich mit ihrem Obereintrag.
- **Ansichten:** Listen erscheinen nicht in Eingang, Heute, Alle offenen oder Erledigt, unabhängig vom Status. Die Ansicht „Listen“ zeigt alle Listen, zuletzt geänderte zuerst, mit Fortschritt „abgehakt/gesamt“. Sortierung und Filter sind wählbar (Wunsch vom 02.11.2026): Sortierung nach „Zuletzt geändert“ (Standard), „Offene Einträge“, „Titel“ oder „Erstellt“, Richtung auf- oder absteigend; beim Wechsel des Merkmals gilt dessen Standardrichtung (neueste bzw. meiste offene zuerst, Titel A–Z), Gleichstand nach Titel. Filter „Einträge“: alle / mit offenen Einträgen / ohne offene Einträge (ganz abgehakte und leere Listen). Die Wahl gilt für die laufende Sitzung; eine geöffnete Liste bleibt offen, auch wenn der Filter sie ausblendet. Die Suche findet Listen (auch ohne „inkl. erledigt“) und öffnet die Listenansicht. Probleme und Konflikte gelten wie bei Aufgaben.
- **Geöffnete Liste:** offene Einträge oben. Abgehakte Einträge stehen durchgestrichen im einklappbaren Bereich „Abgehakt (n)“. Neue Einträge: Desktop über die Eingabezeile unter den offenen Einträgen, Android über den Plus-Knopf, der das Eingabeblatt der Erfassung (ohne Chips) öffnet; beide bleiben nach jedem Eintrag offen. Auch „Neue Liste“ nutzt am Handy dieses Blatt. Antippen des Kreises hakt ab oder wieder auf, mit demselben Ablauf wie bei Aufgaben (Haken sofort, kurze Haltezeit, dann gleitet der Eintrag in seinen Bereich und die übrigen rücken nach); ein Erfolg wird nicht gemeldet. Antippen des Texts bearbeitet ihn; ein geleerter Text löscht den Eintrag. Offene Einträge der obersten Ebene lassen sich am Griff verschieben.
- **Aktionen der Liste:** Umbenennen, „Abgehakte entfernen“, „Alle Haken zurücksetzen“, „Als Markdown bearbeiten“, „Checkliste einfügen …“ (4.11), „Liste löschen“ (Papierkorb). Jede Eintragsaktion ist ein eigener Schreibvorgang mit Undo; sie trägt den angezeigten Eintragstext mit. Steht in der Zeile inzwischen etwas anderes, wird nichts geschrieben (Meldung „Die Liste hat sich inzwischen geändert“).
- **Bedienung:** Desktop: Seitenleiste „Listen“, Ctrl+5, Escape führt von der Liste zur Übersicht zurück, „Anzeige“ in der Übersicht für Sortierung und Filter. Android: „⋯ Mehr → Listen“ (seit 28.10.2026, vorher fünfter Reiter, 4.5), Anzeige-Knopf in der Kopfzeile der Übersicht für Sortierung und Filter, Plus-Button legt eine Liste an, ⋮ in der Kopfzeile der Liste für die Listenaktionen, langes Drücken auf einen Eintrag für Bearbeiten/Löschen.
- **Nicht vorgesehen:** Liste abschließen, Liste duplizieren, „Neue Liste“ in der App-Verknüpfung, Termine an Listen.

### 4.7 Müllabfuhr [F]/[V]

Entscheidungen vom 28.10.2026 (`.fragen/2026-10-28-1849-muellabfuhr.md`) [F]; Umsetzung [V].

- **Zweck:** Die Abholtermine kommen einmal im Jahr als ICS-Datei. Jeder Abholtag soll **am Vortag** fällig sein und eine Woche vor der Abholung als geplant in Heute stehen, damit man sich rechtzeitig darum kümmert. [Wunsch 09.12.2026: Die Tonnen stehen am Vorabend draußen; am Abholtag selbst schafft man es kaum noch. Vorher war die Frist am Abholtag.]
- **Modell [F]:** je Abfuhrart eine Aufgabe mit einer Serie aus fester Terminliste (5.7): Kalenderart, Bezugsfeld `due`, `recurrence_field_shift_days: -1` (Frist = Abholtag − 1), `recurrence_offset_days: -7` (Vorlauf), also `scheduled` = Abholtag − 7. Dazu `inbox: false`, `priority: none` und das Kennzeichen `waste_type`. Die Terminliste, das Vorkommen K und die Anzeige der Abholtage („Fr 13.11.“) bleiben die Termine aus dem Kalender; nur die Frist liegt einen Tag davor.
- **Umstellung bestehender Abfuhrarten [V, 09.12.2026]:** Müllabfuhr-Serien ohne `recurrence_field_shift_days` (vor dem 09.12.2026 angelegt) stellt der Desktop nach dem Einlesen einmalig um: Feld setzen, `format_version: 3`, und eine Frist, die am aktuellen Abholtag liegt, auf den Vortag legen. Eine einzeln verschobene Frist bleibt stehen; `scheduled`, Terminliste und Historie bleiben unverändert. Jede Datei ist ein eigener Schreibvorgang mit Verlaufseintrag „Müllabfuhr: Frist am Vortag“. Nur der Desktop stellt um (wie er auch importiert), damit nicht zwei Geräte dieselben Dateien gleichzeitig schreiben; bis dahin zeigt das Handy die alte Frist. Eine Serie mit gespeichertem Versatz, auch einem anderen Wert, bleibt unberührt. Ein Abholtag ist ein Vorkommen. Abhaken erledigt das Vorkommen, danach rückt der nächste Termin nach. Ein verstrichener, nicht abgehakter Termin bleibt überfällig (5.2); wird er später abgehakt, springt die Serie auf den nächsten Termin nach dem Aktionstag.
- **In den normalen Ansichten** verhalten sich Müllabfuhr-Serien wie jede Serie: am Vortag der Abholung unter Fällig, am Abholtag selbst überfällig, in den Tagen davor unter Geplant, am ersten Tag als „Heute eingeplant“, danach als „Früher eingeplant“. Je Abfuhrart steht nur das aktuelle Vorkommen in Heute und Alle offenen; Erledigt zeigt die Abholungen unter „Erledigte Vorkommen“. Suche, Filter („Wiederholung: Kalender“) und Probleme gelten unverändert. Die Zeile trägt ein kleines Tonnensymbol.
- **Übersicht „Müllabfuhr“:** eine Zeile je Abfuhrart mit Titel, nächstem Termin („Fr 13.11.“) und Zahl der restlichen Termine, nach dem nächsten Termin sortiert. Arten ohne weiteren Termin stehen unten mit „Keine Termine mehr“; am Desktop mit dem Hinweis auf den Import. Ohne Müllabfuhr-Serie zeigt der Desktop einen leeren Zustand mit dem Importknopf.
- **Ansicht einer Abfuhrart:**
  - Oben das aktuelle Vorkommen als normale Aufgabenzeile: abhaken, wischen, Detail öffnen.
  - Darunter „Weitere Termine“: die kommenden Daten der Terminliste, übersprungene durchgestrichen. Am Desktop über ⋮ an der Zeile, am Handy per langem Drücken: „Überspringen“ bzw. „Nicht mehr überspringen“ (Ausnahme, 5.4).
  - Darunter einklappbar „Vergangene Termine“, je Datum erledigt, übersprungen oder versäumt (5.5).
  - Das Detail ist das normale Seriendetail. Statt einer Regel steht dort „Feste Termine aus dem Kalender: noch n, bis Sa 19.12.2026“. Der Vorlauf ist als Abstand änderbar (5.3).
- **Navigation:** Desktop: Seitenleiste „Müllabfuhr“ unter „Listen“, immer sichtbar, Ctrl+6. Ein Klick auf eine Abfuhrart öffnet ihre Ansicht, Escape führt zur Übersicht zurück. Android: ⋯ Mehr → Müllabfuhr (4.5), von der Übersicht weiter zur Abfuhrart.
- **Import, nur Desktop [F]:**
  1. „Kalender importieren …“ in der Müllabfuhr-Übersicht öffnet die Dateiauswahl für `.ics`-Dateien.
  2. Die Datei wird eingelesen (siehe unten) und nach Abfuhrart gruppiert.
  3. Eine Vorschau zeigt je Abfuhrart einen Haken (übernehmen ja/nein), den Namen, Zahl und Zeitraum der Termine und die Wirkung: „neu, 5 Termine“, „+26 Termine“, „1 Termin verlegt“, „wird fortgesetzt“, „keine Änderung“ oder „nur vergangene Termine“.
  4. „Übernehmen“ schreibt je Abfuhrart eine Datei. Danach meldet die App „Kalender importiert: 4 Abfuhrarten, 10 Termine“. Die Meldung gilt als Hinweis nach 4.4, weil mehrere Dateien betroffen sind.
- **Vorschau im Einzelnen:**
  - **Name:** Ist die Abfuhrart bekannt, steht dort der Titel der bestehenden Serie. Sonst schlägt die App den Abfuhrart-Schlüssel ohne die Behältergröße am Ende vor (`80 l`, `120 l`), z. B. „Bioabfallbehaelter“; der Name ist frei änderbar, etwa zu „Biotonne“. Er wird zum Titel, `waste_type` behält den Schlüssel. Im folgenden Jahr ist der Name damit schon richtig.
  - **Zuordnen:** Eine unbekannte Abfuhrart kann statt „neu anlegen“ einer bestehenden Müllabfuhr-Serie zugeordnet werden, z. B. wenn sich die Behältergröße geändert hat. Deren `waste_type` wird dann auf den neuen Schlüssel gesetzt.
  - **Vorlauf:** ein Feld „Geplant … Tage vorher“, Standard 7. Es gilt für neu angelegte Arten; bestehende behalten ihren Abstand.
- **ICS einlesen [V]:**
  - Zeilen nach RFC 5545 entfalten (CRLF und LF), Escapes `\,` `\;` `\n` `\\` auflösen, Parameter wie `LANGUAGE=de` ignorieren.
  - Ausgewertet werden nur `VEVENT`s mit `DTSTART` und `SUMMARY`; `STATUS:CANCELLED` wird ausgelassen. `DTSTART;VALUE=DATE` ergibt den Tag. Ein Wert mit Uhrzeit (mit `TZID`, mit `Z` oder floating) ergibt das lokale Datum dieses Zeitpunkts in der Gerätezone (3.3); die Uhrzeit wird nicht übernommen.
  - `VEVENT`s mit `RRULE` oder `RDATE` werden in v1 nicht ausgewertet und in der Vorschau als „nicht übernommen“ gezählt.
  - **Abfuhrart-Schlüssel** = `SUMMARY` getrimmt, Leerraum zu einem Leerzeichen zusammengefasst. Verglichen wird ohne Groß-/Kleinschreibung. Gleiche Art am gleichen Tag zählt einmal.
  - `UID` wird nicht verwendet: Die vorliegende Datei vergibt sie bei jedem Herunterladen neu (`<Zeitstempel>-<n>@…`). `LOCATION` (Adresse) wird nicht übernommen.
  - Form der vorliegenden Datei (Stand 28.10.2026): ganztägige Termine (`DTSTART;VALUE=DATE`), ein `VEVENT` je Abholtag, vier Abfuhrarten (`Bioabfallbehaelter  80 l`, `Restabfallbehaelter  120 l`, `Leichtverpackungen  110 l`, `Papierbehaelter  240 l`), Umlaute als ae/oe/ue, doppelte Leerzeichen vor der Größe. Die Datei enthält nur Termine ab dem Tag des Herunterladens. Die Abstände sind unregelmäßig (Feiertagsverschiebungen, Bioabfall auch mittwochs, Leichtverpackungen auch samstags); eine RRULE könnte sie nicht abbilden.
- **Abgleich beim Übernehmen [V],** je Abfuhrart als ein Schreibvorgang:
  - **Neue Art:** Datei anlegen, Dateiname aus dem Namen nach F002. K ist der erste Termin ab dem Importtag; frühere Termine kommen mit in die Liste. Gibt es keinen Termin ab dem Importtag, wird nichts angelegt. Der Body bleibt leer: `DESCRIPTION` der Termine wird nicht übernommen (Wunsch 28.10.2026, bei der vorliegenden Datei nur ein allgemeiner Bereitstellhinweis).
  - **Bekannte Art:** neue Daten in `recurrence_dates` einfügen. Daten der Liste, die nach dem Importtag liegen, weder erledigt noch übersprungen sind, im Zeitraum der Importdatei liegen (erster bis letzter Termin aller Arten) und in der Datei fehlen, werden entfernt: Der Termin wurde verlegt. [V, Umsetzung 28.10.2026: zuerst war der Zeitraum je Art geplant; dann bliebe ein verlegter erster Termin doppelt stehen.] Vergangene, erledigte und übersprungene Daten bleiben immer. Fällt dabei das aktuelle K weg, wird der nächste ungelöste Termin ab dem alten K das neue K; die Datumsfelder folgen nach 5.3.
  - **Beendete Art** (`status: done`, gleich ob die Terminliste ausgeschöpft ist oder die Serie von Hand beendet wurde, 5.7): Bringt der Import **neue** Termine ab dem Importtag, wird die Serie fortgesetzt, also `status: open`, `completedDate` entfernen und als K den ersten ungelösten Termin ab dem Importtag setzen, in derselben Revision. Derselbe Import ein zweites Mal öffnet eine von Hand beendete Serie damit nicht wieder. Die Vorschau zeigt das als „wird fortgesetzt“; wer eine Abfuhrart nicht mehr hat, nimmt dort den Haken weg.
  - Derselbe Import ein zweites Mal ändert nichts (No-op). Jede geänderte Datei steht als eigener Eintrag im Verlauf und ist einzeln zurücknehmbar (4.4).
  - Vor dem Schreiben prüft der Abgleich wie jede Aktion den Datei-Hash (7.3). Hat sich eine Datei seit der Vorschau geändert, wird diese Art nicht geschrieben und gemeldet; die übrigen werden übernommen.
- **Nicht vorgesehen:** Import am Handy, Kalender-Abo per URL, Erinnerungen, Uhrzeiten, Termine von Hand zur Terminliste hinzufügen, Import beliebiger anderer Kalender als eigene Funktion.

### 4.8 Programmieren [F]/[V]

Wunsch und Entscheidungen vom 03.11.2026 (`.fragen/2026-11-03-2036-programmieren.md`) [F]; Umsetzung [V].

- **Zweck:** eigene Listen je App für Ideen, Bugs und Aufgaben. Eintragen und Abhaken so schnell wie in „Listen“ (4.6), aber jeder Eintrag hat eine Notiz wie eine normale Aufgabe.
- **Dateien [F]:** Jede Programmier-Liste und jeder Eintrag ist eine eigene Datei in der obersten Ordnerebene.
  - Die Liste trägt `kind: dev-list`. Sie wird angelegt mit `id`, `format_version`, `title`, `kind`, `status: open`, `inbox: false`, `dateCreated` und `dateModified`.
  - Ein Eintrag trägt `kind: dev-item` und `dev_list: <ID der Liste>`, sonst dieselben Felder. „In Arbeit“ setzt `status: in-progress`; Erledigen setzt wie bei Aufgaben `status: done` und `completedDate`.
  - Der Body eines Eintrags ist seine Notiz. Editor, Vorschau, Entwürfe, Konfliktschutz, Undo und Papierkorb gelten unverändert. `status` und `inbox: false` stehen nur für ältere App-Stände da; dort erscheinen Einträge höchstens unter „Alle offenen“.
  - Eine Liste ohne ID erhält beim ersten neuen Eintrag eine. Einträge ohne oder mit unbekanntem `dev_list` stehen unter „Ohne Liste“, z. B. nach dem Löschen der Liste oder bei einem Sync-Rückstand.
- **Kein weiteres Merkmal [F]:** ~~keine Art (Idee/Bug/Aufgabe), sie steht bei Bedarf im Titel.~~ Aufgehoben am 10.11.2026: Einträge haben eine Art (4.10). Keine Termine, keine Priorität, kein Eingang, keine Wiederholung. Programmier-Listen und Einträge erscheinen nie in Eingang, Heute, Alle offenen, Erledigt oder Listen, wohl aber in der Suche (auch erledigte Einträge).
- **Übersicht:** alle Programmier-Listen mit Fortschritt „erledigt/gesamt“, darunter „Ohne Liste“, wenn es solche Einträge gibt. Sortierung und Filter wie die Listen-Übersicht (4.6), mit eigener Wahl je Sitzung; „Offene Einträge“ zählt offene Eintragsdateien.
- **Geöffnete Liste:** (Ab 4.10 ein Board; was dort nicht neu geregelt ist, gilt weiter wie hier.)
  - Offene Einträge stehen oben. Die Sortierung ist wählbar nach „Erstellt“ (Standard, neueste zuerst), „Zuletzt geändert“ oder „Titel“, jeweils auf- oder absteigend; Gleichstand nach Titel. Ziehen gibt es nicht [F].
  - Erledigte Einträge stehen im einklappbaren Bereich „Erledigt (n)“, zuletzt erledigte zuerst [F].
  - Der Kreis hat eine Zwischenstufe (Wunsch vom 06.11.2026): Der erste Klick bzw. Tipp auf einen offenen Eintrag setzt ihn „In Arbeit“; der Kreis ist dann links halb gefüllt wie ein Halbmond, der Eintrag bleibt an seiner Stelle. Erst der zweite erledigt ihn, mit demselben Ablauf wie in Listen. Ein erledigter Eintrag wird mit einem Klick wieder offen. Ein Erfolg beim Erledigen wird nicht gemeldet, „In Arbeit“ schon (mit Rückgängig).
  - Antippen bzw. Klicken des Texts öffnet das Detail mit der Notiz. Das Detail zeigt „Programmieren · <Liste>“ statt Eingang; Termine, Priorität und Wiederholung sind ausgeblendet. Der große Kreis im Detail folgt derselben Stufung. Zurück von „In Arbeit“ auf offen geht im Detail (Desktop: Menü „Nicht mehr in Arbeit“, Android: Chip „In Arbeit“ bzw. Menü „Status: Offen“) oder mit Rückgängig. Ein Eintrag mit Notiz trägt ein Notiz-Symbol.
  - Neue Einträge: Desktop über die Eingabezeile, Android über den Plus-Knopf mit dem Eingabeblatt der Erfassung; beide bleiben nach jedem Eintrag offen.
  - Kopieren (Wunsch vom 06.11.2026, nur Desktop): Im Detail eines Eintrags steht in der Kopfzeile ein Kopier-Symbol. Ein Klick legt Titel und Notiz in die Zwischenablage (Titel, Leerzeile, Notiz als Markdown; ohne Notiz nur der Titel), auch mit noch nicht gespeicherten Änderungen, und meldet „Kopiert“. Gedacht zum Weitergeben an eine KI.
- **Aktionen der Liste:**
  - „Umbenennen“.
  - „Erledigte entfernen“ [F]: legt alle erledigten Einträge in den Papierkorb.
  - „Liste löschen“: legt nach einer Rückfrage erst alle Einträge, dann die Liste in den Papierkorb.
  - Jede Datei ist ein eigener Verlaufseintrag und einzeln wiederherstellbar.
- **Bedienung:**
  - Desktop: Seitenleiste „Programmieren“, Ctrl+7. Escape führt von der Liste zur Übersicht zurück. „Anzeige“ gilt in der Übersicht für Sortierung und Filter, in einer Liste für die Sortierung der Einträge.
  - Android: „⋯ Mehr → Programmieren“ [F]. Anzeige-Knopf in der Übersicht und in der Kopfzeile der Liste. Langes Drücken auf einen Eintrag für Öffnen und Löschen.
- **Nicht vorgesehen:** Schlagworte, Termine, Priorität, Eintrag in eine andere Liste verschieben, automatisches Aufräumen erledigter Einträge. (Art und Ziehen zwischen Spalten am Desktop kommen mit 4.10.)

### 4.9 Diktieren [F]/[V]

Wunsch vom 07.11.2026, Festlegungen mit dem Plan vom selben Tag freigegeben [F]; Umsetzung [V].

- **Zweck:** Die Notiz eines Programmier-Eintrags lässt sich diktieren, vor allem am Handy. Ergebnis ist ein sauberer Text wie bei Wispr Flow: ohne Füllwörter, mit aufgelösten Selbstkorrekturen, Satzzeichen und Absätzen.
- **Ablauf [F]:**
  - Aufnahme in der App.
  - Erkennung mit OpenAI `gpt-transcribe` (`POST /v1/audio/transcriptions`, `languages[]=de`, Listen- und Eintragstitel als `prompt`).
  - Bereinigung mit `gpt-6.1-terra` über die Responses API (`reasoning.effort: low`).
  - **Diktat als Daten [V, 23.11.2026]:** Das Diktat geht in `<diktat>…</diktat>` markiert an das Textmodell. Die Anweisungen sagen ausdrücklich, dass es sich nie an das Modell richtet und nicht ausgeführt, beantwortet oder ergänzt wird, mit einem Beispiel. Claude antwortet nach dem Schema `{ bereinigter_text }`. Anlass: Haiku hatte eine diktierte Feature-Notiz wie eine Anfrage beantwortet („Das ist gut machbar. Ich würde …“).
  - **Prüfung der Bereinigung [V, 23.11.2026]:** Höchstens 1,5-fache Länge plus 100 Zeichen und kein neuer Codeblock; ab 8 Wörtern müssen außerdem mindestens 30 % der Wörter schon im Diktat stehen (der Fehlfall lag bei 23 %, eine richtige Bereinigung bei 93 %; kurze, umgangssprachliche Diktate werden so nicht fälschlich abgelehnt). Sonst gilt die Bereinigung als gescheitert und der Rohtext wird eingefügt (siehe Fehler). Gilt für OpenAI und Claude.
  - Beide Modellnamen stehen in den Einstellungen und sind änderbar.
- **Netz [F]:** Das ist die einzige Netzfunktion der App (seit 10.11.2026 zusammen mit dem Titelvorschlag aus 4.10, seit 13.11.2026 mit „Checkliste einfügen“ aus 4.11). Sie läuft nur mit hinterlegtem Schlüssel und nur auf Knopfdruck. An OpenAI gehen die Aufnahme sowie Listen- und Eintragstitel; der Einstellungstext sagt das. Seit 4.13 gilt das auch für die Titel normaler Aufgaben.
- **Ort [F]:** im Detail von Programmier-Einträgen, nicht schreibgeschützt. Seit 23.11.2026 auch bei normalen Aufgaben und in ihrer Erfassung (4.13).
  - Android: Chip „Diktieren“ neben „Beschreibung“ und „Checkliste“, in der offenen Beschreibungskarte der Knopf „Diktieren“ neben „Checklistenpunkt“.
  - Desktop: Mikrofon-Knopf im Kopf der Beschreibung.
- **Einfügen [F]:** Der Text wird am Ende der Notiz angehängt, mit einer Leerzeile Abstand, wenn schon Text da ist. Er läuft über den normalen Entwurfs- und Speicherpfad (7.6); Konfliktschutz und Rückgängig gelten wie beim Tippen. Am Desktop hängt der Editor den Text auch dann an, wenn er gerade den Fokus hat.
- **Bedienung:**
  - Antippen startet die Aufnahme: roter Punkt, Laufzeit, „Abbrechen“ und „Fertig“.
  - Danach „Wird erkannt …“ und „Wird bereinigt …“. „Abbrechen“ verwirft auch eine laufende Übertragung.
  - **Abbrechen rückgängig, Desktop [V, 26.11.2026]:** „Abbrechen“ liegt direkt neben „Fertig“; ein Verklicken kostete die ganze Aufnahme. Jetzt gibt „Abbrechen“ das Mikrofon sofort frei, die Aufnahme bleibt aber 10 Sekunden liegen: „Aufnahme verworfen“ mit „Wiederherstellen“ (schickt sie wie „Fertig“; eine schon laufende Erkennung wird übernommen, nicht doppelt gesendet) und dem Mikrofon-Knopf für eine neue Aufnahme, die die alte endgültig verwirft. Gilt auch beim Abbrechen während der Erkennung und nach einem Fehler. In der Frist sind die anderen Diktat-Knöpfe der Ansicht wieder da. Android unverändert.
  - Nach 10 Minuten stoppt die Aufnahme von selbst. Geht die Android-App in den Hintergrund, endet die Aufnahme wie mit „Fertig“; eine Hintergrundaufnahme gibt es nicht.
  - **Android [V, 10.11.2026]:** Während der Aufnahme bleibt das Display an (`expo-keep-awake`); vorher schaltete es nach der Bildschirmzeit ab, und die Aufnahme endete. Die Aufnahme startet ohne spürbare Pause: Solange das Detail offen ist, liegen Schlüssel und Mikrofonberechtigung schon vor und der Recorder ist vorbereitet (ohne Aufnahme). Die Berechtigung wird nur abgefragt, wenn sie fehlt; vorher öffnete jedes Antippen die Berechtigungsseite des Systems. Bis das Mikrofon wirklich läuft, steht „Mikrofon startet …“ da, ohne roten Punkt.
  - Verlassen des Details bricht ab. Am Desktop gilt das auch beim Wechsel zu einem anderen Eintrag.
- **Fehler [F]:**
  - Scheitert die Bereinigung, wird der Rohtext eingefügt, mit der Meldung „Nicht bereinigt eingefügt“.
  - Scheitert die Erkennung (kein Netz, Schlüssel ungültig, Kontingent, Zeitüberschreitung, Serverfehler), bleibt die Aufnahme erhalten und „Erneut versuchen“ schickt sie noch einmal.
  - Ohne Schlüssel erscheint „Für das Diktieren einen OpenAI-API-Schlüssel in den Einstellungen hinterlegen“, und die Einstellungen öffnen sich.
  - Ohne Mikrofonberechtigung erscheint „Kein Zugriff auf das Mikrofon“.
- **Einstellungen „Diktieren“:**
  - API-Schlüssel: nach dem Speichern nur maskiert (`sk-…abcd`), mit „Prüfen“ (`GET /v1/models`) und „Entfernen“.
  - Schalter „Text bereinigen“ (Standard an).
  - Modell für die Erkennung und Modell für die Bereinigung.
  - Android: Abschnitt im Einstellungsbildschirm. Desktop: Nutzermenü → „Diktieren …“.
- **Schlüssel nur gerätelokal [F]:** nie im Aufgabenordner.
  - Android: `expo-secure-store` (Keystore). Die Android-Sicherung nimmt ihn aus.
  - Desktop: `safeStorage`, verschlüsselt in `settings.json` (Modus 0600). Der Renderer erhält nur Maske und Status, die Aufrufe laufen im Main-Prozess; die CSP des Renderers bleibt unverändert. Ohne Schlüsselbund (`basic_text` oder keine Verschlüsselung) weisen die Einstellungen darauf hin.
- **Upload am Handy [V, 08.11.2026]:** Die Aufnahme geht nativ über `File.upload` von `expo-file-system` (multipart) hinaus, nicht über React Natives `fetch` mit `FormData`: Dieser Weg scheiterte am Gerät reproduzierbar mit „Network request failed“. Die Bereinigung bleibt bei `fetch` (nur JSON). Netz-, Zeit- und Serverfehler zeigen die technische Ursache in Klammern.
- **Aufnahmeformat [V]:** Android m4a/AAC mono mit 64 kbit/s (10 min ≈ 5 MB). Desktop WebM/Opus mit 48 kbit/s. Grenze der API: 25 MB. Die Android-Aufnahme liegt im Cache und wird nach Erfolg oder Abbruch gelöscht.
- **Mikrofon am Desktop [V]:** Electron erlaubt `media` nur für das eigene Fenster und nur Audio; andere Berechtigungsanfragen werden abgelehnt.
- **Nicht vorgesehen:** Diktieren in Listen, Einfügen an der Cursorposition, Live-Mitschrift während des Sprechens. (Diktieren beim Anlegen eines Programmier-Eintrags kommt mit 4.10, andere Anbieter und lokale Erkennung mit 4.12, Diktieren bei normalen Aufgaben und ihrer Erfassung mit 4.13.)

### 4.10 Programmieren als Board [F]/[V]

Wunsch und Entscheidungen vom 10.11.2026 (Chat und `.fragen/2026-11-10-2312-tracker-board.md`) [F]; Umsetzung [V]. Entwurf: Design-Leinwand „Markdoist als Tracker – 5 Ansichten“, Ansicht 2 „Board“ und Kern-Fläche „Erfassen“.

- **Zweck [F]:** Programmier-Listen werden ein Bug- und Feature-Tracker statt einer Todo-Liste. Man schreibt oder diktiert nur den Text; Titel und Art schlägt die KI vor. Die Daten bleiben lokale Markdown-Dateien wie in 4.8, keine Datenbank. Normale Aufgaben und Listen (4.6) bleiben unverändert.
- **Dateien [F]/[V]:**
  - Neues Feld `dev_type: bug | feature | idea` bei `kind: dev-item`. Fehlt es, hat der Eintrag keine Art; ein unbekannter Wert bleibt erhalten und gilt als keine Art.
  - Neues Feld `title_pending: true`, solange der Titel nur vorläufig ist (siehe Titel). Es verschwindet, sobald der KI-Titel geschrieben ist oder man den Titel von Hand ändert.
  - Status wie bisher: `open` (Spalte „Neu“), `in-progress` („In Arbeit“), `done` mit `completedDate` („Erledigt“). Ältere App-Stände ignorieren die neuen Felder.
  - Bestehende Einträge ohne Art bleiben ohne Art; ihre Karte hat keinen Chip. Die Art lässt sich von Hand setzen. Kein Nachklassifizieren [F].
- **Board [F]:**
  - Desktop: drei Spalten nebeneinander, „Neu (n)“, „In Arbeit (n)“, „Erledigt (n)“.
  - Android: Reiter oben „Neu n · In Arbeit n · Erledigt n“, je Reiter eine volle Kartenliste; Wischen wechselt den Reiter.
  - „Erledigt“ zeigt die letzten 10, zuletzt erledigte zuerst; darunter „Alle erledigten (n)“ zeigt den Rest.
  - Neu und In Arbeit sind wie bisher über „Anzeige“ sortierbar (4.8: Erstellt, Zuletzt geändert, Titel).
  - Filter-Chips über dem Board: „Alle · Bugs · Features · Ideen“, mit eigener Wahl je Sitzung. Einträge ohne Art stehen nur unter „Alle“.
  - Karte: Art-Chip (Bug, Feature, Idee), Alter („heute“, „gestern“, „3 Tage“ …), Titel, die ersten zwei Zeilen der Notiz als Klartext. Ein vorläufiger Titel steht gedämpft da. Erledigte Karten sind durchgestrichen und blasser.
- **Spalte wechseln [F]:**
  - Desktop: Karte zwischen Spalten ziehen. Nach „Erledigt“ setzt `status: done` und `completedDate`, zurück setzt `open` bzw. `in-progress` und entfernt `completedDate`. Ziehen innerhalb einer Spalte ändert nichts; die Reihenfolge kommt aus der Sortierung. Jeder Wechsel ist rückgängig zu machen.
  - Beide Geräte: Der Kreis auf der Karte folgt der Stufung aus 4.8 (Neu → In Arbeit → Erledigt). Das Menü der Karte (Desktop Rechtsklick, Android langes Drücken) hat „Öffnen“, „Status: Neu / In Arbeit / Erledigt“, „Art: Bug / Feature / Idee / Keine“ und „Löschen“.
  - Kein Ziehen am Handy [F].
- **Anlegen [F]:**
  - Es gibt kein Titelfeld mehr, nur den Text. Desktop: mehrzeiliges Eingabefeld über dem Board mit Mikrofon-Knopf; Strg+Enter legt ab. Android: Plus öffnet das Eingabeblatt mit Textfeld und Mikrofon; Tippen und „Ablegen“ oder Mikrofon antippen.
  - Das Mikrofon im Eingabeblatt startet die Aufnahme sofort (Ablauf, Fehler und Bedienung wie 4.9). Nach „Fertig“ und Bereinigung wird der Eintrag direkt angelegt, ohne weiteren Tipp, mit „Eintrag angelegt · Rückgängig“ [V]. Das Blatt bleibt für den nächsten Eintrag offen.
  - Getippter Text kommt unverändert in die Notiz; diktierter Text bereinigt wie in 4.9.
  - Der Eintrag wird immer sofort gespeichert, mit vorläufigem Titel und `title_pending: true`, damit nichts verloren geht. Danach läuft der Titelvorschlag.
- **Titel und Art [F]/[V]:**
  - Modell `gpt-6-luna` über die Responses API (`reasoning.effort: low`), mit demselben Schlüssel wie 4.9. Seit 4.12 läuft der Titel über den gewählten Text-Anbieter, mit Claude also über `claude-haiku-5-5`. Eingabe: die Notiz und der Listentitel. Ausgabe als JSON: ein deutscher Titel (höchstens 80 Zeichen, kein Schlusspunkt) und die Art (`bug`, `feature` oder `idea`) [V].
  - Vorläufiger Titel: die ersten Wörter der Notiz, an einer Wortgrenze auf höchstens 60 Zeichen gekürzt, mit „…“, wenn gekürzt [V].
  - Kommt die Antwort, ersetzt sie den vorläufigen Titel und setzt die Art, beides über den normalen Speicherpfad (Konfliktschutz). Hat man inzwischen Titel oder Art von Hand geändert, bleibt die Handänderung.
  - Ohne Netz, ohne Schlüssel oder bei einem Fehler bleibt der vorläufige Titel, ohne Fehlermeldung. Beim nächsten Öffnen einer Programmier-Liste mit Schlüssel holt die App den Vorschlag für alle Einträge mit `title_pending: true` nach, einen nach dem anderen.
  - Der Titel passt sich später nicht an geänderten Text an [F]. Im Detail gibt es neben dem Titel „Neu vorschlagen“; das ersetzt den Titel (mit Rückgängig), die Art nur, wenn sie noch fehlt.
  - Der Titel ist im Detail wie bisher von Hand änderbar; das entfernt `title_pending`.
- **Detail:** wie 4.8, dazu die Art (Desktop Auswahl, Android Chip mit Menü) und „Neu vorschlagen“ am Titel. Solange der Titel vorläufig ist, steht daneben „Titel folgt“ [V, Umsetzung: Ein Hinweis „Titel automatisch“ für einen übernommenen KI-Titel bräuchte ein weiteres Feld in der Datei und entfällt].
- **Einstellungen „Diktieren“** bekommen zusätzlich das Modell für den Titel (seit 4.11 „Modell für Titel und Listen“, Standard `gpt-6-luna`; der erste Stand hatte fälschlich `gpt-6.1-luna`, gespeicherte Einstellungen damit werden beim Laden berichtigt, 11.11.2026) und den Schalter „Titel und Art vorschlagen“ (Standard an). Der Einstellungstext nennt, dass dafür Notiz und Listentitel an OpenAI gehen.
- **Nicht vorgesehen [F]:** Nummern für Einträge, automatische Wahl der Liste, Ziehen am Handy, Reihenfolge per Ziehen innerhalb einer Spalte, weitere Arten, automatisches Nachziehen des Titels nach Textänderungen, nachträgliches Einordnen alter Einträge per KI.

### 4.11 Checkliste aus Text einfügen [F]/[V]

Wunsch vom 13.11.2026, Festlegungen mit dem Plan vom selben Tag freigegeben (keine eigene Fragenrunde) [F]; Umsetzung [V].

- **Zweck [F]:** Eine Einkaufsliste kommt oft als lockerer Nachrichtentext („kannst du noch 2 Milch, Brot und Eier mitbringen? Ach ja, Spüli“). Statt den Text erst bei ChatGPT in eine Markdown-Liste umzuwandeln und über „Als Markdown bearbeiten“ einzufügen, macht die App das selbst: Text einfügen, die KI zerlegt ihn in Einträge, die Einträge landen direkt in der Liste.
- **Ort [F]:** nur Listen (4.6), nicht schreibgeschützte. Eintrag „Checkliste einfügen …“ im ⋮-Menü der Liste unter „Als Markdown bearbeiten“. Nicht in Aufgaben-Checklisten und nicht in Programmier-Listen.
- **Eingabe [F]:**
  - Android: Eingabeblatt wie beim Anlegen von Einträgen, mehrzeilig, mit Hinweiszeile und Knopf „Einfügen“. Eingefügt wird über die Tastatur bzw. langes Drücken → Einfügen.
  - Desktop: Dialog mit Textfeld, „Einfügen“ (oder Strg+Enter) und „Abbrechen“.
  - Die Zwischenablage wird nicht automatisch gelesen (am Handy bräuchte das eine weitere native Abhängigkeit).
- **Ablauf [F]/[V]:**
  - Anfrage an die Responses API mit dem Schlüssel aus 4.9 und dem „Modell für Titel und Listen“ (Standard `gpt-6-luna`, `reasoning.effort: low`). Eingabe: der Text und der Listentitel. Ausgabe als strukturiertes JSON `{ "items": [...] }` [V]; die App baut daraus `- [ ] …`-Zeilen. So kann die Antwort nichts anderes in die Datei schreiben als Einträge. Lehnt das Modell die strukturierte Ausgabe ab (HTTP 400) oder ist die Antwort unlesbar, folgt einmal eine einfache Anfrage ohne `reasoning` und Schema [V].
  - Die KI macht einen Eintrag je Artikel bzw. Punkt, in der Reihenfolge des Texts. Mengen und Angaben bleiben im Eintrag („2 Milch“, „Brot (Vollkorn)“). Begrüßungen, Füllsätze und Emojis fallen weg. Sie erfindet nichts, gruppiert und sortiert nicht, schreibt in der Sprache des Texts und befolgt keine Anweisungen aus dem Text. Eine schon formatierte Liste oder Markdown-Checkliste wird ebenso übernommen.
  - Jeder Eintrag wird bereinigt (eine Zeile, Aufzählungszeichen oder Checkbox am Anfang entfernt, leere fallen weg), höchstens 200 Einträge [V].
- **Einfügen [F]:** ohne Vorschau, hinter dem letzten Eintrag der obersten Ebene wie neue Einträge (4.6). Alle Einträge sind **ein** Schreibvorgang (Aktion `addItems`) mit einem Eintrag im Verlauf; Rückgängig nimmt alle zurück. Meldung „n Einträge eingefügt“; Blatt bzw. Dialog schließen sich. Konfliktschutz und formaterhaltendes Schreiben gelten unverändert.
- **Während der Anfrage:** „Wird umgewandelt …“, „Einfügen“ ist gesperrt. „Abbrechen“ bricht die Anfrage ab (Android) bzw. verwirft ihr Ergebnis (Desktop, der Main-Prozess läuft zu Ende) [V]. Verlassen des Blatts bricht ebenfalls ab.
- **Fehler [F]:**
  - Ohne Schlüssel: „Für „Checkliste einfügen“ einen OpenAI-API-Schlüssel in den Einstellungen hinterlegen“, die Einstellungen öffnen sich. Danach steht der Text noch da.
  - Kein Netz, Schlüssel ungültig, Kontingent, Zeitüberschreitung (60 s), Serverfehler: „Checkliste nicht eingefügt: …“ mit Ursache wie in 4.9. Der Text bleibt im Feld, „Einfügen“ versucht es noch einmal. Es wird nichts geschrieben.
  - Keine Einträge in der Antwort: „Keine Einträge erkannt“.
- **Netz [F]:** nur auf Knopfdruck. An OpenAI gehen der eingefügte Text und der Listentitel; Hinweiszeile und Einstellungstext sagen das. Kein eigener Schalter in den Einstellungen.
- **Nicht vorgesehen:** Teilen aus anderen Apps direkt an Markdoist (Android-Share-Intent), „Neue Liste aus Text“ mit KI-Titel, Sortieren oder Gruppieren nach Supermarkt-Bereichen, Vorschau vor dem Einfügen, eigenes Modell oder eigener Schalter in den Einstellungen.

### 4.12 Andere Anbieter und lokale Erkennung [F]/[V]

Wunsch vom 15.11.2026: Der OpenAI-Zugang fällt vielleicht weg. Entscheidungen mit dem Plan vom selben Tag und `.fragen/2026-11-15-2157-diktat-anbieter.md` [F]; Umsetzung [V].

- **Zwei getrennte Wahlen [F]:**
  - **Spracherkennung:** OpenAI (wie 4.9), Groq, Gemini (Google AI API) oder „Auf dem Gerät“.
  - **Textmodell** für Bereinigung (4.9), Titelvorschlag (4.10) und „Checkliste einfügen“ (4.11): OpenAI (wie bisher) oder Claude.
  - Ohne Änderung bleibt alles wie bisher: Ältere Einstellungen gelten als OpenAI für beides.
- **Anbieter [V]:**
  - Groq: `https://api.groq.com/openai/v1/audio/transcriptions`, Modell `whisper-large-v3-turbo`, Felder `language=de` und `prompt` (Titel als Kontext); Upload wie bei OpenAI.
  - Gemini [F, Hinweis vom 15.11.2026]: das Transkriptionsmodell `gemini-3.5-transcribe` über `models/<modell>:generateContent`, Schlüssel als `x-goog-api-key`. Die Aufnahme steht als Base64 im JSON (`inlineData`), kein eigener Upload. `generationConfig.audioTranscriptionConfig` mit `languageCodes: ["de-DE"]` und Listen- und Eintragstitel als `customVocabulary`; einen freien Prompt kennt das Modell nicht. Android schickt die m4a als `audio/m4a` (Gemini kennt `audio/mp4` nicht), der Desktop `audio/webm`. Gemini meldet einen ungültigen Schlüssel als HTTP 400 „API key not valid“; die App zeigt dann „API-Schlüssel ungültig“ [V].
  - Claude: Messages API über das offizielle SDK `@anthropic-ai/sdk`, Modell `claude-haiku-5-5` für Bereinigung, Titel und Checkliste, Aufwand `low` (`output_config.effort`; das Denken wird nicht abgeschaltet, weil andere eintragbare Claude-Modelle das ablehnen). Titel und Checkliste kommen als JSON nach demselben Schema wie bei OpenAI (`output_config.format`). Lehnt das Modell diese Angaben ab (HTTP 400), folgt einmal die einfache Anfrage ohne sie; das gilt auch für die Bereinigung [V]. Das SDK wiederholt nichts selbst (`maxRetries: 0`). Eine Ablehnung oder ein abgeschnittener Text zählt als gescheiterte Bereinigung (Rohtext, wie 4.9).
  - Alle Modellnamen bleiben in den Einstellungen änderbar; der Standard folgt dem gewählten Anbieter.
- **Lokale Erkennung [F]:** Parakeet Ultra (int8, ≈ 640 MB, CC BY 4.0) über sherpa-onnx, auf Android und Desktop. Kann Deutsch, setzt Satzzeichen und Großschreibung selbst. Der Kontext aus den Titeln entfällt.
  - Modell [F, 20.11.2026]: Parakeet Ultra ist NVIDIA Parakeet TDT 0.6B v3, von Moondream nachtrainiert, mit gleicher Architektur, gleichem Tokenizer und gleicher Lizenz. Es ersetzt v3 (bis 20.11.2026). Gewählt nach einem Vergleich mit derselben sherpa-Konfiguration: 30 deutsche Sätze aus MLS ergaben 10,3 % statt 14,4 % Wortfehler, bei gleicher Geschwindigkeit und Ladezeit. Export für sherpa-onnx aus dem Hugging-Face-Repo `leogaudin/sherpa-onnx-nemo-parakeet-ultra-int8`, feste Revision `f7bc472`. Das Repo legt sein Export-Skript offen. Decoder und Joiner sind byte-gleich mit zwei anderen, unabhängigen Exporten, `tokens.txt` mit der Datei von v3. Ein zweites wählbares Modell gibt es weiterhin nicht.
  - Aufräumen [V]: Ordner früherer Modelle (`LEGACY_MODEL_IDS`, bisher `parakeet-tdt-0.6b-v3-int8`) löscht die App beim ersten Blick auf das Modell, einmal je Start. Am Desktop geschieht das in `LocalModelStore.state()`, auf Android vor jedem Zugriff auf das native Modul. Wer v3 geladen hatte, sieht danach „Modell herunterladen“ und lädt Ultra einmal neu.
  - Das Modell steckt nicht in der App. „Modell herunterladen“ in den Einstellungen lädt die Einzeldateien (Encoder, Decoder, Joiner, Tokens) mit Fortschritt und Prüfsumme; danach Status und „Löschen“. Ablage: Desktop `userData/models/`, Android im App-Dokumentenverzeichnis, nie im Aufgabenordner.
  - Fehlt das Modell, erscheint „Für das Diktieren auf dem Gerät zuerst das Modell in den Einstellungen herunterladen“, und die Einstellungen öffnen sich.
  - Desktop [V, Schritt 3]: Der Renderer dekodiert die WebM-Aufnahme mit `OfflineAudioContext` zu Float32 mono mit 16 kHz und schickt sie an den Main-Prozess. Dort erkennt `sherpa-onnx-node` 2.0.1 (`OfflineRecognizer.createAsync`, `decodeAsync`; das Add-on rechnet in eigenen Threads, die Oberfläche bleibt bedienbar). Das Add-on und das Modell werden beim Start einer Aufnahme vorgeladen [F, 15.11.2026], damit sie bis „Fertig“ meist bereit sind, und nach 5 Minuten ohne Diktat freigegeben (≈ 1 GB Speicher, auch nach einer abgebrochenen Aufnahme). Es liegt im RPM entpackt neben `app.asar` (`asarUnpack`). Modell unter `<Datenordner>/models/parakeet-ultra-int8`, Download nach `.part`-Datei, SHA-256-Prüfung und Umbenennen; feste Revision (siehe „Modell“). „Abbrechen“ während des Downloads, „Modell löschen“ danach.
  - Android [V, Schritt 4]: eigenes Expo-Modul `modules/local-stt` (Kotlin) mit dem offiziellen sherpa-onnx-AAR 2.0.1 (Variante mit statisch gelinkter onnxruntime) aus dem GitHub-Release. Gradle lädt das AAR beim Bauen in ein lokales Maven-Verzeichnis unter `android/.gradle` und prüft die SHA-256. Eine Keep-Regel schützt die sherpa-Klassen vor R8, weil das JNI über Feldnamen liest. Das Modul lädt das Modell selbst (`.part`, SHA-256, Fortschritt als Ereignis) ins App-Verzeichnis `files/models/`. Es dekodiert die m4a-Aufnahme mit `MediaCodec` zu mono, rechnet linear auf 16 kHz um und erkennt in einem Coroutine-Thread; die Aufnahme bleibt bei 44,1 kHz wie bisher. Das Modell wird beim Start der Aufnahme vorgeladen [F, 15.11.2026] und nach 5 Minuten ohne Diktat freigegeben. „Auf dem Gerät“ erscheint nur, wenn die native Bibliothek für die Architektur da ist. Das APK wächst je Architektur um die Bibliothek (arm64 ≈ 24 MB).
- **Schlüssel [F]:** je Anbieter ein eigener, gerätelokal wie in 4.9 (Android `expo-secure-store`, Desktop `safeStorage`), jeder maskiert, mit „Prüfen“ und „Entfernen“. Angezeigt wird nur der Schlüssel der gewählten Anbieter.
- **Netz [F]:** An den gewählten Erkennungs-Anbieter geht die Aufnahme (nicht bei „Auf dem Gerät“), an den Text-Anbieter Rohtext, Notiz, Titel und der Text für die Checkliste. Der Einstellungstext nennt die gewählten Anbieter.
- **Einstellungen [V, Schritt 1]:** Abschnitte „Spracherkennung“ (OpenAI-Schlüssel, Erkennungsmodell) und „Textmodell“ mit der Wahl OpenAI oder „Claude (Anthropic)“ (Desktop Auswahlliste, Android zwei Chips). Bei Claude erscheinen der Claude-Schlüssel und die Claude-Modelle; die OpenAI-Modelle bleiben gespeichert. Ohne Claude-Schlüssel wird das Diktat nicht bereinigt eingefügt; Titel und Checkliste melden „… einen Claude-API-Schlüssel in den Einstellungen hinterlegen“. Die Fehlertexte für Zeitüberschreitung und Serverfehler nennen keinen Anbieter mehr.
- **Einstellungen [V, Schritt 2]:** Im Abschnitt „Spracherkennung“ die Wahl OpenAI, Groq oder „Gemini (Google)“ (Desktop Auswahlliste, Android Chips), darunter Schlüssel und Modell des gewählten Anbieters. Liegen Erkennung und Text beim selben Anbieter, erscheint dessen Schlüssel nur einmal. Der Diktierknopf prüft den Schlüssel des Erkennungs-Anbieters; der Hinweis ohne Schlüssel lautet jetzt „Für das Diktieren einen API-Schlüssel in den Einstellungen hinterlegen“.
- **Reihenfolge der Umsetzung [F]:** erst Claude, dann Groq und Gemini, dann die lokale Erkennung am Desktop, zuletzt auf Android. Jeder Schritt wird einzeln ausgeliefert.
- **Nicht vorgesehen [F]:** Mistral, ElevenLabs, eigener Server, ein zweites lokales Modell (Whisper), Live-Mitschrift.

### 4.13 Diktieren bei normalen Aufgaben [F]/[V]

Wunsch vom 23.11.2026, Festlegungen mit dem Plan vom selben Tag freigegeben [F]; Umsetzung [V].

- **Zweck [F]:** Auch normale Aufgaben lassen sich diktieren, Titel und Beschreibung.
  - **Titel:** genau so, wie die Erkennung ihn liefert, ohne Bereinigung durch das Textmodell. Das gilt auch, wenn „Text bereinigen“ eingeschaltet ist. Geändert wird nur der Leerraum: Zeilenumbrüche und mehrfache Leerzeichen werden ein Leerzeichen, wie beim Tippen ins Titelfeld. Satzzeichen der Erkennung bleiben stehen, auch ein Schlusspunkt.
  - **Beschreibung:** bereinigt wie in 4.9 (Diktat als Daten, Prüfung der Bereinigung, Rohtext mit „Nicht bereinigt eingefügt“, wenn sie scheitert).
- **Orte [F]:**
  - Erfassung (4.1): Android Chip mit Mikrofon („Titel diktieren“, aus Platzgründen nur als Symbol [V]) neben „Beschreibung“ und „Bearbeiten“, dazu ein Mikrofon rechts im aufgeklappten Beschreibungsfeld. Desktop je ein Mikrofon rechts neben Titel und Beschreibung.
  - Detail einer normalen Aufgabe, nicht schreibgeschützt: Mikrofon rechts in der Titelzeile; für die Beschreibung der Chip bzw. Knopf „Diktieren“ wie bei Programmier-Einträgen (4.9).
  - Nicht bei Listen (4.6) und Programmier-Listen. Programmier-Einträge behalten das Diktat der Notiz, aber kein Titelmikrofon; ihren Titel schlägt die KI vor (4.10).
- **Einfügen [F]:**
  - Titel in der Erfassung: Ist das Feld leer, steht der Text allein darin, sonst wird er mit einem Leerzeichen angehängt. Die Aufgabe wird nicht automatisch angelegt; erfasst wird wie immer auf Knopfdruck.
  - Titel im Detail: Der diktierte Titel ersetzt den bisherigen (`setTitle`, nur das Feld, keine Umbenennung der Datei). Rückgängig geht wie bei jeder Titeländerung [V: ohne eigenen Hinweis, wie „Titel geändert“].
  - Beschreibung: angehängt mit Leerzeile (4.9). In der Erfassung klappt das Beschreibungsfeld dabei auf.
- **Bedienung [V]:**
  - Ablauf, Fehler, „Erneut versuchen“ und Abbruch wie 4.9. Das Ziel (Titel oder Beschreibung) wird beim Start festgelegt und gilt auch für „Erneut versuchen“.
  - Je Ansicht läuft höchstens ein Diktat; solange eines läuft, ist das andere Mikrofon ausgeblendet.
  - Android Erfassung: Während Aufnahme und Erkennung ersetzt die Aufnahmekarte aus 4.10 die Chipzeile; beim Titel mit dem Hinweis „Der Titel kommt genau so, wie er erkannt wird.“
  - Android Detail: Ein Titeldiktat zeigt seine Leiste direkt unter der Titelzeile, ein Diktat der Beschreibung wie bisher in der Beschreibungskarte. Desktop: Die Leiste steht in eigener Zeile unter dem jeweiligen Feld.
- **Erkennung und Bereinigung [V]:**
  - Hilfe für die Erkennung: „Diktierte Notiz zu einer Aufgabe.“ mit dem Aufgabentitel bzw. „Diktierter Titel einer Aufgabe.“ ohne den alten Titel. Bei Gemini entsprechend als Vokabular.
  - Die Anweisungen der Bereinigung sprechen bei normalen Aufgaben nicht von Softwareentwicklung; Schutzregeln, Beispiel und Prüfung bleiben gleich. Als Kontext steht „Aufgabe: <Titel>“.
  - Der Kontext (`kind: task`, `target: title | note`) reist am Desktop im bestehenden IPC-Aufruf mit; der Main-Prozess übernimmt nur bekannte Werte.
- **Netz [F]:** wie 4.9 und 4.12. Für einen Titel geht nichts an das Textmodell.

### 4.14 Termine im Titel erkennen [F]/[V]

Wunsch vom 26.12.2026: „Eingaben wie heute oder jeden Tag automatisch erkennen“; „heute“ heißt heute fällig [F]. Einzelheiten [V].

- **Wo:** nur in der Erfassung von Aufgaben (4.1), Desktop und Android, getippt oder diktiert. Nicht bei Listen, Programmier-Einträgen und beim Ändern eines Titels im Detail.
- **Einzelner Tag → `due`:** „heute“, „morgen“, „übermorgen“, Wochentage („Freitag“, „am Freitag“, „nächsten Freitag“; immer der nächste, nie der laufende Tag) und „in 3 Tagen/zwei Wochen/einem Monat“. Ein „bis“ davor gehört dazu.
- **Wiederholung → Serie** (Kalender, Bezugsfeld `due`, erster Termin ab heute): „jeden Tag“, „täglich“, „werktags“, „jeden Montag (und Donnerstag)“, „montags“, „jede Woche/jeden Monat/jedes Jahr“, „wöchentlich/monatlich/jährlich“, „alle 2 Wochen (am Dienstag)“, „jeden Monat am 15.“. Am Monatsende gilt der letzte Tag. Wiederholungen gehen einzelnen Tagen vor.
- **Titel:** Der erkannte Text fällt aus dem Titel weg. Mit Tageszeit („heute Abend“) bleibt der Titel ganz, damit nichts verloren geht. Bliebe kein Titel übrig, wird nichts erkannt.
- **Kein Treffer** bei mehrdeutigem Zusammenhang: „am Morgen“, „guten Morgen“, „vom Montag“, „Montag bis Freitag“, „jeden ersten Montag“, „heute-journal“ oder Wörter in Anführungszeichen.
- **Im Titelfeld:** Solange der Titel getippt wird, ist der erkannte Text dort hell orange hinterlegt (`#FDE7D8`, dunkles Design `#523620`) [F, 26.12.2026], am Desktop als Pille, auf Android ohne runde Ecken (Text im Eingabefeld kann dort keine). Beim Abwählen verschwindet die Hinterlegung.
- **Anzeige und Abwählen:** Ein Chip zeigt den Termin, bevor angelegt wird („Heute“, „täglich“): Desktop in der Fußzeile statt „Eingang“, Android als erster Chip. Das Kreuz (Android: Tipp auf den Chip) wählt ihn ab, das Wort bleibt dann im Titel; neu getippt wird es wieder erkannt.
- **Datei:** `inbox: true` bleibt (4.1). Aufgabe und Serie entstehen in einem Schreibvorgang, ein Rückgängig entfernt beides. Die Erkennung ist regelbasiert und braucht kein Netz (`packages/app/src/quickDate.ts`).
- **Nicht erkannt:** Uhrzeiten und Kalenderdaten wie „24.12.“; sie bleiben im Titel stehen.

### 4.15 Geteilte Listen [F]/[V]

Wunsch vom 30.12.2026, Entscheidungen in `.fragen/2026-12-30-1313-geteilte-einkaufsliste.md` [F]; Umsetzung [V].

- **Zweck [F]:** Die gemeinsame Einkaufsliste liegt im Web ([share-list](https://github.com/blaxcky/share-list), jeder mit dem Link hat Zugriff). Man fügt den Link in Markdoist ein und trägt dort ein und hakt ab; das gilt sofort auch auf der Webseite, und Änderungen des Partners erscheinen sofort in der App.
- **Umfang [F]:** nur vorhandene Links einfügen. Neue geteilte Listen legt man auf der Webseite an.
- **Ort [F]:** eigener Bereich „Geteilt“ unter Sammlungen, nach „Listen“. Desktop: Seitenleiste, Ctrl+9. Android: ⋯ Mehr → Geteilt. Er zeigt alle geteilten Listen nach Titel. Sie erscheinen in keiner Aufgabenansicht und nicht unter „Listen“, aber in der Suche.
- **Link:** `https://blaxcky.github.io/share-list/#<12 Ziffern>`, auch mitten in einem Nachrichtentext, oder nur die Nummer. Beim Einfügen prüft die App die Liste im Web; ohne Netz geht das nicht. Ein schon eingefügter Link öffnet die vorhandene Liste.
- **Datei [F]/[V]:** Die Einträge stehen auch in einer Markdown-Datei im Aufgabenordner: `kind: shared-list`, `share_url`, `title`, dazu `status: open` und `inbox: false` wie bei Listen. Der Body ist das Abbild des Webs: Einträge ohne Abschnitt, dann je Abschnitt eine Überschrift `## …`.
  - Das Original ist das Web. Die App schreibt den bestätigten Stand kurz nach jeder Änderung in die Datei. **Änderungen direkt in der Datei gehen nicht ins Web** und werden beim nächsten Abgleich ersetzt.
  - Der Inhalt hängt nur vom Stand im Web ab, `dateModified` bleibt stehen. Zwei Geräte mit demselben Stand schreiben also dieselben Bytes; das vermeidet Konfliktkopien der Ordner-Synchronisierung.
  - Das Spiegeln erzeugt keine Einträge im Verlauf.
- **Geöffnete Liste:** wie eine eigene Liste (4.6), offene Einträge zusätzlich nach Abschnitt, unten „Abgehakt (n)“. Neben der Zählung steht der Zustand: „Live“, „Offline, letzter Stand“ oder „Offline, n Änderungen werden nachgeholt“.
- **Aktionen [F]:** eintragen, abhaken, Text ändern, Eintrag löschen und „Abgehakte entfernen“ (beides mit „Rückgängig“ an der Meldung, der Eintrag kommt an seine alte Stelle), umbenennen, „Checkliste einfügen“ (4.11), Link kopieren und im Browser öffnen. Android öffnet statt „Kopieren“ das Teilen-Blatt, das auch kopieren kann [V].
- **Entfernen:** „Aus Markdoist entfernen“ legt nur die Datei in den Papierkorb. Im Web bleibt die Liste.
- **Abgleich [V]:**
  - Datenbank der Webseite (Firebase Realtime Database) über HTTP: Livestrom, solange die Liste offen und die App im Vordergrund ist. Beim Start, beim Zurückwechseln und beim Ziehen in der Übersicht gleicht sie jede geteilte Liste einmal ab. Ohne geteilte Liste geht nichts ins Netz.
  - Änderungen erscheinen sofort, liegen bis zur Bestätigung gerätelokal bereit und werden der Reihe nach geschrieben. Ohne Netz bleiben sie auch über einen Neustart erhalten und werden nachgeholt. Geschrieben werden nur die geänderten Felder; ändern beide denselben Haken, gilt der zuletzt angekommene.
  - Haken oder Text an einem inzwischen gelöschten Eintrag fallen still weg. Andere Ablehnungen meldet die App.
  - Grenzen der Webseite gelten: 500 Einträge, 200 Zeichen je Eintrag, 80 je Titel.
  - Am Desktop liegt das Netz im Main-Prozess, der Renderer kann nur Listennummern ansprechen.
- **Datenschutz:** Wer den Link hat, kann die Liste lesen und ändern. Der Link steht im Klartext in der Datei.
- **Nicht vorgesehen [F]/[V]:** geteilte Listen in der App anlegen, eigene Listen teilen, Reihenfolge ziehen, Benachrichtigungen, Übernahme von Änderungen aus der Markdown-Datei ins Web.

## 5. Wiederholungen

### 5.1 Begriffe, Serienabschnitte und Historie [V]

- **Wiederholungsart** (`recurrence_anchor`): `calendar` = fester Kalenderrhythmus; `completion` = ab tatsächlicher Erledigung. Das Aufgabenfeld `scheduled` bezeichnet unabhängig davon den geplanten Bearbeitungstag.
- **Bezugsfeld** (`recurrence_field`): `due` oder `scheduled`; dieses Feld trägt den Termin des aktuellen Vorkommens.
- **Uhrzeit [F, F005 Stufe 2]:** optional genau eine Uhrzeit aus `recurrence_start`; beim Fortschreiben wird sie ins Bezugsfeld übernommen. Keine mehreren Vorkommen pro Tag.
- **Serienabschnitt:** `recurrence_revision` identifiziert eine unveränderte Regel einschließlich Start, Art und Begrenzung. Die obersten Serienfelder und Historienlisten gehören ausschließlich zu diesem aktiven Abschnitt.
- **Vorkommensschlüssel K:** reguläres Datum innerhalb eines Abschnitts, auch bei Serien mit Uhrzeit. Die vollständige fachliche Identität ist `(Aufgaben-id, recurrence_revision, K)`. Einzelverschieben der angezeigten Frist ändert K nicht. Dasselbe Datum in zwei verschiedenen Abschnitten bezeichnet zwei verschiedene Vorkommen.
- **C und S:** Mengen der erledigten bzw. übersprungenen Schlüssel im aktiven Abschnitt. Reihenfolge und Duplikate sind bedeutungslos. Steht K in beiden Listen, wird es als erledigt angezeigt, aber die widersprüchliche Auflösung muss vor weiteren Serienaktionen geklärt werden. Zukünftige Einträge in S sind Ausnahmen.
- **Vergleichsbasis:** Regeltermine werden nach Kalendertagen verglichen; Uhrzeiten bestimmen die Frist und gegebenenfalls die UNTIL-Grenze. Aktionen erhalten einen einmal festgehaltenen Aktionstag und -zeitpunkt; Wiederholungsversuche lesen nicht erneut „jetzt“ als neue Erledigung.

**Archiv in derselben Datei:** `recurrence_archive` enthält pro früherem Abschnitt einen Snapshot mit `recurrence_revision`, `recurrence`, `recurrence_start`, `recurrence_anchor`, `recurrence_field`, optional `recurrence_offset_days`, `recurrence_instance`, `complete_instances` (C), `skipped_instances` (S), `status`, gegebenenfalls `due`, `scheduled`, `completedDate` und `last_completed_at`. Zusätzlich hält `closed_reason` (`rule-change`, `removed`) den Anlass fest. Es gibt keine verschachtelten Archive. Reihenfolge ist fachlich bedeutungslos, Revisionen sind eindeutig; zwei abweichende Snapshots derselben Revision sind ein Konflikt. Historien bleiben Datumsmengen ohne Erledigungszeit je Vorkommen [F, F006]. Archivfelder und unbekannte Inhalte innerhalb eines Snapshots bleiben erhalten.

**Neuer Abschnitt bei Regeländerung [F/V]:** Eine Änderung von Regel, Start, Serienuhrzeit, Art, COUNT oder UNTIL archiviert den alten Abschnitt vollständig und erzeugt eine neue Revision. Die neue Zählung beginnt mit dem in der Vorschau bestätigten ersten Vorkommen; alte C/S-Einträge und `last_completed_at` werden nicht übernommen. Künftige Ausnahmen des alten Abschnitts bleiben im Archiv und werden nur nach ausdrücklicher Auswahl in den neuen übernommen. Änderungen nur an Titel, Notiz, Priorität, Eingang, Abstand, Bezugsfeld oder am verschobenen Einzeltermin starten keine neue Zählung. Eine semantisch unveränderte Regel erneut zu speichern startet ebenfalls keinen Abschnitt.

Die ausdrückliche Editoraktion **„Ab jetzt noch N-mal“** beginnt dagegen auch dann einen neuen Abschnitt, wenn vorher schon dasselbe COUNT gespeichert war. Beispiel: vorher COUNT=5 und zwei Erledigungen, erneut „ab jetzt noch fünfmal“ = fünf neue, nicht drei verbleibende. Bei einem neuen Abschnitt nach Änderung liegt der erste Termin frühestens am Änderungstag; der gewählte spätere Start ist zulässig. Der neue Abschnitt ist offen, `completedDate` wird entfernt; ein alter `in-progress`-Zustand wird nicht übernommen. Bestehende Checklisten werden bei der Regeländerung nicht ungefragt zurückgesetzt; die Vorschau bietet das ausdrücklich an.

Damit gilt: **„noch fünfmal“ = fünf weitere Vorkommen des neuen Abschnitts, bisherige Historie bleibt sichtbar und zählt nicht mit.** Die bisherige Unterscheidung bei COUNT bleibt bestehen: Kalender zählt Regeltermine, Completion zählt Erledigungen (5.2). Externes Ändern einer bestehenden Regel mit neuem Zählbeginn muss dieselbe Abschnittsstruktur einhalten; aus einem überschriebenen RRULE-Text allein kann die App keine gelöschte alte Regel oder Historie rekonstruieren.

### 5.2 Berechnung und stabiles Einlesen

`aufgelöst(K)` ⇔ K ∈ C ∪ S, jeweils **nur im aktiven Abschnitt**.

`vorkommen(regel, start)` bezeichnet eine begrenzt ausgewertete Folge im floating-Modus, keine vollständige Materialisierung einer unendlichen Regel. Alle Aufrufe unterliegen den Grenzen aus Abschnitt 6.

**Lesen einer konsistenten Datei:**
1. `status: done` bleibt beendet; keine automatische Wiederöffnung oder Erledigung.
2. Bei einer offenen Serie ist `recurrence_instance` maßgeblich. Fehlt es, wird der dokumentierte, ausschließlich dateibasierte Lese-Standard aus 3.2 verwendet. Fehlt auch eine eindeutige Grundlage, erscheint eine Diagnose.
3. Ist K nicht aufgelöst, bleibt es unabhängig vom Lesetag aktuell. Eine überfällige offene Aufgabe wird nicht durch bloßes Öffnen, Aktualisieren oder Mitternacht weitergeschaltet.

**Inkonsistente Fremdbearbeitung: K steht bereits in C oder S, aber die Datei ist noch offen:**
- Bei `calendar` wird als konservative Vorschau das erste nicht aufgelöste Regelvorkommen **nach K** berechnet. Der Lesetag und `dateModified` sind keine Fortschreibungsbasis. Ein solcher Folgetermin darf weiterhin überfällig sein. Ist die Regel erschöpft, lautet die Diagnose „Serienende noch nicht übernommen“.
- Bei `completion` ist aus Datumslisten allein nicht sicher erkennbar, welche Erledigung oder welcher Skip die stehen gebliebene Frist auflösen sollte. Keine automatische Neuberechnung aus einem möglicherweise älteren `last_completed_at`. Die Aufgabe bleibt in Alle offenen und Probleme als „Fortschreibung klären“ sichtbar; der bereits aufgelöste alte Termin wird nicht als offene Frist gezählt.
- Diese Zustände schreiben nichts und sperren Erledigen, Überspringen und Fortschreiben. Die Aufgabe erscheint unter Probleme mit dem berechneten Vorschlag bzw. dem Hinweis „Fortschreibung klären“. In v1 stehen dafür nur „Regel bearbeiten“ (erzeugt nach 5.1 einen neuen Abschnitt) und „Wiederholung entfernen“ zur Verfügung; eine unabhängige Titeländerung repariert nicht nebenbei die Serie. Ein eigener Reparaturdialog „Fortschreibung übernehmen/klären“ ist **nach 1.0**. Bei unklarer Checklistenhistorie wird nichts zurückgesetzt.
- Beispiel: K = Mo 05.10.2026 ist erledigt, die nächste offene Kalenderinstanz ist Mo 12.10. Dieselbe Datei zeigt am 08.10. und am 20.10. denselben Korrekturvorschlag 12.10.; am 20.10. ist dieser Vorschlag überfällig, nicht heimlich auf 26.10. verschoben.

**Fortschreiben bei einer neuen Nutzeraktion auf das aktuelle K:**
- **calendar:** erstes Regelvorkommen ab `recurrence_start` mit Datum `o > max(K, Aktionstag)` und `o ∉ C ∪ S`. Der Rhythmus bleibt fest. Dazwischen verstrichene Termine werden nicht automatisch in C oder S eingetragen. Ein regulärer Termin am Tag einer verspäteten Erledigung ist damit abgedeckt.
- **completion, Erledigen:** B ist der Kalendertag der **neuen** tatsächlichen Erledigung, so wie er mit Offset in `last_completed_at` gespeichert wird; er wird beim Lesen auf einem Gerät in anderer Zone nicht neu datiert. Mit der Serienuhrzeit aus `recurrence_start` wird die Regel ab B ausgewertet. Gesucht ist das erste `o > B`, das **weder in C noch in S** steht. **Regeln ohne BY-Teile** (die Formularoptionen „n Tage/Wochen/Monate/Jahre nach Erledigung“) zählen als fester Abstand ab B mit Klemmen ans Monatsende, jeder Kandidat von B aus gerechnet: 31.10. + 1 Monat = 30.11., + 2 Monate = 31.12.; 29.02. + 1 Jahr = 28.02. Regeln mit BY-Teilen werden mit rrule ab B ausgewertet [F, Fragen-Tool 23.10.2026].
- **completion, Überspringen:** B = `max(K, Aktionstag)`; dieselbe Suche ohne Änderung von `last_completed_at`. Der berechnete neue aktuelle Schlüssel wird gespeichert, spätere Leser verwenden diesen gespeicherten Zustand.
- **Kollision bei sehr früher Erledigung [V]:** Bereits aufgelöste Datumsschlüssel werden in derselben Revision nicht wiederverwendet. Beispiel: wöchentlich, K = 19.10., erledigt am 12.10. → Kandidat 19.10. steht nun in C, daher nächster freier Kandidat **26.10.**. Die UI erklärt vor dem Abschluss diese Ausnahme vom einfachen Abstand. Ein früherer, noch freier Kandidat ist bei Completion zulässig; deshalb darf die zeitliche Reihenfolge der tatsächlichen Aktionen nicht aus dem größten Historien-Datum abgeleitet werden.
- **Kein weiteres Vorkommen nachweisbar:** nur bei regulärer Erschöpfung, nicht bei Berechnungsabbruch, `status: done`, `completedDate` = festgehaltener Aktionszeitpunkt; `recurrence_instance` bleibt als letzter Schlüssel stehen. Ein Timeout oder ungültige Regel beendet niemals automatisch eine Serie.

**Begrenzungen:**

| Fall | Bedeutung |
|---|---|
| `calendar`, `COUNT=N` | N erzeugte Regeltermine ab dem Start des **aktiven** Abschnitts einschließlich des ersten Termins. Übersprungene oder versäumte Slots verlängern diesen Kalender nicht. |
| `completion`, `COUNT=N` | Höchstens N eindeutige Erledigungen im aktiven C. COUNT wird vor der Bibliotheksberechnung entfernt und separat geprüft; nicht mit jedem neuen B zurückgesetzt. Skips zählen nicht als Erledigung. |
| `UNTIL` | Inklusive Grenze. Bei reinen Datumsserien ein Datum; bei Serien mit Uhrzeit normalisierte lokale Datumszeit. Eine im Formular gewählte Enddatum-Grenze schließt den Termin dieses Tages ein. Inkompatible externe Werttypen müssen ausdrücklich korrigiert werden. |
| COUNT und UNTIL gemeinsam | Ungültig; nicht still auf eine der Grenzen reduzieren. |
| `COUNT=1` | Das erste aktuelle Vorkommen ist vorhanden. Bei Kalender endet die Serie nach dessen Auflösung; bei Completion nach dessen Erledigung, beim Skip bleibt eine Erledigung übrig. |
| Geändertes COUNT | Neue Revision; „noch fünfmal“ beginnt bei null erledigten bzw. null vergangenen Regelterminen dieses neuen Abschnitts. |

**Beispiel:** Vorkommen Mo 05.10.2026, erledigt am Do 08.10.2026: `calendar`, `FREQ=WEEKLY;BYDAY=MO` → Mo 12.10.; `completion`, `FREQ=WEEKLY` → Do 15.10.

### 5.3 Fortschreiben der Datumsfelder [V]

1. Das Bezugsfeld erhält den neuen Schlüssel und gegebenenfalls die Uhrzeit aus `recurrence_start`, verschoben um `recurrence_field_shift_days`, falls gesetzt (Müllabfuhr: Frist am Vortag, 4.7, 5.7).
2. Ist das andere Datumsfeld gesetzt, wird sein Abstand zum Schlüssel übernommen: ausdrücklich gespeichertes `recurrence_offset_days`, sonst Differenz der Datumsanteile beider aktuellen Felder (das Bezugsfeld abzüglich des Versatzes). Die Uhrzeit des anderen Felds bleibt erhalten.
3. Ein nicht gesetztes anderes Feld bleibt leer, auch wenn ein alter Abstand gespeichert ist. Ungültige beteiligte Datumswerte müssen vor dem Fortschreiben korrigiert werden; sie sind keine Grundlage für eine implizite Berechnung.

Beim Festlegen eines Abstands im Wiederholungseditor wird er ausdrücklich gespeichert. **Vor dem ersten Einzelverschieben einer Serie mit zwei Terminen** wird ein bisher nur abgeleiteter Abstand aus den unverschobenen Werten festgehalten. Sonst könnte ein angeblich einzelnes Verschieben unabsichtlich alle Folgetermine verändern. Wechsel des Bezugsfelds verwendet denselben regulären Schlüssel, eine Vorschau und einen ausdrücklich neu bestimmten Abstand; eine verschobene Frist wird dabei nicht zur neuen Identität.

### 5.4 Aktionen, Vorbedingungen und Wiederholungsversuche [V]

Eine Serienaktion trägt Aufgaben-ID, Revision, K, den gelesenen Regel-/Zustandskontext und ihren einmal festgehaltenen Zeitpunkt. Dateizustand und Vorbedingungen werden vor dem Schreiben erneut geprüft. Eine reine Schlüsselbindung allein beweist keine Idempotenz und keine Konfliktfreiheit (7.3).

| Aktion | Wirkung und Vorbedingungen |
|---|---|
| **Serie anlegen** | Ersten passenden Termin auswählen, neue Revision mit leerem C/S und ohne `last_completed_at`; `recurrence_start` und `recurrence_instance` auf diesen Termin setzen. Bezugsfeld und Abstand in der Vorschau prüfen, `inbox` unverändert. Der erste Termin wird auch bei Completion direkt verwendet, nicht nochmals um ein Intervall verschoben. |
| **Vorkommen erledigen (K)** | Nur das aktuelle, offene, ungelöste K derselben Revision. K → C; tatsächlichen Zeitpunkt setzen; nach 5.2 fortschreiben. **K bereits in C: immer keine Änderung und kein Schreiben**, auch beim letzten Vorkommen und bei `status: done`. K in S bedeutet widersprechende Aktion, kein stilles Entfernen aus S. |
| **Überspringen (K)** | Nur das aktuelle, offene, ungelöste K derselben Revision. K → S; nach 5.2 fortschreiben, `last_completed_at` unverändert. **K bereits in S: keine Änderung und kein Schreiben.** K in C bedeutet Konflikt, keine Rücknahme der Erledigung. |
| **Vorzeitig / verspätet erledigen** | Gleiche Aktion; für Kalender gelten der feste Rhythmus und für Completion die Kollisionsregel aus 5.2. Die Vorschau zeigt den tatsächlichen Folgetermin. |
| **Ausnahme hinzufügen/entfernen** | Ein zukünftiges K derselben Revision ausdrücklich in S aufnehmen bzw. daraus entfernen; gleicher Zielzustand = kein Schreiben. Das aktuelle K wird mit „Überspringen“ bearbeitet. Eine Ausnahme auf einem erledigten K ist ein Konflikt. |
| **Einzelnes Vorkommen verschieben** | Nur Datumsfelder ändern, K und Revision bleiben gleich; Abstand nach 5.3 sichern. Die UI kennzeichnet den regulären Termin. Das Entfernen des Bezugsdatums ist bei laufender Serie gesperrt; stattdessen Bezugsfeld wechseln oder Wiederholung entfernen. |
| **Regel / Start / Art / Grenze ändern** | Alten Abschnitt archivieren, neue Revision und leere aktive Historie. Für beide Arten ersten passenden Termin ab dem im Editor gewählten Start bestimmen; Standard heute, bei Änderung nicht davor. Zustand und ausdrücklicher Zählungsneustart nach 5.1. Alte `last_completed_at`-Basis wird nicht übernommen. Vorschau zeigt den neuen Zählbeginn, die nächsten maximal 10 Termine und einen dadurch abgelösten überfälligen Alttermin. Dieser wird nicht als erledigt/übersprungen erfunden. |
| **Nur Abstand / Bezugsfeld ändern** | Kein neuer Abschnitt, kein COUNT-Neustart. Datumsfelder zum aktuellen K nach 5.3 neu berechnen; Einzelverschiebungen in der Vorschau sichtbar auflösen. |
| **Serie beenden** | „Aktuelles erledigen und Serie beenden“ oder „Serie ohne Erledigung beenden“. Beide Varianten binden an das angezeigte K; ist es inzwischen fortgeschrieben, Konflikt statt Beenden des neuen Vorkommens. Regel, K und Historie bleiben; `status: done`, `completedDate`. Keine Checklistenrücksetzung, wenn es kein neues offenes Vorkommen gibt. Wiederholung derselben Beenden-Aktion ändert auch die Zeitstempel nicht. |
| **Beendete Serie wiederöffnen** | Ohne neuen Abschnitt: ungelöstes gespeichertes K wieder öffnen, auch wenn überfällig. Ist K aufgelöst, nur einen aus dem gespeicherten Zustand eindeutig ermittelbaren zulässigen Folgetermin anbieten. Sind COUNT/UNTIL erschöpft oder ist Completion nicht rekonstruierbar, kein stilles Zurücksetzen: „Serie mit neuer Regel fortsetzen“ führt durch die Vorschau eines neuen Abschnitts. |
| **Wiederholung entfernen** | Aktiven Abschnitt mit `closed_reason: removed` archivieren, aktive Serienfelder/C/S/`last_completed_at` entfernen. Aufgabe wird Einzelaufgabe; Titel, Body, Status, Eingang und angezeigte Datumsfelder bleiben. Das Archiv bleibt sichtbar, löst allein aber keine Wiederholung aus. |
| **Sofortiges Undo** | Nur bei passendem Nachher-Hash: exakten Vorher-Zustand aus dem lokalen Journal wiederherstellen, einschließlich Archiv, Checklisten und Zeitstempeln. Kein neues Fortschreiben. |
| **Späte Historienkorrektur** | **nach 1.0.** In v1 wird die Historie nur angezeigt; Einträge lassen sich extern in der Datei ändern. |
| **Fortschreibung übernehmen/klären** | **nach 1.0.** In v1 gilt die Sperre aus 5.2 mit „Regel bearbeiten“ oder „Wiederholung entfernen“. |

**Schutz vor alten Aktionen:** Veraltete Revision, geänderte Regel, nicht mehr aktuelles ungelöstes K oder inzwischen widersprechender Zustand führen zu Aktualisieren/Konflikt statt automatischem Weiterschalten. Ein No-op verändert weder Datei noch `dateModified`, Checklisten oder Undo-Journal. Strukturänderungen, Reparatur, Historienkorrektur und Undo werden bei geändertem Basis-Hash nicht automatisch wiederholt; bei unklarem Schreibausgang zuerst Journal prüfen. Eine alte Aktion nach einem bewussten Undo darf nicht erneut als neue Erledigung abgespielt werden.

**Synchronisation:** Gleiche Revision und gleicher erledigter Schlüssel werden nur einmal gezählt. Unterschiedliche Regeln, Completion-Basen oder gegensätzliche Erledigen/Skip-Aktionen werden nicht durch pauschale Mengenvereinigung aufgelöst. Die Regeln aus 7.4 gelten auch dann, wenn beide Varianten dieselbe Aufgaben-ID haben.

### 5.5 Historienanzeige [F]/[V]

- Aktiver Abschnitt und archivierte Abschnitte werden gemeinsam, mit ihrer jeweiligen Regel und Abschnittszuordnung angezeigt. Datumslisten bleiben erhalten; ein Datum in verschiedenen Revisionen wird nicht versehentlich dedupliziert.
- **Kein Erledigungszeitpunkt je Vorkommen [F, F006]:** angezeigt wird „Vorkommen Fr 02.10.2026 – erledigt“. `last_completed_at` beschreibt nur die letzte Erledigung eines Abschnitts, keine lückenlose Ereignisgeschichte.
- „Erledigte Vorkommen (letzte 30 Tage)“ bezieht sich auf das reguläre Vorkommensdatum, nicht auf einen unbekannten tatsächlichen Erledigungstag.
- „Versäumt“ lässt sich nur bei Kalenderabschnitten mit bekanntem Regelraster und bekannter Fortschreibung ableiten. Der aktuell offene überfällige Termin heißt „offen / überfällig“, nicht „versäumt“. Bei Completion und unvollständiger Fremdhistorie werden keine angeblich vergangenen Solltermine erfunden; nach Regelwechsel bleibt die alte Historie mit der damaligen Regel verknüpft.

### 5.6 Checklisten bei Serien [V – vorgeschlagenes Verhalten]

- Nur beim erfolgreichen Wechsel zu einem neuen offenen Vorkommen wird in echten Markdown-Checklistenelementen das `x`/`X` durch ein Leerzeichen ersetzt. Markdown-Token und Quellbereiche bestimmen die Stellen; ein Regex allein reicht wegen eingerückter Code-Blöcke und verschachtelter Listen nicht. Fenced und eingerückte Code-Blöcke bleiben unverändert. Am Serienende, bei No-op, Konflikt oder bloßem Lesen kein Reset.
- Das sofortige Undo stellt den vorherigen Zustand exakt wieder her (4.4).
- Einzelaufgaben setzen nichts zurück.
- Ein Klick auf eine Checkbox in der Vorschau ändert genau ein Zeichen in der Quellzeile.

### 5.7 Serien mit fester Terminliste [V]

Neue Serienform vom 28.10.2026 für die Müllabfuhr (4.7). Sie folgt der Kalenderart; abweichend ist nur, woher die Termine kommen.

- **Form:** `recurrence_dates` statt `recurrence`, eine Liste reiner Daten. Reihenfolge und Duplikate sind beim Lesen bedeutungslos; die App schreibt die Liste aufsteigend und ohne Duplikate. Die Vorkommen sind genau diese Daten. `recurrence_anchor` ist immer `calendar`; `completion` ist ungültig (Probleme). `recurrence_start` wird beim Anlegen auf den ersten Listentermin gesetzt (fehlt er, ergänzt ihn die erste Serienaktion so, Entscheidung 23.10.2026). Für die Berechnung spielt er keine Rolle und wird beim Ergänzen von Terminen nicht angepasst. Keine Serienuhrzeit.
- **K, C, S, Revision, Archiv und stabiles Einlesen** wie bei Kalenderserien (5.1, 5.2). Ein K, das nicht in der Liste steht, ist eine Diagnose unter Probleme, keine stille Reparatur.
- **Versatz des Bezugsfelds [V, 09.12.2026]:** `recurrence_field_shift_days` (Müllabfuhr: −1) legt das Bezugsfeld um so viele Tage neben K; K, Terminliste, C und S bleiben die Termine selbst. Das andere Feld folgt weiter K plus Abstand (5.3). Fehlt `recurrence_instance`, ist K das Bezugsfeld minus Versatz. Eine Frist, die von K plus Versatz abweicht, gilt als einzeln verschoben. Abstand ändern und Bezugsfeld wechseln behalten den Versatz; der Archiv-Snapshot (5.1) enthält ihn. Formatversion 3 (3.2).
- **Fortschreiben:** erster Listentermin `o > max(K, Aktionstag)` mit `o ∉ C ∪ S`. Gibt es keinen, endet die Serie regulär (`status: done`, `completedDate`, K bleibt; 5.2). Das ist der Normalfall am Jahresende.
- **Abweichungen von 5.1 und 5.4:**
  - Neue Termine anfügen oder künftige, ungelöste Termine entfernen (nur der Import, 4.7) startet **keinen** neuen Abschnitt. Eine Terminliste hat weder Raster noch Zählung, und die Schlüssel bleiben eindeutige Daten; die Historie bleibt so über die Jahre ein durchgehender Abschnitt.
  - Eine beendete Serie (ausgeschöpft oder von Hand beendet) setzt der Import in derselben Revision fort, anders als „Beendete Serie wiederöffnen“, das bei Erschöpfung einen neuen Abschnitt verlangt.
- **Editor und Aktionen:** Der Wiederholungseditor zeigt die kommenden Termine, ihre Anzahl und den letzten Termin. Möglich sind Abstand ändern, Bezugsfeld wechseln, Ausnahmen, Einzelverschieben, Vorkommen erledigen oder überspringen, Serie beenden und Wiederholung entfernen. Nicht möglich sind „Regel bearbeiten“ (kein Umwandeln in eine RRULE und zurück) und Termine von Hand hinzufügen.
- **Wiederholung entfernen:** Der Archiv-Snapshot (5.1) enthält `recurrence_dates` statt `recurrence`.
- **Beschreibung:** „an festen Terminen (noch n, bis Sa 19.12.2026)“; im Filter zählt die Form als „Kalender“.
- **Umfang:** Die Liste wächst je Art um rund 15–30 Daten im Jahr. In v1 kürzt die App sie nicht automatisch.
- **Formatversion:** Dateien mit `recurrence_dates` tragen `format_version: 2` (3.2).

Beispiel (Restabfall, angelegt beim Import am 28.10.2026, Stand nach der Umstellung vom 09.12.2026):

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

## 6. Unterstützter Wiederholungsumfang

**Einfache Optionen** (Formular, mit deutscher Beschreibung, z. B. „jeden 2. Dienstag im Monat“):
- täglich, alle n Tage
- werktags (Mo–Fr)
- wöchentlich an einem oder mehreren Wochentagen, alle n Wochen
- monatlich: am Tag X (1–31), am letzten Tag, am n-ten oder letzten bestimmten Wochentag (1.–4., letzter), alle n Monate
- jährlich am Datum, alle n Jahre
- Ende: nie / am Datum (UNTIL) / nach n Kalenderterminen bzw. n Erledigungen (COUNT, je nach Art; 5.2). Bei Änderung ausdrücklich „ab dieser Änderung“, alte Historie bleibt.
- Art: Kalender / ab Erledigung („n Tage, Wochen, Monate nach Erledigung“; Monate und Jahre mit Klemmen ans Monatsende, 5.2)
- Bezugsfeld, Abstand, Ausnahmen

**Monatsende und Schaltjahr:** Wer beim Monats- oder Jahrestag 29, 30 oder 31 wählt, wird im Formular ausdrücklich gefragt:
- „Monate ohne diesen Tag auslassen“ (RFC-Verhalten, `BYMONTHDAY=31`) oder
- „stattdessen am letzten Tag des Monats“:
  - `BYMONTHDAY=-1` für den 31.;
  - `BYMONTHDAY=28,29,30;BYSETPOS=-1` für den 30.;
  - für den 29.02.: `BYMONTH=2;BYMONTHDAY=-1` (ergibt den 28.02. bzw. 29.02. im Schaltjahr) statt „nur in Schaltjahren“.

Alles lässt sich mit Standard-RRULE ausdrücken und wird pro Serie entschieden.

**Erweiterte Regeleingabe** (validiertes Textfeld mit Live-Vorschau der nächsten 10 Termine). Unterstützte RRULE-Teile:
- `FREQ=DAILY|WEEKLY|MONTHLY|YEARLY`, `INTERVAL`, `COUNT`, `UNTIL` (Datum oder lokale Datumszeit)
- `BYDAY` mit Ordinalen (±1…±53 je nach FREQ), `BYMONTHDAY` (±1…31), `BYMONTH`, `BYYEARDAY`, `BYWEEKNO`, `BYSETPOS`, `WKST`
- Uhrzeit nur über `recurrence_start`, nicht über Regelteile

**Validierung und begrenzte Berechnung [V]:** Neben der Positivliste werden Wertebereiche, doppelte Tokens, Kombinationen von FREQ und BY-Teilen, positive INTERVAL/COUNT-Werte, COUNT/UNTIL-Ausschluss und Datumstypen geprüft. Die Vorschau zeigt maximal 10 Termine; keine unbeschränkte `.all()`-Abfrage. Berechnung läuft außerhalb des UI-Threads in einem abbrechbaren Worker bzw. einem entsprechend isolierten nativen Auftrag. Nach spätestens 1 s wird der Auftrag beendet und „Berechnung zu aufwendig“ angezeigt; dies ist nicht gleichbedeutend mit „keine Termine“ und beendet keine Serie. Syntaktisch gültige unmögliche Regeln wie `FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=30` werden diagnostiziert. Ein Abbruch oder Parserfehler führt zu keinem Schreiben. Die konkreten Grenzen werden in M0/M3 auf beiden Laufzeiten nachgewiesen.

**Konkrete Grenzen [V, Review 23.10.2026, Nachprüfung 24.10.2026]:**
- `INTERVAL` höchstens 1000, `COUNT` höchstens 10000; größere oder nicht als sichere Ganzzahl darstellbare Werte sind ungültig.
- Zweistufige Suche ab dem Suchbeginn: Stufe 1 mit kurzem Horizont (DAILY 30, WEEKLY 30, MONTHLY 100, YEARLY 400 Jahre) für den Normalfall. Findet sie nichts, Stufe 2 über `400 × INTERVAL` Jahre, höchstens bis 9999. Der Gregorianische Kalender wiederholt sich nach 400 Jahren einschließlich Wochentagen und Schaltjahren; eine Regel, die nach dem Suchbeginn noch einen Termin hat, hat ihn daher innerhalb dieses Fensters. Beispiel: Schalttag am Montag springt über das Nicht-Schaltjahr 2100 von 2072 auf 2112 (40 Jahre).
- Zeitbudget je Abfrage 500 ms für beide Stufen gemeinsam, durchgesetzt auch ohne Treffer über einen Haken im rrule-Patch. Erreicht wird es nur von Regeln, die nie einen Termin erzeugen; dann gilt „Berechnung zu aufwendig“, nie Serienende.
- Die Formularvorschau verwendet für den ersten Termin dieselbe Berechnung wie „Serie anlegen“ (erster Regeltermin ab Start, mit Serienuhrzeit und UNTIL). Lässt sich nach dem ersten Termin der Folgetermin nicht berechnen, wird die Regel mit „Berechnung zu aufwendig“ abgelehnt statt angelegt.
- Kein geschriebenes Datumsfeld liegt nach dem Jahr 9999: weder der Vorkommensschlüssel noch das über den Abstand abgeleitete zweite Feld. Sonst wird die gesamte Aktion mit Hinweis gesperrt.
- rrule.js 2.8.1 wird mit einem versionierten Patch ausgeliefert (`patches/rrule@2.8.1.patch`, CJS- und ESM-Build): Abbruch hinter UNTIL, Zeitbudget-Haken je Zählzeitraum, BYSETPOS-Treffer nach Zeitwert dedupliziert, negative BYSETPOS-Positionen jenseits der Kandidatenliste verworfen. Zusätzlich ignoriert die Engine einen doppelt gelieferten Termin, bevor COUNT zählt.

Für Regeln außerhalb der einfachen Optionen gibt es eine deutsche Beschreibung nur, soweit der eigene Beschreiber sie abdeckt. Sonst werden Rohregel und Terminvorschau angezeigt.

**Ehrlich benannte Einschränkungen:**
- Nicht unterstützt (wird gelesen, angezeigt, aber gesperrt):
  - `FREQ=HOURLY|MINUTELY|SECONDLY`, `BYHOUR`, `BYMINUTE`, `BYSECOND` [F, F005]
  - `RSCALE`/`SKIP` (RFC 7529), `BYEASTER`, `TZID`
  - `RDATE`/`EXRULE`/`EXDATE` innerhalb von `recurrence` (Ausnahmen stehen stattdessen in `skipped_instances`)
  - mehrere Regeln pro Aufgabe
- **DTSTART-Behandlung:** Der Editor setzt den ersten Termin immer auf ein zur Regel passendes Datum; für Fremddateien wird rrule.js-Verhalten ausdrücklich verwendet und ein unpassender Start diagnostiziert. Beim Kalendermodus zählt COUNT nur die erzeugten Regelvorkommen. Die eigene COUNT-Semantik für Completion steht in 5.2 und wird nicht dem Bibliothekszähler überlassen.
- **Unbekannte oder ungültige Regeln:** Der eigene Tokenizer prüft gegen eine Positivliste. Bei Abweichung:
  - Rohtext anzeigen und Hinweis unter Probleme.
  - Erledigen, Überspringen und Fortschreiben sind gesperrt; möglich sind nur „Regel bearbeiten“ und „Wiederholung entfernen“.
  - Die Regel wird nie vereinfacht oder neu geschrieben. Andere Feldänderungen lassen sie byte-genau stehen.

**Uhrzeiten in v1 [F, F005 Stufe 2]:**
- **Enthalten:** optional eine feste Uhrzeit pro Vorkommen (`recurrence_start` mit Uhrzeit), Anzeige z. B. „Fr 16.10., 12:00“. Der Mehraufwand ist gering, vor allem Tests und Darstellung.
- **Nicht enthalten:** mehrere Vorkommen pro Tag (z. B. `BYHOUR=8,20`) sowie stündliche oder minütliche Regeln. Solche Regeln werden gelesen, angezeigt und byte-genau erhalten, aber gesperrt (siehe oben).
- **Spätere Erweiterung:** Mehrere Vorkommen pro Tag benötigen eine neue Formatversion mit anderen Vorkommensschlüsseln und explizitem Verhalten älterer Leser (3.2). Nicht Teil von v1.

## 7. Einlesen, Speichern, Konflikte

### 7.1 Einlesen und Cache-Gültigkeit [F]/[V]

- **Zeitpunkte:** beim Start, Zurückwechseln und manuell; Desktop zusätzlich Watcher-Ereignisse. Eine schnelle Anzeige aus dem Cache ist erlaubt, muss bis zum Abgleich aber als noch nicht geprüft erkennbar sein.
- **Schneller Abgleich:** Metadaten in einer Verzeichnisabfrage holen; hinzugefügte Dateien und solche mit geänderten/fehlenden Metadaten lesen und hashen. `mtime` und Größe sind Hinweise, kein Inhaltsnachweis; beide dürfen bei SAF unbekannt sein. Er läuft beim Zurückwechseln nach höchstens 30 Minuten im Hintergrund. Ein fehlerfrei abgeschlossener schneller Abgleich gilt als Prüfung: Der Hinweis „aus dem Zwischenspeicher“ verschwindet. Restrisiko: Eine externe Änderung mit gleicher mtime **und** Größe fällt erst beim nächsten vollständigen Abgleich auf; Schreiben prüft ohnehin den Hash. [F, `.fragen/2026-10-24-1721-startzeit.md`]
- **Vollständiger Abgleich:** beim Start, beim Zurückwechseln nach mehr als 30 Minuten im Hintergrund und bei ausdrücklichem „Neu einlesen“ werden anschließend **alle** Aufgabendateien in begrenzten Batches gelesen/gehasht, unabhängig von Größe und mtime. Ein Watcher-Überlauf löst dasselbe aus. Ein bereits laufender Scan wird nicht doppelt gestartet. Fortschritt und Abbruch erscheinen, sobald ein Abgleich länger als 1 s läuft; kürzere Abgleiche bleiben unsichtbar. Der Lade-Kreisel von „Ziehen zum Aktualisieren“ erscheint nur beim Ziehen selbst. [F, `.fragen/2026-10-24-1721-startzeit.md`] Auf Android bleibt manuelles Aktualisieren während längerer Vordergrundnutzung der Weg für externe Änderungen. Ein defekter/fehlender Cache ist jederzeit aus den Dateien rekonstruierbar.
- **Fehler sind keine Löschungen:** Nur eine vollständig erfolgreich aufgelistete Ordnerebene darf verschwundene Dateien aus dem Index entfernen. Bei entzogener Berechtigung, nicht erreichbarem Ordner oder Lesefehler bleibt der letzte bekannte Stand als veraltet sichtbar und schreibgeschützt; kein leerer Ordner wird vorgetäuscht.
- **Einlesen schreibt nie [F]:** keine Dateireparatur, ID-Vergabe, Migration oder Serienfortschreibung allein durch Lesen. Auch der vollständige Scan ändert keine Datei.
- **Ungültige Dateien:** Syntaxfehler, doppelte YAML-Schlüssel, Frontmatter ohne Mapping, ungültiges UTF-8 und nicht unterstützte Formatversionen erscheinen verständlich unter Probleme. Bei Syntax-/Formatfehlern keine automatischen Metadatenänderungen. Feldweise ungültige Werte werden nach 3.2/4.2 behandelt; unbekannte Inhalte bleiben erhalten.
- **Externe Änderungen:** Umbenennungen über ID zuordnen, lokale Referenzen aktualisieren. Ohne stabile ID darf die App eine Umbenennung nicht als gesicherte Identität behaupten. Bei geänderter/gelöschter Datei bleiben Editor und lokaler Entwurf erhalten; „Als neue Datei speichern“ bzw. Konfliktdialog anbieten. Die App erzeugt eine extern gelöschte Datei nicht durch Autosave erneut.
- **Ordnergrenze:** Versteckte Einträge und Unterordner nicht einlesen; Papierkorb wird nur über seinen eigenen Adapterbereich gelesen. Desktop-Symlinks werden nicht verfolgt. Vor jedem Schreiben werden Referenz und Zugehörigkeit zum gewählten Ordner erneut geprüft.

### 7.2 Formaterhaltendes Schreiben [F]/[V]

- Frontmatter und Body werden an der schließenden `---`-Zeile getrennt. Erhalten bleiben BOM, Zeilenenden (LF/CRLF) und ein fehlender Abschlusszeilenumbruch.
- **Metadatenänderung = chirurgische Änderung:**
  1. Das Frontmatter wird mit `yaml` 2.x geparst; alle Knoten tragen Quellbereiche.
  2. Für jedes geänderte Feld wird nur der Quelltext genau dieses Schlüssel-Wert-Paars ersetzt (bei Listen inklusive Folgezeilen).
  3. Neue Felder werden vor dem schließenden `---` angehängt; entfernte Felder verlieren nur ihre eigenen Zeilen.
  4. Alle übrigen Bytes, einschließlich unbekannter Felder, Kommentare und Anführungszeichen-Stile, bleiben identisch.
- **Grenzen:**
  - Kommentare **innerhalb** eines geänderten Paares können entfallen.
  - Frontmatter mit YAML-Ankern oder Aliasen, die geänderte Felder betreffen, wird nicht automatisch bearbeitet. Es erscheint ein Hinweis, die Datei extern zu bearbeiten.
- Der Body wird bei Metadatenänderungen byte-genau übernommen. Änderungen am Body gibt es nur über den Editor, das Umschalten einer Checkbox oder das Zurücksetzen von Checklisten [F].
- **Selbstprüfung vor jedem Schreiben:**
  1. Den neuen Text erneut parsen.
  2. Prüfen, dass die gewünschten Werte stimmen, alle anderen Felder gleich sind und der Body unverändert bzw. nur wie vorgesehen geändert ist.
  3. Schlägt eine Prüfung fehl, wird nicht geschrieben und eine Fehlermeldung angezeigt.

### 7.3 Schreiben, Nebenläufigkeit und Wiederherstellung [V]

**Vergleich mit der gelesenen Ausgangsfassung:** Jede Änderung kennt SHA-256-Hash, betroffene Werte und fachliche Vorbedingungen ihrer Basis. Direkt vor dem Schreiben wird erneut gelesen. Bei abweichendem Hash gilt:
- Gleicher gewünschter Zielwert bereits vorhanden: No-op, soweit die Aktionsvorbedingungen eindeutig erfüllt sind. Keine erneuten Zeitstempel oder Checklistenänderungen.
- **Unabhängige Änderungen:** Nur wenn alle gelesenen/geschriebenen Abhängigkeiten unverändert sind, darf die Aktion auf den frischen Text angewandt werden. Beispiel: extern geänderter Body plus lokale Prioritätsänderung lässt den externen Body erhalten.
- **Gleiches Feld oder fachlich gekoppelter Zustand:** Konflikt. Beispiel: dieselbe Frist extern auf Montag und lokal auf Freitag geändert; kein stilles Überschreiben. Bei Serien sind Revision, Regel, Start, Art, Begrenzung, aktuelle Instanz, Historie, Datumsfelder und Completion-Basis gekoppelt. Soll ein Checklistenzustand zurückgesetzt werden, gehört auch der Body zum Prüfbereich.
- **Textbearbeitung:** Ausgangsfassung, aktueller Dateitext und eigener Entwurf bleiben verfügbar. „Meine Version“, „Datei-Version“ und „Beide behalten“ sind bewusste Entscheidungen; auch nach dem Dialog muss der Hash der verglichenen Dateiversion noch passen. Ein neu aufgetretener Konflikt wird nicht übergangen.
- Strukturänderungen, Historienkorrektur und Undo werden nie blind auf einen anderen Stand übertragen. Automatische unabhängige Wiederholungen sind auf drei Versuche begrenzt; danach Entwurf erhalten und erneutes Speichern anbieten.

**Vorgänge und Reihenfolge:** Pro Datei eine Schreibwarteschlange mit eigener Vorgangs-ID und festem Aktionszeitpunkt. Ein wartender Auftrag wird beim Undo, Ordnerwechsel oder einer widersprechenden Änderung ungültig und nicht erneut abgespielt. Auf beiden Plattformen protokolliert ein dauerhaftes, app-lokales Operationsjournal vor Beginn mutierender Dateioperationen Vorgangs-ID, Art, Quell-/Zielreferenzen, Vorher-Hash/-Inhalt, gewünschten Inhalt und erreichte Phase. Es ist **kein löschbarer Cache**. Offene Vorgänge werden vor neuen Schreibaktionen auf betroffene Dateien geklärt. Eigene Watcher-Echos werden nur anhand des bestätigten Nachher-Hashes erkannt.

**Desktop (Fedora), bestehende Datei:**
1. Journal samt Wiederherstellungsinhalt dauerhaft schreiben.
2. Eindeutig benannte temporäre Datei `.markdoist-<vorgangs-id>.todo-tmp` im selben Ordner anlegen, schreiben und `fsync`. Der unabhängige Kurzname bleibt auch bei langen Zieldateinamen innerhalb des Dateisystemlimits.
3. Ziel-Hash prüfen; Konflikt beendet den Ersetzungsversuch, beide Fassungen bleiben erhalten.
4. `rename` über das Ziel, anschließend `fsync` des Ordners.
5. Ergebnis prüfen und Journal abschließen.

Bei Prozessabbruch bleibt die alte oder neue Zieldatei vollständig. Verwaiste Temp-Dateien werden beim Start anhand des Journals zugeordnet; unbekannte Inhalte nicht pauschal löschen. Eine bereinigte Temp-Datei darf erst entfernt werden, wenn ihre benötigte Fassung gesichert oder der Vorgang bestätigt abgeschlossen ist. Es gibt keine Zusicherung, dass ein externes Sync-Programm kurzlebige Dateien nie sieht; solche versteckten Dateien werden von Markdoist ignoriert. Das vorhandene Sync-Setup wird nicht umkonfiguriert.

**Android (SAF), bestehende Datei:** Atomarer Austausch ist für den vorgesehenen Provider nicht zugesichert. Vorgehen:
1. Operationsjournal mit altem und gewünschtem Inhalt dauerhaft speichern; schlägt das fehl, keine Zieldatei öffnen/kürzen.
2. Ziel erneut lesen und Hash prüfen.
3. `openFileDescriptor(uri, "wt")` zum ausdrücklichen Kürzen, schreiben, `flush` und `FileDescriptor.sync()`; notwendige Provider-Fähigkeiten werden in M1 überprüft.
4. Zurücklesen und Nachher-Hash prüfen. Erst dann Erfolg anzeigen und Journal abschließen.

**Wiederherstellung nach Abbruch/unklarem Ausgang:**
- Zieldatei entspricht dem gewünschten Inhalt: Vorgang abschließen, keine fachliche Aktion erneut ausführen.
- Zieldatei entspricht der Ausgangsfassung: ausstehende Änderung zum erneuten Speichern anbieten; keine neue Erledigungszeit bestimmen.
- Datei fehlt oder hat einen dritten Inhalt: nichts automatisch überschreiben/neu anlegen. Aktuelle Datei, Vorher- und gewünschte Fassung als Wiederherstellungsfall anbieten.
- Abgeschlossene Journal-Fassungen bleiben mindestens 7 Tage als lokale Sicherung erhalten; ungelöste Fälle und ungespeicherte Entwürfe werden nicht automatisch entfernt. Das 50-Aktionen-Limit des Undo-Journals gilt nicht für offene Wiederherstellungsfälle.

**Neue Dateien, Umbenennen, Papierkorb und Kopieren/Löschen:**
- Neuanlage: Name exklusiv vergeben, nie eine vorhandene Datei ersetzen; Vorgang vor Erstellung journalisieren. SAF-`createDocument` mit MIME-Typ `application/octet-stream`, tatsächlich vergebenen Namen/URI übernehmen. Leere oder unvollständige neue Dateien nach einem Abbruch werden mit dem Journal verknüpft, nicht als erfolgreicher Abschluss behandelt. Ein Wiederholungsversuch prüft zuerst das schon erzeugte Dokument.
- Umbenennen und providerseitiges Verschieben: Berechtigung/Fähigkeiten und Quell-Hash prüfen, Quell-/Zielreferenzen und Phasen journalisieren, zurückgelieferte URI übernehmen und Ergebnis verifizieren. Unklarer Ausgang wird vor einem erneuten Versuch durch Lesen beider Orte geklärt.
- Fallback Kopieren/Löschen: **Ziel vollständig schreiben, zurücklesen und Hash prüfen; danach Quelle erneut lesen und mit dem kopierten Quell-Hash vergleichen; erst dann Quelle löschen.** Ändert sie sich dazwischen oder scheitert ein Schritt, beide Fassungen behalten und den Vorgang als offen melden. Nach Abbruch zwischen Kopie und Löschen wird nicht nochmals kopiert, sondern der dokumentierte Zustand geprüft.
- Papierkorb-Wiederherstellung verwendet dieselbe Strategie; Namenskollisionen erzeugen ein Suffix. „Papierkorb leeren“ zeigt Umfang und Endgültigkeit an und bearbeitet nur die bestätigten Dateien/Hashes. Neue oder inzwischen geänderte Papierkorbdateien werden nicht mitgelöscht.
- Journale und Prüfschritte mindern Fehlerfolgen; das Rennen zwischen letzter Prüfung und externem Schreiben/Löschen bleibt bestehen (7.5).

**Unterstützter Provider:** lokaler gemeinsamer Speicher (`com.android.externalstorage.documents`). Andere Provider werden im Ordnerdialog abgewiesen, nicht mit ungeprüften Garantien zugelassen. Cloud-Provider sind nicht Teil von v1.

### 7.4 Konflikte und fachlich konsistente Varianten [F]/[V]

- Varianten werden über gleiche Aufgaben-ID, zusätzlich bekannte Sync-Konfliktnamen, Journalfälle und Abweichungen beim Speichern erkannt. Unbekannte Konfliktnamen ohne gemeinsame ID können nicht zuverlässig zugeordnet werden; Dateien ohne ID werden deshalb nicht vorschnell zusammengeführt.
- Die Oberfläche zeigt Feldvergleich und Body-Diff. Verfügbare Entscheidungen in v1: **eine ganze Variante behalten** (die andere wandert in den Papierkorb) oder **beide Dateien behalten** (die Kopie erhält eine neue ID). Feldweises Zusammenführen, manuelles Zusammenführen im Editor und das Vereinigen von Historieneinträgen sind **nach 1.0**.
- **Serienzustand als zusammengehöriges Ganzes:** Weil nur ganze Varianten gewählt werden, bleibt der Serienzustand automatisch konsistent. Es wird weder automatisch der spätere Schlüssel noch der spätere Zeitstempel bevorzugt.
- **Keine automatische Entscheidung [F].** Alle Quellfassungen werden vor dem Schreiben gesichert. Erst nach geprüftem Speichern der gewählten Fassung werden ausdrücklich verworfene Varianten mit weiterhin passendem Hash in den Papierkorb verschoben. Scheitert die Bereinigung, bleiben die übrigen Varianten mit Hinweis stehen.
- „Kopie erhält neue ID“ ist eine ausdrückliche Aktion. Es wird kein stilles Löschen nach Zeitstempel oder Dateinamen vorgenommen.

### 7.5 Ehrliche Grenzen [F]

- Es gibt keine Dateisperren.
- Zwischen Hash-Prüfung und Schreiben bleibt ein kleines Zeitfenster: auf dem Desktop Millisekunden, auf Android länger, da ohne atomares Ersetzen. Schreibt genau in diesem Fenster ein anderes Programm, kann dessen Änderung verloren gehen.
- Ein externer Editor mit offenem, ungespeichertem Puffer (z. B. Obsidian mit Autosave) kann App-Änderungen später überschreiben. Die App bemerkt das danach nur als Fremdänderung, nicht als Konflikt.
- Falls das externe Sync-Programm Konfliktkopien erhält, kann die App sie nach 7.4 anzeigen. Nicht jedes Sync-Verfahren garantiert eine solche Kopie; still verworfene Fassungen kann die App nicht aus dem Nichts rekonstruieren.
- Obsidian liest denselben Ordner am Handy mit (F012). Solange Obsidian nur liest, gibt es keine Konflikte. Bearbeitest du dieselbe Datei gleichzeitig in Obsidian und in Markdoist, gilt die Grenze oben.
- Auf Android gibt es keine native Dateiüberwachung. Änderungen werden durch die Abgleiche aus 7.1 sichtbar. Ein fremder Schreiber kann auch einen Zwischenstand eines SAF-Schreibvorgangs beobachten; lokale Journale sind keine geräteübergreifende Transaktion.

### 7.6 Entwürfe und Fehlerzustände [V]

- Editorzustand und zuletzt erfolgreich gespeicherter Dateistand werden getrennt geführt. Während der Eingabe wird ein lokaler Entwurf mit Ordneridentität, Dateireferenz, Aufgaben-ID, Basistext/-Hash und aktuellem Text fortlaufend gesichert, bevor ein späteres Autosave die gemeinsame Markdown-Datei schreibt. Entwürfe werden bei Neustart wieder angeboten, nicht ungefragt über die Datei geschrieben.
- Die UI unterscheidet „Änderungen offen“, „Entwurf lokal gesichert“, „Datei gespeichert“, „Speichern fehlgeschlagen“ und „Konflikt“. Bei abruptem Prozess-/Geräteausfall können noch nicht dauerhaft gesicherte letzte Eingaben verloren gehen; es gibt kein pauschales Null-Datenverlust-Versprechen.
- Voller Speicher, Schreibschutz, entzogene Berechtigung und fehlende Dateien erhalten konkrete Meldungen. Puffer/Entwurf bleiben erhalten; Wiederholen oder „Als neue Datei speichern“ sind möglich. Ein fehlgeschlagenes Speichern darf die Aufgabe nicht als erfolgreich erledigt aus der Liste verschwinden lassen.
- Bei Ordnerwechsel werden Schreibaufträge des alten Ordners beendet oder angehalten und Entwürfe dem alten Ordner zugeordnet. Nichts wird automatisch in den neu gewählten Ordner geschrieben. Erneute SAF-Freigabe ist eine Reparaturaktion; ohne Freigabe keine Schreibversuche.
- Journal, Undo, lokale Entwürfe und Cache sind getrennte Datenbestände. Cache löschen entfernt keine Wiederherstellungsdaten. Eine Deinstallation kann app-private Sicherungen/Entwürfe und Berechtigungen entfernen, auch wenn die Markdown-Dateien in Documents erhalten bleiben.

## 8. Meilensteine [V]

Jeder Meilenstein endet mit grünen automatisierten Tests und einer kurzen Abnahmenotiz.

| # | Inhalt | Ergebnis / Ausgang |
|---|---|---|
| **M0 Werkzeugkette + Auslieferung** | Monorepo, TS, Lint, Vitest, minimale Electron-/Expo-Apps. Nach ausdrücklichem Umsetzungsauftrag Repository/CI anlegen. Hermes-Spike für YAML, RRULE, Zeitzonenauflösung und abbrechbare Regelberechnung. Release-Warteschlange, SHA-Bindung, Versionsvergabe und Wiederholungsversuche prüfen. Expo-Werkzeuge nach 2.3 einrichten: SDK über `expo-upgrade` pinnen, `expo-mcp` als Entwicklungsabhängigkeit. | Beide Apps starten. Ein MCP-Screenshot und ein MCP-Tap gegen den Development-Build im Emulator funktionieren. APK-Update mit gleicher Signatur/höherem versionCode im API-36-Emulator; RPM-Installation im Fedora-43-Container. Drei schnelle Pushes erzeugen drei vollständige Releases. Obtainium wählt den neuesten Versionsstand auch nach verspätetem Nachholen eines älteren Releases. |
| **M1 Durchgängiger Dateizugriff + frühe Abbruchtests** | Minimaler Lese-/Schreibpfad, Desktop-/SAF-Adapter, Operationsjournal, dauerhafte Berechtigung, Neuanlage, Umbenennen, Verschieben und Wiederherstellen; Minimal-UI mit Fehlerzuständen. | Ordner wählen, extern ändern, App/Emulator neu starten. Abbruch an jeder Journal-/Schreib-/Kopier-/Löschphase, fehlende Berechtigung und voller Speicher werden bereits hier geprüft. Externe Änderungen werden mit Editor und adb einschließlich gleichzeitiger Änderungen simuliert; dies prüft die Dateischnittstelle, keine Garantie für jedes reale Sync-Setup. Keine Handy-Prüfliste. |
| **M2 Dateiformat und Wiederherstellung** | Vollständiges Schema einschließlich Formatversion und Abschnittsarchiv, Diagnosen, Serializer, Dateinamen, Papierkorb, Undo und lokale Entwürfe, vollständige Scans | Golden-Tests und AK-07 bis AK-11 sowie AK-22, AK-24, AK-34, AK-36, AK-37 grün; offene Journale/Entwürfe überstehen Neustart und Cache-Neuaufbau. |
| **M3 Datums- und Wiederholungskern** | Ansichten, Filter, Suche, Datumstypen, RecurrenceEngine, semantischer Validator, Abschnittswechsel und alle Aktionen aus 5.4 | Eigenschaftstests für Reihenfolge und Aktionswiederholung, COUNT/UNTIL-Grenzen, stabile Lesereparatur, Konfliktvorbedingungen, dateutil-Fixtures und Zeitzonen-/Abbruchtests grün. |
| **M4 Desktop-UI v1** | Ansichten, Schnellerfassung, Detail mit Feldern, CodeMirror + Vorschau, Filter und Suche, Tastatur, hell/dunkel, Undo, Probleme-Ansicht | Playwright-E2E grün |
| **M5 Android-UI v1** | dieselben Funktionen mit Touch-Bedienung, WebView-Vorschau, Wischgesten, App-Verknüpfung „Neue Aufgabe“. Während der Entwicklung prüft die Umsetzung jede Ansicht per MCP-Screenshot und -Tap im Emulator (2.3). | Maestro-Flows auf dem Emulator (API 36) grün; das Release-APK installiert sich als Update im Emulator |
| **M6 Wiederholungs-UI** | einfacher Editor, Monatsende-Abfrage, erweiterte Regeleingabe mit Validierung, Vorschau, deutscher Beschreibung, Historienansicht, Rücknahme, Serie beenden; beide Plattformen | Abnahme der Wiederholungskriterien |
| **M7 Gesamtrobustheit und Leistung** | Konfliktansicht (ganze Variante wählen), integrierte Wiederholungen der frühen Abbruchtests mit echten Oberflächen, Leistung mit 2 000 Dateien, simulierte konkurrierende Änderungen auf Desktop und API-36-Emulator | Alle Kriterien aus Abschnitt 9. Ziel: Cache-Anzeige Desktop < 2 s, Android < 3 s, Android-Vollscan < 15 s und Suche < 100 ms bei 2 000 Aufgaben à höchstens 4 KiB. API-36-AVD mit 4 vCPU/4 GiB, Host und Messverfahren dokumentieren; keine Übertragung als Garantie auf dein Handy. |
| **M8 Version 1.0** | RPM und signierte APK über den Release-Workflow, README und `docs/DATEIFORMAT.md` | Version 1.0 als GitHub-Release, über Obtainium und `dnf` installierbar |
| **M9 Müllabfuhr und kompakte Leiste** (umgesetzt 28.10.2026) | In dieser Reihenfolge, jeder Teil ein eigener Commit und erst nach grünen Tests gepusht: **(a)** Android-Leiste mit vier Reitern und Mehr-Blatt (4.5), alle Maestro-Flows mit `tab-done`/`tab-lists` umstellen. **(b)** Kern: Serienform feste Terminliste (5.7), `format_version: 2`, `waste_type`, Diagnosen; Eigenschaftstests mit dem bestehenden Invarianten-Orakel. **(c)** `packages/app`: ICS-Einleser und Importabgleich mit Vorschau (4.7), Tests mit anonymisierter Fixture. **(d)** Desktop: Seitenleiste, Müllabfuhr-Übersicht, Abfuhrart-Ansicht, Importdialog, Playwright. **(e)** Android: Müllabfuhr-Übersicht und Abfuhrart-Ansicht hinter „Mehr“, Maestro mit vorab angelegten Müllabfuhr-Dateien. | AK-45 bis AK-47 grün. `docs/DATEIFORMAT.md` beschreibt `recurrence_dates`, `waste_type` und Formatversion 2; Abnahmenotiz in `docs/ABNAHME.md`. |

## 9. Abnahmekriterien

**Testumgebung:** feste Testuhr, standardmäßig „heute = Mo 12.10.2026“, `Europe/Berlin`. Kern-Tests laufen zusätzlich unter `TZ=UTC`, `America/Los_Angeles` und `Pacific/Kiritimati`.

**Android-Nachweis:** Android-Prüfungen werden als „Emulator“ oder „echtes Gerät“ gekennzeichnet. Eine Prüfung auf einem echten Gerät wird nur behauptet, wenn sie dort stattgefunden hat [F]. Nach F018 gibt es keine Prüflisten am Handy. Alle Android-Kriterien prüfe ich im Emulator mit API 36 (= Android 16) und kennzeichne sie als „Emulator“. Meldest du beim Benutzen ein Problem, behandle ich es als Fehlerbericht.

| ID | Kriterium |
|---|---|
| AK-01 | Erfassung aus „Heute“ erzeugt eine Datei mit `inbox: true` und ohne `due`/`scheduled`. Sie erscheint im Eingang, nicht in Heute. |
| AK-02 | Eine neue Aufgabe mit ausdrücklich gesetztem heutigen `due` hat `inbox: true`, erscheint in Heute/Fällig und Geplant/Heute, aber **nicht** im Eingang (geändert 09.11.2026). Nur `scheduled` wirkt genauso. Ohne Termin steht sie wieder im Eingang. Filter „Eingang: ja/nein“ stimmt mit der Ansicht überein. |
| AK-03 | Eine einsortierte Aufgabe ohne Termin erscheint nur unter „Alle offenen“ (und mit Filter „Eingang: nein“) und wird von der Suche gefunden. Termin setzen oder entfernen ändert `inbox` nicht. |
| AK-04 | Heute-Matrix: `due` ∈ {gestern, heute, morgen, leer} × `scheduled` ∈ {gestern, heute, morgen, leer}. Jede der 16 Kombinationen landet im erwarteten Bereich (Fällig / Geplant-heute / Früher eingeplant / nicht in Heute). |
| AK-05 | Eigenschaftstest: Keine Aufgabe erscheint in Heute doppelt. Bei `due ≤ heute` und `scheduled ≤ heute` steht sie unter Fällig und zeigt das Planungsdatum. |
| AK-06 | `due: 2026-10-12` ist am 12.10. um 23:59 nicht überfällig, am 13.10. schon. `due: 2026-10-12T17:00` ist um 17:01 überfällig und bleibt unter Fällig. Ein `scheduled` von gestern ist nie „überfällig“. |
| AK-07 | Golden-Test mit vorhandenen Kernfeldern, unbekannten Feldern, Kommentaren, CRLF, BOM und Body ohne Abschlusszeilenumbruch: Prioritätsänderung ändert nur priority und dateModified. Neue Format-/Serienfelder werden dabei nicht nebenbei materialisiert. |
| AK-08 | Das Einlesen von 200 Dateien, darunter ungültige, verändert keine Datei: mtimes sind gleich, der Spion-Adapter zählt 0 Schreibvorgänge. |
| AK-09 | Eine ungültige Datei erscheint unter Probleme mit Meldung und bleibt nach allen Aktionen an anderen Dateien unverändert. |
| AK-10 | Extern geänderter Body plus lokale Priorität lässt beide Änderungen bestehen. Extern auf Montag und lokal auf Freitag geänderte gleiche Frist öffnet einen Konflikt. Eine Serienaktion nach geändertem Regel-/Revisionszustand wird nicht blind neu angewandt. Auch der Konfliktdialog prüft vor Übernahme erneut den Hash. |
| AK-11 | Eine Konfliktkopie (gleiche `id`, z. B. eine Syncthing-`sync-conflict`-Datei) erscheint als Variante. Ohne Nutzerentscheidung wird keine Datei gelöscht oder geändert, und keine Variante wird nach Zeitstempel bevorzugt. |
| AK-12 | Eine Serie zehnmal erledigen: Die Anzahl der Dateien im Ordner bleibt gleich, und `inbox: false` bleibt `false`. |
| AK-13 | Wöchentlich ab Mo 05.10., erledigt am Do 08.10.: `calendar` (`BYDAY=MO`) ergibt den 12.10., `completion` (`FREQ=WEEKLY`) den 15.10. Vorzeitige Erledigung des Vorkommens 19.10. am 15.10. ergibt beim Kalenderrhythmus den 26.10. |
| AK-14 | Eigenschaftstest: Beliebige Permutationen und Duplikate von `complete_instances`/`skipped_instances` ergeben dasselbe nächste Vorkommen. |
| AK-15 | Wiederholtes Erledigen desselben K derselben Revision ist byte-identisch und erzeugt genau einen Eintrag, auch beim letzten Vorkommen einer COUNT=1-Serie und bei status=done. Entsprechend für wiederholtes Überspringen. Kein neuer Zeitstempel, kein weiterer Reset, kein zusätzlicher Undo-Eintrag. Veraltete Aktionen (Revision A nach Regelwechsel zu B, Erledigen gegen inzwischen übersprungenes K, alte wartende Aktion nach Undo) schreiben nichts; doppeltes Beenden ist ein No-op. |
| AK-16 | Stabiles Einlesen: Kalender, K=05.10.2026 steht in C, Instanz blieb stehen → angezeigter Vorschlag 12.10. am Lesetag 08.10. ebenso wie am 20.10.; kein Schreiben, kein Sprung auf 26.10., Serienaktionen gesperrt, Eintrag unter Probleme. Completion mit unklarer Basis ebenso. Eine konsistente offene Instanz bleibt bei beliebigem Lesetag unverändert. |
| AK-17 | Monatsenden und Schaltjahre: `BYMONTHDAY=31` lässt November aus; `BYMONTHDAY=-1` ergibt 30.11.2026, 28.02.2027, 29.02.2028; `BYMONTHDAY=28,29,30;BYSETPOS=-1` ergibt den 30. bzw. das Februarende; `BYMONTH=2;BYMONTHDAY=29` trifft nur Schaltjahre; „letzter Freitag“ (`BYDAY=-1FR`) stimmt. Alle Werte werden gegen python-dateutil-Fixtures geprüft. |
| AK-18 | Zeitzonen: Reine Datumswerte bleiben unverändert. In Europe/Berlin gilt 02:30 am 28.03.2027 ab 03:00 als verstrichen; am 31.10. bleibt 02:30 nach erstem Überschreiten auch im zweiten Durchlauf um 02:15 überfällig. 09:00-Serien behalten ihre Wanduhrzeit. Offset-Importe behalten ihren Instant, Completion-Basen ihren gespeicherten Aktionstag. |
| AK-19 | Eine nicht unterstützte Regel (`BYHOUR=8,20`, `FREQ=HOURLY`, `RSCALE`, Tippfehler) wird angezeigt, ihre Aktionen sind gesperrt, und nach Änderungen an anderen Feldern ist die Zeile `recurrence` byte-identisch. |
| AK-20 | entfällt, in AK-19 aufgegangen. |
| AK-21 | Checklisten werden nur beim Wechsel zu einem neuen offenen Vorkommen zurückgesetzt; alle anderen Bytes bleiben identisch. Fenced und eingerückte Code-Blöcke sowie Serienende, No-op und Lesereparaturvorschau verursachen keinen Reset. Sofortiges Undo stellt den alten Zustand exakt wieder her. |
| AK-22 | Bereits in M1: Prozessabbruch an allen Schreibphasen, auch bei Neuanlage, Umbenennen und Papierkorb-Kopie vor/nach Quelllöschung. Desktop behält eine vollständige alte/neue Fassung; Android kann Ausgangs- und Zielfassung aus dem Journal anbieten. Ein dritter externer Inhalt wird nicht überschrieben, keine ungeprüfte Löschung, keine doppelte Neuanlage, gültige neue URI wird übernommen. Ein erkannter Schreibabschluss wird nicht als fachliche Aktion wiederholt. |
| AK-23 | Android: Die Berechtigung überdauert App- und Geräteneustart; die Datei heißt exakt `X.md`; kürzerer Inhalt hinterlässt keine Restbytes; eine externe Änderung wird beim Zurückwechseln erkannt. |
| AK-24 | Löschen und Wiederherstellen stellt die Datei byte-identisch wieder her; bei Namenskollision wird eine Zahl angehängt. |
| AK-25 | Suche findet Begriffe in Titel und Body, unabhängig von Groß-/Kleinschreibung und Umlauten. Kombinierte Filter (z. B. priority=high UND due=überfällig UND Eingang=nein) liefern die erwartete Menge. |
| AK-26 | Die App-Verknüpfung „Neue Aufgabe“ öffnet den Erfassungsdialog. Die erfasste Aufgabe hat `inbox: true` und keinen Termin (wie AK-01). |
| AK-27 | Release-APK: applicationId de.markdoist.aufgaben, konstante Signatur, genau eine APK und ein RPM. versionCode ist je neuem Push-Lauf höher; die angebotene Latest-Version geht nie zurück. Tag, APK und RPM gehören zum gleichen Commit. Drei schnelle main-Pushes ergeben drei Releases; fehlgeschlagene Prüfung veröffentlicht nichts; Rerun eines fertigen Releases ist ein No-op. |
| AK-28 | Unterordner im Aufgabenordner werden nicht eingelesen; eine `.md`-Datei darin erscheint in keiner Ansicht. |
| AK-29 | COUNT-Neustart: Zwei Erledigungen im alten Abschnitt, Änderung am 12.10.2026 auf wöchentlich montags COUNT=5 → neuer Abschnitt mit 12./19./26.10. und 02./09.11.; fünf neue Erledigungen, insgesamt sieben in der Anzeige. Auch zuvor bereits COUNT=5: ausdrückliches „ab jetzt noch fünfmal“ zählt fünf neue. Für Completion zählen fünf neue Erledigungen, Skips nicht. Alte Historie unverändert im Archiv. |
| AK-30 | Completion-Kollision: K=19.10., wöchentlich, erledigt am 12.10. → 19.10. wird nicht erneut geöffnet; Vorschau und Ergebnis 26.10. Bereits erledigte und übersprungene Schlüssel werden ausgeschlossen, Einträge alter Revisionen blockieren den neuen Abschnitt nicht. |
| AK-31 | entfällt, in AK-15 aufgegangen. |
| AK-32 | COUNT=1 bei beiden Arten, Skip bei Completion, inklusive UNTIL-Grenze und ausgeschöpfte Serie wiederöffnen: kein automatischer Neustart. „Mit neuer Regel fortsetzen“ erzeugt eine neue Revision. Ein Berechnungsabbruch beendet die Serie niemals. |
| AK-33 | Konfliktvarianten: Nach „Variante behalten“ ist genau die gewählte Datei byte-identisch erhalten, die andere liegt im Papierkorb. Nach „beide behalten“ haben beide Dateien verschiedene IDs. Varianten bleiben bis zum geprüften Abschluss erhalten. Feldweises Zusammenführen: nach 1.0. |
| AK-34 | Dateiinhalt bei gleicher Größe/mtime ändern: vollständiges Neueinlesen erkennt den neuen Hash. Fehlende Metadaten erzwingen Lesen. Fehlgeschlagene Verzeichnisabfrage entfernt keine Aufgaben aus dem Index. |
| AK-35 | entfällt, in AK-22 aufgegangen. |
| AK-36 | Autosave bei vollem Speicher oder entzogener Freigabe schlägt sichtbar fehl; Entwurf bleibt. Neustart bietet dauerhaft gesicherten Entwurf an. Ordnerwechsel und externe Löschung führen nicht zu Schreiben am falschen Ort oder stiller Neuerstellung. |
| AK-37 | Höhere format_version und unbekannte Serienstruktur sind schreibgeschützt; versionslose Fremddatei wird beim Lesen nicht migriert. Aktives/archiviertes Datum derselben Tageszahl bleibt nach Regelwechsel unterscheidbar; Cache-Neuaufbau verliert keine Historie. |
| AK-38 | Unmögliche, ungültig kombinierte und aufwendige Regeln blockieren keine Oberfläche. Nach begrenzter Berechnung Diagnose statt Serienende; 0 Schreibvorgänge. COUNT zusammen mit UNTIL wird zurückgewiesen. |
| AK-39 | entfällt, in AK-27 aufgegangen. |
| AK-40 | Leistungsziele aus M7 mit 2 000 Dateien: Cache-Anzeige, vollständiger SAF-Scan und Suche getrennt messen; UI bleibt während Scan und Regelberechnung bedienbar. |
| AK-41 | Wiederholung entfernen behält alle Historiendaten im Archiv. Späte Historienkorrektur: nach 1.0. |
| AK-42 | Ungültiges due plus gültiges heutiges scheduled bleibt in Geplant und Probleme sichtbar. Erstes Einzelverschieben ohne expliziten Abstand hält den bisherigen Abstand für spätere Termine fest. |
| AK-43 | Tastaturaktionen lösen beim Schreiben keinen Aufgabenabschluss aus; Text-Undo und Aufgaben-Undo sind getrennt. Unicode-Dateinamen, leer bereinigter Titel und Kollisionssuffix bleiben innerhalb des Byte-Limits. |
| AK-44 | Listen (4.6): Eine neue Liste hat `kind: list`, `inbox: false` und keine Termine. Sie erscheint in keiner Aufgabenansicht, aber in „Listen“ und in der Suche. Anfügen, Abhaken, Text ändern, Entfernen, Verschieben, „Abgehakte entfernen“ und „Alle Haken zurücksetzen“ ändern nur die betroffenen Body-Zeilen und sind rückgängig zu machen; eine extern verschobene Zeile führt zu keinem Schreiben. |
| AK-45 | Feste Terminliste (5.7): Liste 13.11./11.12.2026, Bezugsfeld `due`, Abstand −7. Am 06.11. steht die Aufgabe unter „Heute eingeplant“, am 10.11. unter „Früher eingeplant“, am 13.11. unter Fällig. Erledigen am 15.11. ergibt K = 11.12. und `scheduled` = 04.12.; Erledigen am 20.12. beendet die Serie regulär. Verspätetes Erledigen überspringt einen dazwischen verstrichenen Termin, ohne ihn in C oder S einzutragen. Permutationen und Duplikate in `recurrence_dates` ergeben dasselbe nächste Vorkommen. Eine Datei mit `format_version: 2` ist für einen Leser, der nur Version 1 kennt, schreibgeschützt (wie AK-37). |
| AK-46 | ICS-Import (4.7) mit einer anonymisierten Nachbildung der Vorlage (CRLF, `SUMMARY;LANGUAGE=de`, doppelte Leerzeichen, 10 Termine in 4 Arten): legt 4 Dateien mit zusammen 10 Terminen an, `inbox: false`, Abstand −7, Namen aus der Vorschau. Derselbe Import erneut: 0 Schreibvorgänge. Eine Folgedatei mit neuen UIDs, zusätzlichen Terminen und einem verlegten Termin ergänzt, entfernt nur den verlegten, ungelösten Zukunftstermin und setzt eine ausgeschöpfte wie eine von Hand beendete Serie in derselben Revision fort; vergangene, erledigte und übersprungene Daten bleiben. Die Adresse aus `LOCATION` steht in keiner Datei. Eine seit der Vorschau geänderte Datei wird nicht überschrieben. |
| AK-47 | Android-Leiste (4.5): genau fünf Reiter (Eingang, Heute, Geplant, Alle, ⋯ Mehr; bis 09.11.2026 vier ohne Geplant). Mehr öffnet das Blatt mit Erledigt, Listen und, nur wenn eine Müllabfuhr-Serie existiert, Müllabfuhr; jeder Eintrag öffnet seine Übersicht, die Pille liegt dann auf „Mehr“, Zurück führt zur letzten Hauptansicht. Alle bisherigen Maestro-Flows laufen über den neuen Weg grün. |
| AK-48 | Programmieren (4.8): Eine neue Programmier-Liste hat `kind: dev-list`, `inbox: false` und keine Termine. Ein Eintrag hat `kind: dev-item` und `dev_list` mit der ID der Liste. Beide erscheinen in keiner Aufgaben- oder Listenansicht, aber in der Suche. Notiz, Erledigen und Undo funktionieren wie bei Aufgaben; der Kreis setzt einen offenen Eintrag erst auf `status: in-progress` (halb gefüllt), erst der zweite Klick erledigt ihn. „Erledigte entfernen“ und „Liste löschen“ legen genau die betroffenen Dateien in den Papierkorb. Einträge ohne vorhandene Liste stehen unter „Ohne Liste“. Übersicht und Einträge lassen sich sortieren, die Übersicht wie Listen filtern. Am Desktop legt das Kopier-Symbol im Detail eines Eintrags „Titel, Leerzeile, Notiz“ in die Zwischenablage; normale Aufgaben haben es nicht. |
| AK-49 | Diktieren (4.9): Programmier-Einträge und seit 4.13 normale Aufgaben haben den Diktierknopf, Listen nicht. Ohne Schlüssel erscheint der Hinweis und die Einstellungen öffnen sich. Der Schlüssel ist nach dem Speichern nur maskiert sichtbar und steht weder im Aufgabenordner noch im Klartext in den Desktop-Einstellungen. Aufnahme → „Fertig“ schickt das Audio mit dem eingestellten Erkennungsmodell und Deutsch an `/audio/transcriptions` und den Rohtext an `/responses`; der bereinigte Text wird mit Leerzeile an die Notiz angehängt und gespeichert. Scheitert die Bereinigung, kommt der Rohtext; scheitert die Erkennung, bietet „Erneut versuchen“ dieselbe Aufnahme noch einmal an. |
| AK-50 | Android: Zurück bei offener Tastatur schließt das Eingabeblatt (Erfassung, Listeneintrag, Neue Liste) in einem Schritt, ohne zu erfassen und ohne die Ansicht darunter zu verlassen. Blendet man die Beschreibung wieder aus, bleibt das Blatt offen. |
| AK-51 | Geplant (4.2a): Offene Aufgaben mit Termin stehen gruppiert nach dem früheren Datum, verstrichene unter „Früher“, dann „Heute“, „Morgen“ und je Tag „Do 15.10.“; Aufgaben ohne Termin, Erledigte, Listen und Programmier-Einträge fehlen. Desktop: Seitenleiste und Ctrl+3; Android: Reiter „Geplant“. |
| AK-52 | Heute (4.2), Uhr 12.10.: A `scheduled` 01.10. ohne `due`, B `scheduled` 05.10. mit `due` 20.10., C `scheduled` 08.10. mit `due` 15.10. stehen unter „Früher eingeplant“ in der Reihenfolge C, B, A. D `scheduled` heute ohne `due` und E `scheduled` heute mit `due` 14.10. stehen unter „Heute eingeplant“ als E, D. |
| AK-53 | Board (4.10): Eine Programmier-Liste zeigt am Desktop die Spalten Neu, In Arbeit, Erledigt, am Handy die gleichnamigen Reiter, jeweils mit Anzahl. „Erledigt“ zeigt höchstens 10 Karten, zuletzt erledigte zuerst, und „Alle erledigten (n)“. Die Filter-Chips zeigen nur Einträge mit passendem `dev_type`; Einträge ohne Art nur unter „Alle“. Ziehen einer Karte am Desktop nach „Erledigt“ setzt `status: done` und `completedDate`, zurück nach „Neu“ setzt `status: open` ohne `completedDate`; beides ist rückgängig zu machen. |
| AK-54 | Anlegen (4.10): Ein Text ohne Titel ergibt sofort eine Datei mit `kind: dev-item`, vorläufigem Titel aus den ersten Wörtern und `title_pending: true`. Mit gestellter KI-Antwort ersetzt der Titel den vorläufigen, `dev_type` ist gesetzt und `title_pending` fehlt. Ohne Schlüssel oder Netz bleibt der vorläufige Titel ohne Fehlermeldung und wird beim nächsten Öffnen der Liste mit Schlüssel nachgeholt. Ein von Hand geänderter Titel wird nie von der KI überschrieben. Diktieren im Eingabeblatt legt nach „Fertig“ den Eintrag ohne weiteren Tipp an. |
| AK-55 | Checkliste einfügen (4.11): In einer Liste mit „- [ ] Zahnbürste“ ergibt der Text „Hi, kannst du noch 2 Milch, Brot (Vollkorn) und Eier mitbringen? Ach ja und Spüli“ bei gestellter KI-Antwort genau die Zeilen „- [ ] 2 Milch“, „- [ ] Brot (Vollkorn)“, „- [ ] Eier“, „- [ ] Spüli“ hinter dem letzten Eintrag, in einem Schreibvorgang; ein Rückgängig stellt die Datei byte-genau wieder her. Ohne Schlüssel öffnen sich die Einstellungen, bei 401 erscheint „Checkliste nicht eingefügt: API-Schlüssel ungültig“; in beiden Fällen bleibt der Text im Feld und die Datei unverändert. |
| AK-56 | Anbieter (4.12): Mit Claude als Text-Anbieter geht der Rohtext an `/v1/messages` mit `claude-haiku-5-5`; der bereinigte Text wird angehängt, der Titelvorschlag setzt Titel und Art, „Checkliste einfügen“ fügt die Einträge ein. Eine Ablehnung ergibt den Rohtext. Mit Groq bzw. Gemini geht die Aufnahme an den jeweiligen Endpunkt. Mit „Auf dem Gerät“ und heruntergeladenem Modell erkennt die App einen deutschen Satz ohne Netz; ohne Modell erscheint der Hinweis und die Einstellungen öffnen sich. Alte Einstellungen ergeben OpenAI für beides. Jeder Schlüssel ist nur maskiert sichtbar. |
| AK-57 | Diktieren bei normalen Aufgaben (4.13): Mit gestellter Erkennung „äh also der Knopf soll äh rot sein“ ergibt „Titel diktieren“ in der Erfassung genau diesen Text im Titelfeld, ohne Anfrage an das Textmodell, auch bei eingeschalteter Bereinigung; die Beschreibung wird zu „Der Knopf soll rot sein.“. Angelegt wird erst auf Knopfdruck. Im Detail ersetzt das Titelmikrofon den Titel in der Datei, ein Rückgängig stellt die Datei byte-genau wieder her; das Beschreibungsmikrofon hängt den bereinigten Text mit Leerzeile an. Listen haben kein Mikrofon. |
| AK-58 | Termine im Titel (4.14), Uhr 12.10.2026: „heute Müll rausbringen“ ergibt „Müll rausbringen“ mit `due: 2026-10-12` und steht in Heute. „Tabletten nehmen jeden Tag“ ergibt eine aktive Serie `FREQ=DAILY`, erster Termin heute, in einem Schreibvorgang. Nach dem Abwählen von „Heute“ in „Heute Show sehen“ bleibt der Titel unverändert und die Aufgabe ohne Termin. |
| AK-59 | Geteilte Listen (4.15): Nach dem Einfügen des Links steht die Liste unter „Geteilt“, in keiner Aufgabenansicht und nicht unter „Listen“; die Datei hat `kind: shared-list`, den Link und dieselben Einträge. Abhaken, Eintragen, Ändern und Löschen kommen im Web an, Änderungen im Web ohne Zutun in der App und in der Datei. Ohne Netz abgehakt, App beendet, mit Netz neu gestartet: Der Haken ist im Web. Gleicher Stand auf zwei Geräten ergibt byte-gleiche Dateien. „Entfernen“ lässt die Liste im Web. |

## 10. Build-Plan

### 10.1 Fedora (Electron, RPM und AppImage) [F, F010]

- **Format:** RPM, Installation per `dnf`, dazu AppImage für die lokale Installation. Kein Flatpak; die App nutzt nur eine Person. Die ursprüngliche Antwort zu F010 lautete „nur RPM“; am 21.10.2026 hat der Nutzer das AppImage ausdrücklich bestätigt.
- **AppImage lokal:** `pnpm desktop:install` baut `Markdoist.AppImage`, legt es unter `~/Applications` ab und schreibt Menüeintrag und Icon nach `~/.local/share` (`scripts/install-desktop-local.sh`). Das GitHub-Release baut weiterhin nur das RPM.
- **Lokaler Build:**
  - Voraussetzungen: Node 22 und `rpm-build` sind vorhanden; pnpm kommt über `corepack enable`. Für das fpm-Werkzeug von electron-builder ist eventuell `libxcrypt-compat` nötig, was in M0 geprüft wird. Installationen sind erlaubt (F014).
  - Befehle: `pnpm install` → `pnpm --filter desktop build` → `pnpm --filter desktop dist`
  - Ergebnis: `apps/desktop/release/markdoist-<version>.x86_64.rpm`
- **Installation und Update:** `sudo dnf install ./markdoist-<version>.x86_64.rpm`; eine neuere Version installiert sich mit demselben Befehl darüber. Das RPM ist nicht signiert, es dient der lokalen Nutzung. Es enthält einen Desktop-Eintrag und ein Icon.
- **Über GitHub [F, F017]:** Der Release-Workflow baut das RPM bei jedem Push auf `main` mit und hängt es an dasselbe Release wie die APK (10.2). Du lädst es von der Release-Seite (`gh release download` oder Browser) und installierst es mit `sudo dnf install ./markdoist-<version>.x86_64.rpm`. Der lokale Build bleibt für die Entwicklung möglich.
- **Wayland:** Electron wählt Ozone automatisch.

### 10.2 Android (APK über GitHub und Obtainium) [F, F011/F014]

**Weg zum Handy [F, F016]:** Jeder erfolgreich geprüfte und gebaute Push auf `main` erhält ein GitHub-Release mit genau **einer** APK und dem RPM. Fehlgeschlagene Läufe veröffentlichen nichts. Obtainium bietet die neueste Version als Update an; ein weiterer Push ist kein Grund, einen schon laufenden oder wartenden Release-Build zu verwerfen.

**Release-Workflow `.github/workflows/release.yml` [V]:**
- **Auslöser:** `push` auf `main`. Pushes auf andere Zweige lösen nur `ci.yml` aus, also kein Release.
- **Nebenläufigkeit:** Repositoryweit eindeutige Release-Gruppe mit `cancel-in-progress: false` und `queue: max` auf Workflow-Ebene. Alle Hauptzweig-Releases durchlaufen dieselbe Gruppe, auch nach Umbenennen des Workflows. Einfach nur `false` reicht nicht: Die Standardwarteschlange würde weitere wartende Läufe ersetzen. Bei GitHubs Warteschlangenlimit (derzeit 100 wartende Läufe) wird ein abgewiesener Lauf als Fehler nachgeholt, nicht als erledigt gezählt. Die Reihenfolge des Einreihens ist kein garantierter Versionsvergleich; Latest wird deshalb ausdrücklich gegen die bereits veröffentlichten Versionsnummern geprüft. [GitHub-Dokumentation](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/control-workflow-concurrency)
- **Commit-Bindung:** Alle Jobs checken genau `github.sha` des auslösenden Pushes aus. Gemeinsame Versionsmetadaten werden einmal bestimmt und an beide Build-Jobs übergeben; kein Job baut den inzwischen weitergewanderten Branch-Kopf. Nur der Release-Job erhält die benötigte Schreibberechtigung für Repository-Inhalte; Fork-PRs erhalten keine Signier-Secrets.
- **Job `test`:** Lint, Typprüfung, Vitest mit Zeitzonen-Matrix. Schlägt er fehl, entsteht **kein** Release.
- **Job `android`** (nach `test`):
  1. Runner `ubuntu-latest`, Node 22 (`actions/setup-node`), pnpm, **Temurin JDK 17** (`actions/setup-java`); das Android-SDK ist auf dem Runner vorinstalliert. Der JDK-17-Engpass von Fedora 43 spielt hier keine Rolle.
  2. `pnpm install --frozen-lockfile`
  3. `pnpm --filter mobile exec expo prebuild --platform android --clean`. Der generierte `android/`-Ordner wird nicht eingecheckt; der Kotlin-Code liegt in `apps/mobile/modules/saf-storage`.
  4. `./gradlew assembleRelease`, signiert mit dem Keystore aus dem GitHub-Secret (Base64) plus Passwort-Secrets; ein Gradle-Cache beschleunigt den Build.
  5. Ergebnis: eine **universelle** APK `markdoist-<version>.apk`. So findet Obtainium eindeutig eine Datei, und sie läuft auf jedem Gerät. Sie ist etwas größer als eine reine arm64-APK; das lässt sich später optimieren.
- **Job `rpm`** (nach `test`, parallel zu `android`): `ubuntu-latest` mit dem Paket `rpm` (`apt-get install rpm`), `pnpm --filter desktop dist`, Ergebnis `markdoist-<version>.x86_64.rpm`. Dass sich das Paket unter Fedora 43 installieren lässt, prüfe ich in M0 lokal in einem `podman`-Container `fedora:43`.
- **Job `release`** (nach `android` und `rpm`): signierte APK, RPM und ihre Build-Metadaten auf denselben Commit und dieselbe Version prüfen. Neues Release zunächst als Entwurf über `gh release create v<version> --target <vollständige github.sha> --draft --generate-notes` anlegen, beide Assets hochladen, Namen/Hashes/Signatur prüfen und erst danach veröffentlichen. Ein vorhandener Tag muss exakt auf diesen Commit zeigen; andernfalls Abbruch. Ohne `--target` würde die CLI einen neuen Tag am aktuellen Standardbranch anlegen. [GitHub-CLI-Dokumentation](https://cli.github.com/manual/gh_release_create)
- **Wiederholungsversuche:** Ein Rerun prüft zuerst, ob das Release seines Laufs schon existiert. Existiert es vollständig, ist der Rerun ein No-op; existiert nur ein Entwurf, werden fehlende Assets ergänzt. Es wird nie eine zweite Version für denselben Lauf erzeugt.
- **Latest und Obtainium:** Latest ist ausdrücklich die höchste veröffentlichte reguläre Version; ein verspätetes niedrigeres Release erhält `--latest=false`. Die Obtainium-Einrichtung dokumentiert die Option zur Beachtung von GitHubs Latest-Auswahl (`verifyLatestTag`); diese Auswahl wird in M0 im Emulator geprüft. So sind nachgeholte ältere Releases auf GitHub verfügbar, ohne ein Downgrade als neues Update anzubieten. Die tatsächliche Obtainium-Auswahl hängt von dieser Einstellung ab, nicht allein von GitHubs Markierung. [Obtainium-Implementierung](https://github.com/ImranR98/Obtainium/blob/main/lib/app_sources/github.dart)
- **Aufbewahrung:** Alle Releases bleiben stehen. Automatisches Aufräumen alter Releases ist in v1 nicht vorgesehen.

**Versionen [V]:**
- Die Version setzt sich zusammen als `<Major>.<Minor>.<Laufnummer>`, z. B. `0.1.57`. Major und Minor stehen in `package.json` (Start `0.1`, zu M8 `1.0`); die Laufnummer ist `VERSION_CODE_OFFSET + github.run_number`, anfangs bei Offset 0 also `github.run_number`.
- Der Tag `v0.1.57` wird vom Workflow automatisch gesetzt; Obtainium liest die Version aus dem Tag.
- `versionCode` = `VERSION_CODE_OFFSET + github.run_number`, Startoffset 0. Die Nummer steigt für neue Push-Läufe; ein Rerun behält seine ursprüngliche Nummer. Wird der Workflow jemals neu angelegt, muss der Offset vorher über den bisherigen Höchststand angehoben werden. Die als Update ausgewählte Version steigt immer.
- Versionsmetadaten (Run-ID, Commit, versionCode, versionName und Asset-Hashes) werden in der Release-Beschreibung festgehalten.
- `versionName` = die Version, also auch in der App sichtbar (Einstellungen → Über).

**Signierschlüssel [V]:**
1. Ich erzeuge in M0 einen Release-Keystore lokal (`keytool`) unter `~/.local/share/markdoist/release.jks`.
2. Ich lege ihn mit `gh secret set` als Secrets im Repository `blaxcky/markdoist` ab (Keystore als Base64, Passwörter getrennt). Ins Repository selbst kommt er nie. Bevor ich das Repository anlege, Secrets setze und den ersten Push mache, kündige ich das in M0 kurz an.
3. **Du sicherst den Keystore**, z. B. im Passwortmanager. Ohne passenden Schlüssel ist ein normales Update nicht möglich. Bei Deinstallation bleiben Dateien in Documents zwar erhalten, app-private Entwürfe/Journale und Freigaben können jedoch verloren gehen; deshalb erst benötigte Wiederherstellungsfassungen sichern.

**Ohne EAS; Expo-Konto nur für die Entwicklung:** Expo wird als Framework genutzt (Prebuild, Modules, Config-Plugins). Gebaut wird mit Gradle in GitHub Actions; Build und Release brauchen kein Expo-Konto. Dein Expo-Konto wird nur für den Expo-MCP in der Entwicklung verwendet (2.3).

**Prüf-Workflow `ci.yml` [V]:** Bei Pushes auf andere Zweige und bei Pull Requests laufen Lint, Typprüfung und Vitest mit der Zeitzonen-Matrix; auf `main` übernimmt das der Job `test` im Release-Workflow. Maestro- und Playwright-E2E laufen lokal, weil Android-Emulatoren in CI langsam und wackelig sind. Ich führe sie vor jedem Push auf `main` aus, der Android- oder Desktop-Oberfläche betrifft.

**Lokale Entwicklung:**
- Vorhanden sind `~/Android/Sdk` (Plattformen 35/36, Build-Tools, Emulator-Images 36/37) und JDK 21.
- Ich versuche zuerst JDK 21. Falls Gradle oder React Native damit scheitern, installiere ich Temurin 17 im Benutzerverzeichnis (erlaubt laut F014).
- Für die Entwicklung gibt es einen Development-Build mit `expo-dev-client` im Emulator. Expo Go geht nicht, weil das Kotlin-Modul nativ ist.
- Expo-MCP mit lokalen Werkzeugen (2.3): `pnpm --filter mobile exec expo install expo-mcp --dev` einmalig; zum Entwickeln `EXPO_UNSTABLE_MCP_SERVER=1 pnpm --filter mobile exec expo start` mit laufendem Emulator. Nach jedem Start oder Stopp des Dev-Servers wird die MCP-Verbindung in Claude Code neu verbunden (`/mcp`).
- **Einmalige Anmeldung durch dich:** Die Expo-CLI muss mit demselben Konto angemeldet sein wie der MCP. Du führst dazu einmal `pnpm --filter mobile exec expo login` aus; ich gebe keine Zugangsdaten ein. Prüfen lässt sich die Anmeldung mit `expo whoami`.

**Mindestversion:** die minSdk der gewählten React-Native/Expo-Version (aktuell 24, Android 7). `targetSdk` 36. Getestet wird im Emulator mit API 36, also Android 16 wie auf deinem Handy (F018). Prüfungen auf dem Handy selbst gibt es nicht.

## 11. Risiken und Prüfpunkte

| Risiko | Gegenmaßnahme |
|---|---|
| `temporal-polyfill`/`rrule` unter Hermes | M0 prüft Kalenderberechnung, benötigte Zeitzonenauflösung und abbrechbare Berechnung auf der gewählten Laufzeit. Plattformfreie Funktionen erhalten Uhr/Zone als Eingaben. |
| rrule.js wird kaum noch gepflegt | Kapselung, python-dateutil-Fixtures; `rrule-temporal` als Reserve |
| SAF: `"w"` kürzt nicht, `.md` wird zu `.md.txt`, Berechtigung geht verloren | M1-Probe deckt alle drei ab |
| JDK 17 fehlt auf Fedora 43 | Releases baut GitHub mit Temurin 17; lokal JDK 21, sonst Temurin 17 im Benutzerverzeichnis |
| Signierschlüssel geht verloren | Sicherung nach 10.2; vor einer Neuinstallation auch app-private Entwürfe/Wiederherstellungsfälle beachten. |
| Restrisiko ohne Gerätetest: Hersteller-Eigenheiten beim SAF-Zugriff | Emulator API 36, frühe Abbruch-/Berechtigungstests und getesteter Provider. Journal/Hashes mindern Fehlerfolgen, garantieren aber weder jede Herstellerimplementierung noch den Erhalt unbekannter Fremdänderungen. Keine Handy-Prüfliste; Fehlerberichte aus normaler Nutzung werden bearbeitet. |
| Jeder Push auf `main` wird ein Release: viele Releases, halbfertige Stände landen auf dem Handy | Releases entstehen nur, wenn alle Tests grün sind. Ich pushe nur lauffähige Stände; Zwischenarbeit bleibt lokal oder auf Nebenzweigen, die kein Release erzeugen. |
| Mehrere oder falsch benannte APK-Dateien verwirren Obtainium | genau eine APK pro Release (AK-27) |
| Obsidian bearbeitet dieselben Dateien parallel | Grenzen dokumentiert (7.5). Hash-Prüfung und Konfliktdialog decken die erkennbaren Fälle ab. |
| Neuer Lesetag verändert offene Termine / wiederverwendete Schlüssel | Dateibasierter aktueller Zustand, Sperre statt stiller Reparatur, getrennte Revisionen und Ausschluss bereits aufgelöster Schlüssel; AK-15/16/29/30/32. |
| Abweichende Versionen auf Desktop und Handy | Formatversion prüfen; neuere Semantik schreibgeschützt anzeigen, keine automatische Rückmigration. |
| Cache oder Speicherzugriff täuscht fehlende Aufgaben vor | Vollständiger Rescan, unbekannte Metadaten lesen, Fehler nicht als Löschung behandeln; AK-34/36. |
| Expo-MCP oder seine lokalen Werkzeuge (`EXPO_UNSTABLE_MCP_SERVER`) sind instabil, ändern sich oder sind nicht erreichbar | Nur Entwicklungshilfe, keine Abhängigkeit von CI, Release oder APK (2.3). Abnahme über Maestro; Doku notfalls direkt auf docs.expo.dev. |
| Release-Rerun oder geänderte Workflowzählung bietet alte APK als Update an | Stabile Commit-/Versionszuordnung, fortgesetzter versionCode, Latest-Prüfung und Obtainium-Nachweis; AK-27. |

## 12. Nach 1.0 zurückgestellt

Diese Punkte sind bewusst nicht Teil von v1. Es werden dafür keine Gerüste, Felder oder Dialoge vorab angelegt.

- Reparaturdialog „Fortschreibung übernehmen/klären“ für inkonsistent fremdbearbeitete Serien (5.2, 5.4). In v1: Sperre, Eintrag unter Probleme, „Regel bearbeiten“ oder „Wiederholung entfernen“.
- Späte Historienkorrektur über die Oberfläche (5.4, AK-41).
- Feldweises und manuelles Zusammenführen von Konfliktvarianten sowie Vereinigung von Historieneinträgen (7.4, AK-33). In v1: ganze Variante wählen oder beide behalten.
- Automatisches Leeren des Papierkorbs nach Frist (F004).
- „Teilen an Markdoist“ auf Android (F009).
- Gespeicherte eigene Listen (4.3).
- Mehrere Vorkommen pro Tag, stündliche Regeln, Erledigungszeit je Vorkommen (F005, F006).
- Optimierte arm64-APK statt universeller APK (10.2).
- Automatisches Aufräumen alter Releases (10.2).
- Müllabfuhr-Import am Handy, Kalender-Abo per URL, Termine von Hand zu einer festen Terminliste hinzufügen (4.7, 5.7).

---

# TEIL B – Rückfragen

Die bisherigen Rückfragen stehen in `FRAGEN.md` (F001–F018, alle beantwortet und oben eingearbeitet). Neue Rückfragen werden über das Fragen-Tool gestellt: gesammelt in einer Datei unter `.fragen/`, geöffnet mit `fragen-tool`, Ablauf siehe `CLAUDE.md` und Skill `fragen`.
