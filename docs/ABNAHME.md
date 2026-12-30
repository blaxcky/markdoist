# Abnahmenotizen

Je Meilenstein: was geprüft wurde, wie, und Abweichungen von [V]-Vorschlägen aus `PLAN1.md`. Android-Prüfungen sind als **Emulator** gekennzeichnet (API 36, AVD `Markdoist_API_36`, x86_64, 4 vCPU/4 GiB). Auf einem echten Gerät wurde nichts geprüft.

## M0 – Werkzeugkette und Auslieferung

**Umgebung (17.10.2026):** Fedora 43, Node 22.22.2, pnpm 10.34.7 (per `npm i -g` nach `~/.local`, corepack fehlt), JDK 21 (lokal; Gradle läuft damit, kein JDK 17 nötig), Android SDK mit Build-Tools 37, `rpmbuild`, `podman`. Seit 27.10.2026 Fedora 44: JDK 21 ist dort nicht mehr enthalten; lokal bauen und testen Gradle und Maestro mit JDK 25 aus Fedora (`java-25-openjdk`). Releases baut CI weiter mit Temurin 17.

**Gepinnte Versionen:** TypeScript 6.0.3 (7.x wird von typescript-eslint noch nicht unterstützt), Vitest 5.0.5, fast-check 4.10.2, `yaml` 2.9.1, `rrule` 2.8.1 (gepatcht, s. u.), `temporal-polyfill` 1.0.6, `markdown-it` 15.0.3, Electron 44.9.0, electron-vite 6.0.0, Vite 8.3.4, electron-builder 26.15.3, React 19.3.0 (gleich in Desktop und Expo), Expo SDK 58 (`expo` ~58.0.14, React Native 0.88.0), CodeMirror 6, chokidar 5, Playwright 1.64.1.

**Geprüft:**
- Monorepo mit pnpm-Workspaces (`node-linker=hoisted`), TS strict, ESLint, Prettier, Vitest mit Zeitzonen-Matrix (`Europe/Berlin`, `UTC`, `America/Los_Angeles`, `Pacific/Kiritimati`).
- Electron-App startet; RPM gebaut und im Container `fedora:43` per `dnf install` installiert (Desktop-Eintrag, Icon, `/usr/bin/markdoist`).
- Expo-Development-Build (`expo-dev-client`) im Emulator gestartet. **Hermes-Spike (Emulator):** YAML 1.2 (Datum bleibt String), rrule (`BYMONTHDAY=-1`), Zeitzonenauflösung (Lücke 02:30 → 03:00, doppelte Stunde → früherer Instant), Gerätezone, begrenzte Berechnung einer unmöglichen Regel (192 ms im Debug-Build, Abbruch statt Serienende), SHA-256, markdown-it-Checklisten – alle grün.
- Signierte Release-APK lokal gebaut: applicationId `de.markdoist.aufgaben`, versionCode/versionName aus der Umgebung, targetSdk 36, universelle APK (4 ABIs), Zertifikat = Release-Keystore.
- `concurrency` mit `queue: max` laut GitHub-Doku vorhanden (FIFO, max. 100 wartende Läufe, nicht mit `cancel-in-progress: true` kombinierbar).

**Abweichungen [V]:**
- `rrule` 2.8.1 wird per `pnpm patch` ergänzt (`patches/rrule@2.8.1.patch`): rrule.js prüft `UNTIL` nur bei erzeugten Terminen; Regeln ohne Treffer liefen bis zum Jahr 9999 (6,5 s). Der Patch bricht ab, sobald der Zählzeitraum sicher hinter `UNTIL` liegt. Zusätzlich begrenzt die `RecurrenceEngine` den Suchhorizont je Frequenz (täglich 12, wöchentlich 30, monatlich 100, jährlich 400 Jahre) und meldet „abgebrochen“, nie „erschöpft“.
- Lokaler RPM-Build braucht `libcrypt.so.1`. Ohne Root-Rechte ist das Paket aus `libxcrypt-compat` nach `~/.local/lib/markdoist-build/` entpackt; lokal: `LD_LIBRARY_PATH=~/.local/lib/markdoist-build pnpm --filter desktop dist`. In GitHub Actions (Ubuntu) nicht nötig.
- Release-Signatur über ein eigenes Config-Plugin (`apps/mobile/plugins/withReleaseSigning.js`); ohne Keystore wird ein Release-Build nie mit dem Debug-Schlüssel signiert.
- Eigene AVD `Markdoist_API_36` statt der vorhandenen AVD eines anderen Projekts.

**Auslieferung (GitHub):**
- Repository `blaxcky/markdoist` (öffentlich, keine Lizenz), Secrets für den Keystore, Variable `MARKDOIST_CERT_SHA256`. Der lokale Remote heißt `markdoist`; der ältere private Remote `origin` (`blaxcky/local-first-todo`) bleibt unverändert.
- Erstes Release **v0.1.1** (Commit `ea44b3f`): genau eine APK und ein RPM, Tag auf dem auslösenden Commit, Latest. **Rerun** des fertigen Laufs: Release-Job meldet „bereits veröffentlicht – nichts zu tun“, kein zweites Release.
- **Expo-MCP (Emulator):** Screenshot und Tap (`choose-folder`, `tab-inbox`, Zeile, `priority-high`) gegen den Development-Build funktionieren, nachdem Metro mit `platform-tools` im `PATH` gestartet wurde.

- **Drei schnelle Pushes** (3635449, 324cbb0, 119483a, je einzeln innerhalb weniger Sekunden): alle drei Läufe wurden in die Warteschlange aufgenommen, keiner ersetzt (`queue: max`); Lauf 2 → **v0.1.2** veröffentlicht.
- **APK-Update (Emulator):** v0.1.1 aus GitHub installiert, dann v0.1.2 aus GitHub mit `adb install -r` darüber: Erfolg, versionCode 1 → 2, gleiche Signatur.
- **Obtainium 1.7.0 (Emulator, offizielles x86_64-Release, SHA-256 geprüft):** Markdoist per Deep-Link `obtainium://app/<config>` mit `verifyLatestTag: true` eingetragen; zeigt v0.1.2 als installiert und aktuell.
- **Laufzeit:** Der Android-Release-Build dauert mit Reanimated/Worklets, Screens und WebView für vier ABIs rund 25–30 Minuten.

- **Verspätetes niedrigeres Release:** Lauf 4 (v0.1.4) wurde bewusst abgebrochen und nach v0.1.5 und v0.1.7 nachgeholt (Rerun, gleiche Laufnummer). Er veröffentlichte v0.1.4 um 17:22 mit `--latest=false` („Höhere Version 0.1.7 bereits veröffentlicht – v0.1.4 wird nicht Latest“); GitHub-Latest blieb v0.1.7, Obtainium zeigt v0.1.7 und bietet v0.1.4 nicht an. Damit ist „drei schnelle Pushes → drei Releases“ so belegt: alle drei Läufe wurden angenommen und keiner ersetzt; v0.1.2 und v0.1.3 direkt, v0.1.4 als nachgeholtes Release. Lauf 6 wurde abgebrochen, weil Lauf 7 denselben Stand plus Kennzahlen enthielt; Versionsnummern bleiben dadurch lückenhaft, aber steigend.
- **CI-RPM** v0.1.3 im Container `fedora:43`: `dnf install` und `dnf remove` erfolgreich, Version 0.1.3, Lizenzfeld `UNLICENSED`.

M0 ist damit vollständig abgenommen.

## M1 – Dateizugriff und frühe Abbruchtests

- **Desktop** (`apps/desktop/src/main/fsAdapter.ts`): Temp-Datei + `fsync` + `rename` + Ordner-`fsync`; exklusive Neuanlage per `link()`; Verschieben per `link()` + Quellprüfung + `unlink`; Journal unter `~/.config/markdoist/journal/<ordner-hash>/`. 20 Vitest-Tests, darunter Abbruch an jeder Phase für Schreiben, Neuanlage, Papierkorb und Umbenennen (AK-22), dritter Inhalt wird nicht überschrieben, Unterordner/Symlinks/versteckte Dateien werden nicht gelesen (AK-28).
- **Android** (`apps/mobile/modules/saf-storage`, Kotlin; `apps/mobile/src/storage/safAdapter.ts`): Ordnerwahl mit dauerhafter Freigabe nur für `com.android.externalstorage.documents`, Schreiben mit `"wt"` + `flush` + `sync` + Zurücklesen, Neuanlage mit `application/octet-stream` und Namensprüfung (`.md.txt` wird zurückbenannt), Journal und Schlüssel-Wert-Speicher im app-privaten Speicher. 21 Vitest-Tests mit simulierter SAF-Schicht (Abbruch an jeder Phase, voller Speicher, Journal nicht schreibbar, fehlende Freigabe).
- **Emulator:** Ordnerwahl über den SAF-Dialog, Lesen, chirurgisches Schreiben (nur `priority` und `dateModified` geändert), keine Temp-Reste.
- **[V]-Abweichungen:** Android verschiebt in den Papierkorb ausschließlich über den geprüften Weg Kopieren → Zurücklesen → Quelle erneut prüfen → Löschen; providerseitiges `moveDocument` wird nicht genutzt (einfacher, gleiche Garantien). Umbenennen nutzt `renameDocument` mit Namensprüfung.
- **Noch nicht im Emulator geprüft:** Berechtigung nach Geräteneustart (AK-23), entzogene Freigabe während der Nutzung, gleichzeitige externe Änderung per adb während des Schreibens.

## M2 – Dateiformat und Wiederherstellung

- Chirurgisches Schreiben mit Selbstprüfung (Golden-Test AK-07), Lese-Standards und Diagnosen nach 3.2, Formatversion (höher = schreibgeschützt, AK-37), Dateinamen (AK-43), Papierkorb (AK-24), Undo-Journal (50 Einträge, überdauert Neustart), lokale Entwürfe (AK-36), vollständiger Abgleich (AK-34), Einlesen schreibt nie (AK-08/09), Konfliktvarianten (AK-11, AK-33). `packages/core` und `packages/app`: zusammen über 140 Vitest-Tests.

## M3 – Datums- und Wiederholungskern

- `RecurrenceEngine` über rrule.js, eigener Tokenizer mit Positivliste (AK-19), Serienzustand und alle Aktionen aus 5.4, Abschnittsarchiv (AK-29, AK-41), Completion-Kollision (AK-30), COUNT/UNTIL (AK-32), stabiles Einlesen (AK-16), Idempotenz (AK-15), Eigenschaftstest Historienreihenfolge (AK-14), Monatsenden gegen python-dateutil-Fixtures (23 Regeln, AK-17), Sommerzeit (AK-18), Heute-Matrix (AK-04/05), Suche/Filter (AK-25). Alle Kern-Tests laufen in vier Zeitzonen.
- **[V]-Abweichung:** Die Regelvorschau läuft synchron statt in einem abbrechbaren Worker. Sie ist durch den rrule-Patch und den Suchhorizont begrenzt; gemessen: unmögliche Tagesregel ≤ 200 ms unter Hermes (Debug-Build), auf dem Desktop deutlich darunter. Ein Abbruch meldet „Berechnung zu aufwendig“, beendet nie eine Serie und schreibt nichts (AK-38).
- **Noch offen:** Offset-Importe (`due` mit `Z`) im Zusammenspiel mit Serien (AK-18, Teil „Completion-Basen behalten ihren Aktionstag“ ist im Kern getestet).

## M4 – Desktop-Oberfläche v1

- Seitenleiste mit Zählern, Listen, Detail mit Feldern, CodeMirror-Editor und Vorschau (Checkboxen zeilengenau), Filter, Suche, Tastaturbedienung nach 4.5, hell/dunkel, Snackbar mit Undo, Probleme-Ansicht mit Übernahme und Konfliktdialog (Feldvergleich und Body-Diff), Papierkorb. **13 Playwright-E2E-Tests grün** (`pnpm e2e:desktop`, Testuhr 12.10.2026).

## M5 – Android-Oberfläche v1 (Emulator)

- Untere Navigation, Suche, Plus-Button, Ziehen zum Neueinlesen, Wischgesten (rechts erledigt, links Aktionen), native Datums-/Zeitwahl mit „Uhrzeit hinzufügen“, WebView-Vorschau mit Checkboxen, App-Verknüpfung „Neue Aufgabe“ (`shortcuts.xml`, registriert laut `dumpsys shortcut`; Deep-Link `markdoist://capture`).
- **7 Maestro-Flows grün (Emulator, Development-Build)**: Ordnerwahl über den SAF-Dialog, Erfassung (AK-01), Verknüpfung/Deep-Link (AK-26), Wischen + Undo, Serie fortschreiben, Detail mit Autosave und Vorschau, Probleme (AK-09). Anschließende Dateiprüfung per adb (`apps/mobile/e2e/run.sh`). Testdaten werden relativ zum heutigen Datum erzeugt.
- **Gefundene und behobene Fehler:** Wischrichtung (Gesture Handler 3 meldet die Bewegungsrichtung), Notiz unter der Tastatur.
- **[V]-Abweichungen:** Farben als eigene Material-3-Palette statt `Color` aus `expo-router` (Expo Router ist laut Plan ausgeschlossen). Text innerhalb der WebView ist für Maestro nicht sichtbar; das Umschalten einer Checkbox in der Vorschau wurde per adb-Tap geprüft.
- **Release-APK v0.1.2 (Emulator):** alle 8 Maestro-Flows (inkl. Wiederholungseditor) und alle anschließenden Dateiprüfungen grün.
- **Tastatur (Release-APK, Emulator):** Beim Tippen in die Notiz rückt der Inhalt über die Tastatur, kein doppelter Versatz durch `KeyboardAvoidingView`.
- **AK-23 (Emulator):** nach `adb reboot` startet die App direkt mit der Aufgabenliste; die SAF-Freigabe blieb erhalten. Dateiname exakt `X.md`, keine Restbytes (Fake-Tests), externe Änderung beim Zurückwechseln: über den vollständigen Abgleich bei `AppState=active`.

## M6 – Wiederholungs-UI

- Gemeinsames Formularmodell (`packages/app/src/ruleForm.ts`, Tests): einfache Optionen, Monatsende-Abfrage (29./30./31., 29.02.), Ende nie/Datum/Anzahl, Art Kalender/ab Erledigung, Bezugsfeld, Abstand, erweiterte RRULE-Eingabe mit Validierung, Vorschau der nächsten 10 Termine, deutsche Beschreibung, „ab jetzt neu zählen“. Editor auf Desktop (E2E: wöchentlich 5-mal) und Android. Historienansicht mit Archivabschnitten auf beiden Plattformen; „Serie beenden“, „wiederöffnen“, „Wiederholung entfernen“.

## M7 – Gesamtrobustheit und Leistung

**Robustheit (Desktop, echte Oberfläche, Playwright):** harter Prozessabbruch (`SIGKILL`) mitten im Schreiben → Datei unverändert, beim Neustart Wiederherstellungsfall unter Probleme, keine Temp-Reste; externe Änderung bei laufender App per Watcher erkannt; externer Body + lokale Priorität bleiben beide erhalten; gleiche Frist extern und lokal → Konflikt ohne Überschreiben; Textkonflikt während der Eingabe mit „Meine Version / Datei-Version / Beide behalten“; Konfliktkopie mit Feldvergleich und Body-Diff. Insgesamt **19 Playwright-Tests grün**.

**Konfliktansicht:** beide Plattformen zeigen Feldvergleich und Body-Diff; Entscheidungen „Variante behalten“ (die andere wandert in den Papierkorb) und „Beide behalten“ (Kopie erhält neue ID).

**Abgleich:** Fortschritt („Prüfe Dateien n/N“) und Abbrechen sichtbar, sobald ein Abgleich länger als 1 s läuft (Entscheidung 24.10.2026); Zurückwechseln nach höchstens 30 Minuten gleicht schnell ab, danach vollständig; ein abgebrochener Abgleich entfernt nichts und markiert die Anzeige als nicht vollständig geprüft. Fortschrittsmeldungen bauen den Index nicht neu auf.

**Leistung Desktop** (2 000 Aufgaben à ~3,3 KiB, echter `FsAdapter`, Messung `apps/desktop/bench/perf.test.ts`; Host: AMD Ryzen 7 8845HS, 16 Threads, 30 GiB, Fedora 43, Node 22):

| Messgröße | Ergebnis | Ziel |
|---|---|---|
| Cache-Anzeige beim zweiten Start | 0,31 s | < 2 s |
| Vollständiger Abgleich (Lesen + Hashen + Parsen) | 0,82 s | – |
| Suche „bettwasche schritt“ (1 400 Treffer) | 75 ms | < 100 ms |
| Heute-Ansicht berechnen | 8 ms | – |

**Leistung Android (Emulator)** – AVD `Markdoist_API_36` (API 36, x86_64, 4 vCPU, 4 GiB) auf dem obigen Host; Release-Build (Hermes), 2 000 Aufgaben à ~3,3 KiB im Ordner `Documents/MarkdoistPerf`; Messung `apps/mobile/e2e/perf.sh`, Werte aus der App selbst (Einstellungen → Kennzahlen, Suche → Dauer):

| Messgröße | Erste Messung (v0.1.7) | Nach Optimierung | Ziel |
|---|---|---|---|
| Anzeige aus Cache beim Kaltstart | 1,34 s | 1,70 s | < 3 s |
| Vollständiger SAF-Abgleich (Erststart, ohne Cache) | 38,4 s | 5,6 s | < 15 s |
| Vollständiger SAF-Abgleich (Kaltstart mit Cache) | – | 6,7 s | < 15 s |
| Suche „bettwasche schritt“ (1 400 Treffer) | 18 ms | 18 ms | < 100 ms |

**Nachmessung 24.10.2026** (gleicher Emulator und Aufbau): Kaltstart mit Cache: vollständiger SAF-Abgleich 2,8 s statt 6,7 s (Auswerten 5 ms statt ~160 ms, weil unveränderte Dateien ihr Objekt behalten und der Index nicht neu entsteht); Anzeige aus Cache 1,55 s; Erststart-Abgleich 4,5 s. Der Lade-Kreisel erscheint nur noch beim Ziehen, nicht bei Abgleichen nach Start oder Zurückwechseln; bis der Cache gelesen ist, zeigt die Liste weder „leer“ noch das Ungeprüft-Banner.

Optimierungen: schneller Lesepfad für einfache Frontmatter (Auswerten 2 000 Dateien: 0,19 s), Stapel-Lesen mit sechs parallelen Zugriffen im SAF-Modul ohne zusätzliche Metadaten-Abfrage je Datei, Cache mit vorgeparsten Daten, Fortschrittsmeldungen höchstens alle 300 ms, Zähler nur bei geändertem Index. Die Werte gelten für den Emulator, nicht als Zusage für ein echtes Gerät. Die Oberfläche blieb während des Abgleichs bedienbar (Maestro-Flows liefen parallel zum Abgleich).

**Anlegen und Löschen im Hintergrund (28.10.2026):** Neue Aufgaben und Listen stehen sofort in der Ansicht, gelöschte verschwinden sofort; Datei, Journal und Undo-Eintrag folgen im Hintergrund, bei Fehlschlag springt der Stand zurück (PLAN1 4.4). Die wahrgenommene Wartezeit hängt damit nicht mehr an der SAF-Operation (zuvor rechnerisch ~0,8 s Anlegen und ~0,5–0,9 s Löschen bei 2 000 Dateien, Messung aus Commit 5991ec0 abzüglich Maestro-Aufwand). Nachweis: `packages/app/test/optimistic.test.ts` (Zustand vor Abschluss des Schreibens, Rücksprung, Abgleich währenddessen), Maestro-Flow `12-delete` (Löschen aus Detail und Aktionsblatt, Papierkorb geprüft in `run.sh`). Keine neue Zeitmessung im Emulator.

**[V]-Abweichungen M7:**
- Schneller Frontmatter-Lesepfad (`packages/core/src/fastyaml.ts`) neben der `yaml`-Bibliothek: nur zum Lesen einfacher Frontmatter, alles Ungewöhnliche fällt auf die Bibliothek zurück; ein Eigenschaftstest (4 000 Zufallsfälle) vergleicht beide. Geschrieben wird weiterhin nur über die Bibliothek.
- Die Testabbrüche auf dem Desktop nutzen einen nur per Umgebungsvariable aktivierbaren Haken (`MARKDOIST_TEST_CRASH=<art>:<phase>`), der den Prozess mit `SIGKILL` beendet; `process.exit` liefe in Electron noch weiter und wäre kein echter Absturz.

## M8 – Version 1.0

- Version 1.0 über den Release-Workflow: **v1.0.8** und **v1.0.9** (Commit `24a25fa`) mit genau einer APK und einem RPM, v1.0.9 ist Latest.
- **v1.0.10** (Commit `2aa6cc1`, 18.10.2026) mit den Nachträgen unten: genau eine APK und ein RPM, Latest. **Release-APK im Emulator:** v1.0.9 aus GitHub installiert, v1.0.10 per `adb install -r` als Update (versionCode 9 → 10), beide mit dem Zertifikat aus `MARKDOIST_CERT_SHA256`; danach **alle 11 Maestro-Flows und 13 Dateiprüfungen grün** gegen die Release-APK (`MAESTRO_DEV=false`). RPM v1.0.10 im Container `fedora:43`: `dnf install`/`dnf remove` erfolgreich, `UNLICENSED`, Desktop-Eintrag vorhanden.
- **RPM v1.0.9 im Container `fedora:43` (18.10.2026, zweiter Rechner):** `dnf install` aus der Release-Datei erfolgreich, Version 1.0.9, Lizenz `UNLICENSED`, Desktop-Eintrag `markdoist.desktop`, `/usr/bin/markdoist`; `dnf remove` erfolgreich.

## Nachträge nach Abgleich mit der Spezifikation (18.10.2026)

Ein vollständiger Abgleich von PLAN1.md (Abschnitte 1, 3–7, 9) mit dem Code hat Lücken gezeigt, die jetzt geschlossen sind:

- **Wiederholungen:** Vorschau vor dem Erledigen bzw. Wiederöffnen (Folgetermin, übergangene erledigte oder übersprungene Termine nach 5.2) und im Regeleditor (neuer Abschnitt oder nicht, neue Frist/Planung, abgelöster überfälliger Termin, aufgelöste Einzelverschiebung, „keine Änderung“). „Serie mit neuer Regel fortsetzen“ für erschöpfte Serien, künftige Ausnahmen bei Regeländerung nur nach ausdrücklicher Auswahl, weitere Ausnahmen per Datum. Android hat jetzt beide Varianten von „Serie beenden“ und beschriftet die Historie mit Regel und Abschlussgrund.
- **Kern:** geleerter Abstand entfernt `recurrence_offset_days`; Einzelverschieben einer Fremddatei ohne `recurrence_instance` hält K fest; Hinweis auf einen nicht zur Regel passenden Start; Offset-Werte im anderen Datumsfeld behalten beim Fortschreiben ihre lokale Uhrzeit und ihren Kalendertag (AK-18); deutsche Beschreibung für „am 29. oder letzten Tag“; Erledigt → In Arbeit bleibt „In Arbeit“; C1-Steuerzeichen in Dateinamen.
- **Bedienung:** „Rückgängig“ erscheint nur nach rücknehmbaren Aktionen (nicht nach „Papierkorb leeren“, „Variante behalten“, Wiederherstellung). Fristen mit Offset werden im Detail in Ortszeit angezeigt; die Termin-Aktionen im Android-Wischmenü behalten eine gesetzte Uhrzeit. Mehrfachauswahl für Status und Priorität (ODER), Eingangssortierung auf Android umschaltbar, Filter gelten auch in der Android-Suche. Hinweise (z. B. fehlender Titel) erscheinen im Detail.
- **Entscheidung 18.10.2026:** Das Statusfeld einer Serie bietet kein „Erledigt“ an; Erledigen und Beenden nur über die Serienknöpfe.
- **Robustheit (7.1, 7.3, 7.6):** Schlägt die Verzeichnisabfrage fehl, bleibt der letzte Stand sichtbar und schreibgeschützt. Ein angeforderter Vollabgleich folgt einem laufenden Teilabgleich. Entwürfe, Undo-Einträge und die geöffnete Aufgabe folgen einer externen Umbenennung über die ID. Offene Journalfälle sperren Schreiben auf dieselbe Datei und erscheinen sofort unter Probleme (nicht erst beim Neustart). Wiederherstellungsfälle zeigen aktuellen Stand, Ausgangs- und gewünschte Fassung; beide Fassungen lassen sich unter Hash-Vorbedingung übernehmen (AK-22). „Meine Version“ im Textkonflikt prüft erneut den Hash der verglichenen Fassung (AK-10). Nach einem Speicherfehler: „Erneut speichern“ und „Als neue Datei speichern“; ungespeicherte Entwürfe stehen nach dem Neustart unter Probleme. Neuanlage und Übernahme prüfen den erzeugten Text vor dem Schreiben. Der Aktionszeitpunkt wird beim Einreihen festgehalten. Die Konfliktansicht vergleicht beliebig viele Varianten.
- **Tests:** 284 Vitest-Tests in vier Zeitzonen (neu u. a. `packages/core/test/acceptance.test.ts`, `packages/app/test/acceptance.test.ts`, `robustness.test.ts`, `selfcheck.test.ts`; AK-37 ist jetzt vollständig belegt), **26 Playwright-Tests** (neu: Vorschau vor dem Erledigen, Ausnahmen übernehmen, Serie fortsetzen, Mehrfachfilter und Offset-Frist, Papierkorb leeren ohne Rückgängig).

**Android (Emulator, 18.10.2026, zweiter Rechner):** neue AVD `Markdoist_API_36` (API 36, x86_64, 4 vCPU, 4 GiB), Development-Build (x86_64) mit Metro, Expo-MCP für Screenshots und Taps.
- **11 Maestro-Flows grün, zweimal hintereinander**, mit allen 12 Dateiprüfungen per adb. Neu: `43-series-preview` (Vorschau vor dem Erledigen, übergangene Ausnahme, beide Varianten von „Serie beenden“), Mehrfachauswahl im Filter-Flow.
- Per MCP-Screenshot geprüft: Serien-Detail (Statusfeld ohne „Erledigt“, Frist mit Wochentag, „Beim Erledigen:“-Vorschau, Ausnahme-Chips mit „Weiteren Termin …“, Historie mit Regel), Filterblatt mit fester Fußzeile.
- **Ordner verschwindet während der Nutzung** (per adb umbenannt): letzter Stand bleibt sichtbar mit „Ordner konnte nicht gelesen werden: Ordner nicht lesbar – letzter bekannter Stand, schreibgeschützt“; Erledigen wird mit „Ordner nicht erreichbar – … schreibgeschützt“ abgewiesen; nach dem Zurücklegen und Neueinlesen arbeitet die App normal. Damit ist auch der Fall „fehlende Freigabe“ aus M1 im Emulator abgedeckt (gleicher Fehlerpfad).
- **Externe Änderung während der Bearbeitung** (Body per adb ergänzt, danach in der App getippt): kein Überschreiben; nach Neustart steht der Entwurf unter Probleme mit „Meine Version / Datei-Version behalten / Als neue Datei speichern / Verwerfen“; „Datei-Version behalten“ entfernt den Entwurf, die Datei bleibt unverändert.
- Gefunden und behoben: Filterblatt-Knöpfe rutschten aus dem Bild (jetzt feste Fußzeile); Filtersymbol `⏷` fehlte in der Android-Schrift (jetzt `▾`); technische Expo-Fehlerkette in Meldungen (jetzt nur die Ursache); Entwurf mit Konflikt bot nach Neustart keine Entscheidung an. Maestro: `hideKeyboard` drückt unter Android 16 „Zurück“ und verließ das Detail; die Snackbar verdeckte den Editor – Flows entsprechend angepasst.
- Lokaler Build auf diesem Rechner: bis Oktober 2026 Temurin JDK 21 in `~/.local/opt/jdk-21`, seit Fedora 44 JDK 25 aus Fedora (die E2E-Skripte nehmen das erste JDK mit `bin/java`), Maestro 2.11.0 in `~/.maestro`; der erste Gradle-Build dauert rund 20 Minuten. Mit 15 GB RAM laufen Emulator, Metro und ein Gradle-Daemon nicht zuverlässig gleichzeitig – den Gradle-Daemon nach dem Build beenden.

**Android (Emulator, 21.10.2026, Stand `df583f4`):** Development-Build mit Metro, AVD `Markdoist_API_36`, nach den Korrekturen R1–R9 aus `docs/REVIEW-2026-10-19.md`.
- **11 Maestro-Flows und 13 Dateiprüfungen grün** (`MAESTRO_DEV=true apps/mobile/e2e/run.sh`). Betroffen von den Korrekturen: Listen und Suche senden `completeOccurrence` mit angezeigtem Vorkommen (R6), SAF-Recovery behält dritte Fassungen (R7), Regelformular (R8), Entwurfsrevision beim Autosave (R1).
- Erster Durchlauf scheiterte in Flow 00 am kalten Metro-Bundle (27 s); der Wiederholungslauf mit warmem Bundle war vollständig grün. Für einen frischen Metro-Start die App einmal vorab laden.
- Nicht im Emulator geprüft: die neuen Recovery-Fälle aus R7 (nur über die simulierte SAF-Schicht) und R2/R4/R5 (nur Unit-Tests).

**Abhak-Animation und Snackbar-Lage (23.10.2026):** gemeinsamer Ablauf `completionFlow` (PLAN1 4.4), Vorlage war eine Bildschirmaufnahme einer anderen App.
- Desktop: 28 Playwright-Tests grün, neu „Abhaken per Klick“. Bildfolge per Playwright-Screenshots geprüft: Haken sofort, etwa 250 ms halten, Ausblenden, Lücke klappt ein.
- Android: Release-Build x86_64 (mit dem Debug-Keystore signiert, AVD `Markdoist_API_36`), alle Maestro-Flows und 13 Dateiprüfungen grün; 30 und 31 prüfen jetzt, dass die Zeile vor „Rückgängig“ verschwunden ist. Per `screenrecord` Bild für Bild geprüft: Haken springt auf, Zeile blendet aus, die Zeilen darunter gleiten nach oben; die Snackbar steht über dem Plus-Button.
- Gefunden und behoben: RN-`LayoutAnimation` greift unter Fabric mit Reanimated 4 nicht (Lücke sprang) – jetzt Reanimated-Layout-Übergang am FlashList-Zellbehälter, nur während des Einklappens. Beim Ausblenden schienen die Wischaktionen durch die Zeile – während des Ablaufs ohne Wischaktionen. Die Snackbar-Lage ging beim Tabwechsel verloren (Abmeldung des alten Tabs nach Anmeldung des neuen) – jetzt Anmeldeliste, die zuletzt angemeldete Lage gilt.
- Nicht geprüft: reduzierte Bewegung (System-Einstellung) auf beiden Plattformen und ein echtes Gerät.
- Die App auf dem AVD ist jetzt mit dem Debug-Keystore signiert: vor dem nächsten Release-Install dort deinstallieren (sonst `INSTALL_FAILED_UPDATE_INCOMPATIBLE`).
- Aufgefallen, nicht behoben (älter als diese Änderung): Beim Wischen nach rechts erscheint das graue Feld „Aktionen“ statt des roten „Erledigen“; die Aktion selbst erledigt korrekt.

**Testrunde Wiederholungen (23.10.2026):** systematische Prüfung aller Wiederholungsvarianten, Bericht in `docs/TEST-WIEDERHOLUNGEN.md`.
- Neu: Invarianten-Orakel (`packages/core/test/seriesOracle.ts`), Variantenmatrix mit 1159 Fällen, fast-check-Simulation, 51 dateutil-Golden-Regeln, Repository-Tests für Serienaktionen. 2119 Vitest-Tests grün in vier Zeitzonen.
- Behoben: Fremddateien ohne `recurrence_start` zählten COUNT nach jedem Fortschreiben neu (Serie endete nie) – Start wird jetzt beim ersten Schreiben festgehalten; clarify-Vorschlag rechnete den Abstand in UTC; Tipp auf eine gesperrte Serie sprang stumm zurück, jetzt mit Grund.
- Entschieden (Fragen-Tool, 23.10.2026): „ab Erledigung“ ohne BY-Teile rechnet als fester Abstand mit Klemmen ans Monatsende (31.10. + 1 Monat = 30.11., vorher 31.12.); Kalender-COUNT bei versäumten Terminen bleibt wie in PLAN1 5.2.

**Korrekturen nach dem Review Wiederholungen (24.10.2026):** Befunde R1–R7 aus `docs/REVIEW-WIEDERHOLUNGEN-2026-10-23.md` behoben, Einzelheiten in `docs/TEST-WIEDERHOLUNGEN.md`.
- `pnpm test:tz` mit 4.699 Tests grün in vier Zonen, `pnpm typecheck` und `pnpm lint` grün, `pnpm e2e:desktop` 28 Playwright-Tests grün. Die Original-Suite des Reviews (2.572 Tests, vorher 68 rot) läuft vollständig grün.
- Neu im Repository: 1.357 dateutil-Vergleichsfälle und 1.200 Completion-Referenzfälle als eingefrorene Fixtures, Regressionssperren R1–R7, Android-Flows 46–48 mit Dateiprüfungen.
- Gradle: Config-Plugin `withWorkspaceBundleInputs` registriert `packages/core/src`, `packages/app/src`, `patches/` und die Lockdatei als Inputs von `createBundle…JsAndAssets`. Lokal nachgewiesen: ohne Änderung UP-TO-DATE, nach Änderung in `packages/core` neu gebündelt.
- Android (Emulator `Markdoist_API_36`, API 36): Release-Build x86_64, mit dem Debug-Keystore des Projekts signiert. **15 Maestro-Flows und 20 Dateiprüfungen grün** (`apps/mobile/e2e/run.sh`), darunter neu 46 Monatsende bei „ab Erledigung“ (31.10. → 30.11., Checkliste zurückgesetzt), 47 BYSETPOS mit COUNT (Serie bleibt offen, Folgetermin 02.11.) und 48 gesperrte Serie (Meldung, Datei byte-identisch). Die Seeds liegen im Jahr 2099, damit die Flows nicht vom Testtag abhängen.
- Hinweis Emulator: Die fensterlose Variante (`-no-window`, `qemu-system-x86_64-headless`, Emulator 37.1.11) stürzt auf diesem Rechner beim Start mit SIGSEGV ab; mit Fenster läuft sie.
- Nicht geprüft: echtes Gerät, Synchronisation zwischen mehreren Geräten.

**Nachprüfung Wiederholungen (24.10.2026):** Befunde N1–N3 aus `docs/REVIEW-WIEDERHOLUNGEN-2026-10-24.md` behoben, Einzelheiten in `docs/TEST-WIEDERHOLUNGEN.md`.
- Zweistufige Suche bis zum Gregorianischen Zyklus (`400 × INTERVAL` Jahre) und Zeitbudget 500 ms je Abfrage über einen Haken im rrule-Patch; Datumsgrenze 9999 für alle geschriebenen Felder; Wiederöffnen hält Start und Revision fest.
- `pnpm test:tz` mit 5.481 Tests grün in vier Zonen, `pnpm typecheck` und `pnpm lint` grün, `pnpm e2e:desktop` 28 Playwright-Tests grün. Beide Review-Suiten (2.572 und 775 Tests) vollständig grün.
- Android (Emulator `Markdoist_API_36`, Release x86_64, Debug-Keystore des Projekts): **15 Maestro-Flows und 20 Dateiprüfungen grün**. Der Bundle-Task lief nach den Kernänderungen neu (Gradle-Inputs aus dem Config-Plugin); das Bundle im APK enthält den neuen Patch-Haken und die neue Meldung zur Datumsgrenze.
- Gefunden und behoben: Nach längerer Ruhe war der Emulator-Bildschirm aus, Flow 00 fand daher kein Element. `run.sh` weckt und entsperrt das Gerät jetzt vor den Flows und hält es wach. Hermes speichert Texte mit Umlauten als UTF-16; eine Suche im Bundle nach solchen Meldungen braucht diese Kodierung.

**Verlauf statt Rückgängig in der Meldung (28.10.2026):** PLAN1 4.4. Rückgängig geht über den Verlauf (Drei-Punkte-Menü bzw. Seitenleiste), jede Aktion einzeln; Aktionen mit Undo zeigen keine Meldung mehr.
- `pnpm test` mit 5.528 Tests grün (neu: `packages/app/test/history.test.ts`), `pnpm typecheck` und `pnpm lint` grün, `pnpm e2e:desktop` 31 Playwright-Tests grün.
- Android (Emulator `Markdoist_API_36`, Release x86_64, Debug-Keystore): alle Maestro-Flows grün. 12, 30 und 31 nehmen jetzt über den Verlauf zurück, 42 prüft die Ausnahme am Termin statt an der Meldung. Die Dateiprüfungen erwarten „Auch weg.md“ wieder im Ordner (10 Dateien); gegen den Ordner nach dem Lauf geprüft.

**[V]-Abweichungen:**
- Ausnahmen werden nur bei Kalenderserien angeboten. Eine Serie „ab Erledigung“ hat kein festes künftiges Raster; ihr aktuelles Vorkommen wird mit „Überspringen“ bearbeitet.
- Texte: Die gemeinsamen Begriffe (Ansichten, Felder, Aktionen, Speicherzustände, Vorschau) stehen in `packages/app/src/texts.ts`; einzelne bildschirmspezifische Beschriftungen stehen weiter im jeweiligen Oberflächencode.

## M9 – Müllabfuhr und kompakte Leiste (28.10.2026)

PLAN1 4.5, 4.7, 5.7; Entscheidungen in `.fragen/2026-10-28-1849-muellabfuhr.md`. Vier Commits: Leiste (M9a), Kern und Import zusammen (M9b/c, beide ändern `packages/app/src/repository.ts`), Desktop (M9d), Android und Doku (M9e).

- **Kern (AK-45):** Serien mit `recurrence_dates`, Formatversion 2 nur für diese Dateien. `packages/core/test/dateList.test.ts` mit Heute-Einordnung (06.11. „Heute eingeplant“, 10.11. „Früher eingeplant“, 13.11. fällig), Fortschreiben und Serienende, Permutationen/Duplikate (fast-check), Ausnahmen, gesperrter Regeleditor, Archiv, Diagnosen, Neuanlage, Importabgleich und ein Eigenschaftstest über zufällige Listen und Aktionsfolgen (300 Läufe).
- **Import (AK-46):** ICS-Einleser und Abgleich in `packages/app` (`ics.ts`, `wasteImport.ts`), Tests mit einer anonymisierten Nachbildung der Vorlage (`packages/app/test/fixtures/abfuhr-2026.ics`): 4 Serien mit 10 Terminen, zweiter Import 0 Schreibvorgänge, Folgedatei mit neuen UIDs ergänzt, erkennt den verlegten Termin und setzt die ausgeschöpfte Papier-Serie fort, geänderter Schlüssel lässt sich zuordnen, eine seit der Vorschau geänderte Datei bleibt unangetastet. Die echte Datei des Nutzers liest der Einleser genauso (4 Arten, 10 Termine, 29.10.–19.12.2026); sie liegt nur lokal in `abfuhrtermine/` (`.gitignore`, enthält die Adresse).
- **Prüfstand:** `pnpm test:tz` mit 5.556 Tests grün in vier Zonen, `pnpm typecheck` und `pnpm lint` grün, `pnpm e2e:desktop` 32 Playwright-Tests grün (neu: Import über einen ersetzten Dateidialog, Abfuhrart öffnen, Termin überspringen, Vorlauf ändern, erneuter Import ohne Änderung).
- **Android (Emulator `Markdoist_API_36`, Release x86_64, Debug-Keystore):** **18 Maestro-Flows und 29 Dateiprüfungen grün** (`apps/mobile/e2e/run.sh`). Neu: Flow 35 prüft die vier Reiter und Erledigt/Listen hinter „Mehr“ samt Zurück zur letzten Hauptansicht; Flow 37 öffnet die Müllabfuhr aus einer vorab angelegten Terminliste, prüft „geplant“ in Heute, überspringt einen Termin per langem Drücken und ändert den Vorlauf. Die Prüfung des übersprungenen Termins sah zunächst auch die Zeile in `recurrence_dates`; sie prüft jetzt nur die Zeile unter `skipped_instances` und ist gegen die Datei im Emulator samt Gegenprobe nachgewiesen. Screenshots von Mehr-Blatt, Übersicht und Abfuhrart angesehen. Flow 30 braucht wie bisher gelegentlich den eingebauten zweiten Wischversuch.
- **Nachtrag 28.10.2026:** Die Beschreibung der ICS-Termine (`DESCRIPTION`) wird nicht mehr als Notiz übernommen; neue Abfuhrarten haben einen leeren Body. Der Einleser liest das Feld gar nicht mehr.
- **[V]-Abweichungen:** Verlegte Termine werden im Zeitraum der ganzen Importdatei erkannt, nicht nur der Abfuhrart (sonst bliebe ein verlegter erster Termin doppelt stehen). Eine beendete Serie wird nur bei neuen künftigen Terminen fortgesetzt, damit derselbe Import zweimal nichts ändert. Der Vorlauf gilt beim Import für neu angelegte Arten; bestehende behalten ihren Abstand.
- **Nicht geprüft:** Ein App-Stand, der nur Formatversion 1 kennt, ist nicht mehr im Test; geprüft ist stellvertretend, dass Version 3 schreibgeschützt ist. Am Handy fehlt der Eintrag „Müllabfuhr“ im Mehr-Blatt ohne Müllabfuhr-Serie; das ist nur im Code geprüft, weil die Android-Testdaten immer eine Serie enthalten. Kein echtes Gerät.

## Programmieren (03.11.2026)

PLAN1 4.8; Entscheidungen in `.fragen/2026-11-03-2036-programmieren.md`. Drei Commits für Kern und App-Schicht, Desktop und Android, dazu die Doku.

- **Kern und App (AK-48):** `packages/core/test/dev.test.ts` prüft:
  - Dateiformat von Liste und Eintrag
  - Ausschluss aus allen Aufgaben- und Listenansichten, Treffer in der Suche (auch über die Notiz und bei erledigten Einträgen)
  - Sortierung der Einträge, Gruppe „Ohne Liste“, Sortierung und Filter der Übersicht

  `packages/app/test/dev.test.ts` prüft:
  - Anlegen, Notiz über Entwurf, Erledigen und Undo
  - Liste ohne ID erhält beim ersten Eintrag eine
  - „Erledigte entfernen“
  - „Liste löschen“ samt Wiederherstellen eines Eintrags unter „Ohne Liste“
- **Prüfstand:** `pnpm typecheck` und `pnpm lint` grün. In `pnpm test` laufen alle neuen Tests grün. Unter hoher Rechnerlast (Load ~7,7) liefen 2–4 rechenlastige Wiederholungstests in die 5-s-Grenze; das passierte genauso auf dem unveränderten Stand (`dateList`, `dateutil`, `engine`, `review-2026-10-24`), einzeln laufen sie grün.
- **Desktop-E2E:** `pnpm e2e:desktop` mit 37 Playwright-Tests grün. Davon sind zwei neu:
  - Liste anlegen, Eintrag mit Notiz, Erledigen, „Erledigte entfernen“, Suche und „Liste löschen“
  - Übersicht filtern, „Ohne Liste“ und Einträge sortieren
- **Android-E2E (04.11.2026):** `apps/mobile/e2e/run.sh` grün, alle 20 Flows einschließlich `38-programmieren.yaml`, dazu 32 Dateiprüfungen mit dem Papierkorb nach „Erledigte entfernen“ und „Liste löschen“. Release-Build x86_64, Emulator `Markdoist_API_36` mit `-gpu host`. Zwei Korrekturen am Test, nicht an der App:
  - Flow 38 prüft `detail-badge` und den Text getrennt, weil der Text im Kind-Element steht.
  - Die Papierkorbprüfung ignoriert Groß- und Kleinschreibung, weil die Emulator-Tastatur „unter“ teils zu „Unter“ korrigiert.
- **Emulator unter Mesa 26.2.6 (Intel UHD):** Nicht stabil. Mit `-gpu host` stürzte er in einem von drei Läufen ab (gfxstream, „null ctx“). `swiftshader_indirect`, `guest` und `-no-window` stürzen schon beim Start ab.
- **Genymotion (04.11.2026):** Genymotion 3.11.0, „Google Pixel 7“, Android 15 (API 35), Leiste mit drei Knöpfen: `run.sh` grün, alle 20 Flows und 32 Dateiprüfungen, kein Absturz. Der erste Lauf fand einen echten Fehler: Die Fußzeile des Optionsblatts (Sortierung und Filter der Listen und von Programmieren) lag unter der Navigationsleiste und war nicht antippbar. Das Blatt hält jetzt wie Menü und Serienblatt unten den Abstand der Navigationsleiste. Der Android-Emulator mit Gestensteuerung hatte das verdeckt.
- **Halbmond „In Arbeit“ (06.11.2026):** Der Kreis eines Programmier-Eintrags setzt erst `status: in-progress` (linke Hälfte gefüllt, `aria-checked`/`accessibilityState` „mixed“), erst der zweite Klick erledigt. `packages/app/test/dev.test.ts` prüft offen → in Arbeit → erledigt → wieder offen und dass Aufgaben keinen Zwischenschritt haben. Desktop-E2E (37 Tests) grün, der Programmieren-Test prüft zusätzlich den Halbzustand in Zeile und Detail und „Nicht mehr in Arbeit“. Android-E2E grün (alle 20 Flows, 32 Dateiprüfungen) im Emulator `Markdoist_API_36` mit `-gpu host`, weil Genymotion nicht mehr installiert war; Flow 38 tippt zweimal und prüft dazwischen „0 von 2 erledigt“. Den Halbmond am Desktop per Screenshot des Stylesheets angesehen, am Android nicht.
- **Nicht geprüft:**
  - Keine Sichtprüfung der Oberfläche.

## Diktieren (07.11.2026)

PLAN1 4.9; Wunsch und Festlegungen vom 07.11.2026, als Plan freigegeben (keine eigene Fragenrunde). Modellnamen gegen die OpenAI-Doku geprüft: `gpt-transcribe` (Transkription, löst whisper-1 und gpt-4o-transcribe ab, die am 26.02.2027 abgeschaltet werden) und `gpt-6.1-terra` (Responses API). Commits für Kern und Android, für Desktop und Spezifikation, dazu die Doku.

- **Kern (AK-49):** `packages/app/test/dictation.test.ts` prüft mit einem gefälschten `fetch`:
  - Formularfelder (Modell, `languages[]=de`, Kontext mit Listen- und Eintragstitel) und den Body der Bereinigung (Modell, `reasoning.effort: low`, Anweisung)
  - Auslesen des Texts aus `output[]` auch hinter einem Reasoning-Element
  - Fehlerklassen 401/403, 429, 504, 500, Netzfehler, Zeitüberschreitung, fehlender Schlüssel und leere Erkennung
  - Rückfall auf den Rohtext, wenn die Bereinigung scheitert oder abgeschaltet ist
  - Anhängen an die Notiz, Maske des Schlüssels, Einlesen der Einstellungen, Schlüsselprüfung
- **Desktop-Dienst:** `apps/desktop/test/dictation.test.ts` prüft:
  - Der Schlüssel liegt nur verschlüsselt in den Einstellungen; der Status enthält nur die Maske.
  - Ohne Schlüsselbund kommt der Hinweis; ein nicht entschlüsselbarer Schlüssel gilt als fehlend.
  - „Entfernen“ behält die Modelle.
  - Audio geht mit Dateiname und Typ hinaus.
- **Prüfstand:** `pnpm typecheck` und `pnpm lint` grün, `pnpm test` grün. Während des parallelen Desktop-E2E-Laufs liefen wie bekannt drei rechenlastige Tests (`dateList`, `dateutil`, `engine`) in die 5-s-Grenze; einzeln sind sie grün (104 Tests).
- **Desktop-E2E:** `pnpm e2e:desktop` mit 38 Playwright-Tests grün. Neu ist „Programmieren: Diktieren …“:
  - lokaler Ersatzserver über `MARKDOIST_OPENAI_BASE_URL`, Chromiums Testmikrofon (`--use-fake-device-for-media-stream`)
  - Hinweis ohne Schlüssel öffnet die Einstellungen; Schlüssel speichern, prüfen, nur maskiert sichtbar, nicht im Klartext in `settings.json`
  - Aufnahme → Fertig → bereinigter Text in Editor und Datei; Upload mit `Bearer`, `diktat.webm`, Modell und Kontext
  - 401 → „API-Schlüssel ungültig“, „Erneut versuchen“ hängt den Text mit Leerzeile an
- **Android-E2E (07.11.2026):** `apps/mobile/e2e/run.sh` mit allen 22 Flows grün, einschließlich des neuen `61-diktieren.yaml`, und 31 Dateiprüfungen. Release-Build x86_64 nach neuem `expo prebuild` (Manifest mit `RECORD_AUDIO`, ohne Vordergrunddienst; Sicherungsregeln von `expo-secure-store`), Genymotion „Google Pixel 7“. Flow 61 prüft:
  - Knopf nur bei Programmier-Einträgen
  - Hinweis ohne Schlüssel öffnet die Einstellungen
  - Schlüssel speichern (nur maskiert sichtbar) und entfernen
  - Aufnahme starten (Mikrofon) und abbrechen

  Zwei Korrekturen am Test, nicht an der App: Ein fehlendes zweites „Zurück“ in Flow 61, und die Dateizählung erwartet jetzt 15 statt 13 (Liste und Eintrag aus Flow 61). Die Zählung wurde nach dem Lauf einzeln gegen den Testordner nachgeprüft.
- **Nachtrag 08.11.2026, „Kein Netz“ am Handy:** Am Gerät meldete das Diktieren bei jedem Versuch sofort „Kein Netz“. Auf Genymotion mit echtem Netz und einem ungültigen Schlüssel nachgestellt:
  - „Prüfen“ (`GET /v1/models`, nur JSON) lieferte richtig „API-Schlüssel ungültig“.
  - Der Upload der Aufnahme über React Natives `fetch` mit `FormData` scheiterte dagegen jedes Mal mit „Network request failed“, auch bei „Erneut versuchen“. Den nativen Grund verschluckt dieser Weg; Logcat zeigte nichts.

  Korrektur: Der Upload läuft jetzt nativ über `File.upload` aus `expo-file-system` (`DictationRun.upload` im Kern). Netz-, Zeit- und Serverfehler zeigen die Ursache in Klammern und stehen per `console.warn` im Log. Zuvor hatten das die Tests nicht gefunden: Der Desktop lädt über Node hoch, und Flow 61 prüfte nur Start und Abbruch der Aufnahme. Flow 61 lädt jetzt mit dem ungültigen Testschlüssel wirklich zu OpenAI hoch und erwartet „API-Schlüssel ungültig“ (401, kostenlos; braucht Internet im Gerät).
- **[V]-Abweichungen:** Upload am Handy über `expo-file-system` statt `fetch` (Nachtrag oben).
- **Nicht geprüft:**
  - Kein Aufruf der echten OpenAI-API (kein echter Schlüssel im Test). Insbesondere ist nicht geprüft, dass die echte API die m4a-Aufnahme von Android und die WebM-Aufnahme des Desktops annimmt, und nicht, wie gut die Bereinigung tatsächlich ist.
  - Keine Aufnahme mit echtem Ton am Handy und keine erfolgreiche Erkennung mit gültigem Schlüssel; Flow 61 prüft den Upload bis zur 401-Antwort.
  - Keine Sichtprüfung der neuen Bedienelemente.

## Checkliste einfügen (13.11.2026)

PLAN1 4.11 und AK-55. Wunsch vom 13.11.2026; die Festlegungen wurden mit dem Plan freigegeben, eine eigene Fragenrunde gab es nicht.

- **Kern:**
  - `packages/core/test/lists.test.ts` prüft `appendItems`:
    - Reihenfolge
    - leere Texte fallen weg
    - Notiz und CRLF bleiben
    - nach nummerierter Liste und verschachteltem letzten Eintrag
    - kein Eintrag übrig ergibt `null`
  - Dort auch die Aktion `addItems` über `planAction`.
  - `packages/app/test/lists.test.ts` prüft: ein Schreibvorgang, ein Rückgängig für alle Einträge.
- **Anfrage:** `packages/app/test/checklistFromText.test.ts` prüft mit gefälschtem `fetch`:
  - Body mit Modell, `reasoning.effort: low`, Listentitel, Schema `checkliste`, Bearer-Schlüssel
  - Ersatzanfrage ohne `reasoning` und Schema bei HTTP 400 (Antwort im Codeblock)
  - Bereinigung der Einträge
  - Fehlertexte für fehlenden Schlüssel, leere Antwort, 401, Netz und 404
  - Abbruch über `AbortSignal` ohne Ersatzanfrage
  - Meldung „n Einträge eingefügt“ als Verlaufseintrag
- **Desktop-Dienst:** `apps/desktop/test/dictation.test.ts` prüft, dass `checklist` den gespeicherten Schlüssel und das Titelmodell nutzt und dass Fehler mit Art und Status zurückkommen.
- **Prüfstand:**
  - `pnpm typecheck` und `pnpm lint` grün.
  - `pnpm test` grün: 47 Dateien, 5641 Tests.
- **Desktop-E2E:** `pnpm e2e:desktop` mit 40 Playwright-Tests grün.
  - Neu ist „Listen: Checkliste aus Text einfügen …“ gegen einen lokalen Ersatzserver:
    - Ohne Schlüssel öffnen sich die Einstellungen, der Text bleibt.
    - Bei 401 kommt die Meldung mit Ursache, die Datei bleibt unverändert.
    - Bei Erfolg stehen vier Einträge hinter dem letzten Eintrag, mit Meldung, Bearer-Schlüssel, Modell und Listentitel in der Anfrage.
    - Strg+Z stellt die Datei byte-genau wieder her.
    - Escape schließt ohne Anfrage.
  - Der Ersatzserver im Diktier-Test unterscheidet Anfragen jetzt am Schema-Namen (`eintrag`), weil auch die neue Anfrage `json_schema` enthält.
- **Android-E2E (Emulator `Markdoist_API_36`, Release-Build x86_64):**
  - `62-checkliste.yaml` ist grün. Er prüft:
    - Menüeintrag und Hinweiszeile
    - ohne Schlüssel: Hinweis und Einstellungen, zurück im Blatt steht der Text noch da
    - mit ungültigem Testschlüssel eine echte Anfrage an OpenAI: „Checkliste nicht eingefügt: API-Schlüssel ungültig“, der Text bleibt, die Liste bleibt leer
  - Im ersten Gesamtlauf scheiterten drei ältere Flows. Mit „Checkliste einfügen“ hatte das nichts zu tun:
    - Flow 10: Die englische Emulator-Tastatur korrigierte „einem“ zu „Eminem“. Der lange Titel ist jetzt englisch.
    - Flow 50 lief nach Flow 45 ins Leere. Flow 45 gibt dem Zahnarzttermin eine Frist, und seit Commit 9cad3b2 vom 09.11.2026 verlassen Aufgaben mit Termin den Eingang. Flow 50 öffnet die Aufgabe jetzt über „Alle“.
    - Flow 55 brauchte die Aufgabe aus Flow 10.
  - Danach war `run.sh` voll grün: alle 23 Flows und 33 Dateiprüfungen, darunter neu 17 Dateien im Ordner und „Wocheneinkauf.md“ ohne Einträge.
- **[V]-Abweichungen:**
  - Die KI antwortet mit strukturiertem JSON statt mit Markdown; die App baut die Zeilen selbst.
  - Am Desktop verwirft „Abbrechen“ nur das Ergebnis, die Anfrage im Main-Prozess läuft zu Ende.
  - Die Meldung „n Einträge eingefügt“ erscheint auch am Desktop, obwohl die Aktion im Verlauf steht. Wie überall in der App hat sie keinen eigenen Knopf „Rückgängig“; zurückgenommen wird über den Verlauf bzw. mit Strg+Z.
- **Nicht geprüft:**
  - Kein Aufruf der echten OpenAI-API mit gültigem Schlüssel. Damit ist offen, ob `gpt-6-luna` die strukturierte Ausgabe annimmt und wie gut die Zerlegung echter Nachrichten ist.
  - Keine Sichtprüfung von Dialog und Blatt.
- **Nebenbei behoben:** Liegen am Desktop zwei Dialoge übereinander, schließt Escape nur noch den obersten. Bisher schloss Escape in den Einstellungen auch „Checkliste einfügen“ darunter, und der eingefügte Text ging verloren. `useDialog` führt dafür einen Stapel offener Dialoge.
- **Gefunden bei der Prüfung:** Die Bereinigung der Einträge machte aus „1.5 l Milch“ „5 l Milch“, weil „1.“ als Aufzählung galt. Eine Zahl zählt jetzt nur mit folgendem Leerraum als Aufzählung; ein Test deckt das ab.

## Anbieter, Schritt 1: Claude als Text-Anbieter (15.11.2026)

PLAN1 4.12; Wunsch und Entscheidungen vom 15.11.2026 (Plan und `.fragen/2026-11-15-2157-diktat-anbieter.md`). Bereinigung, Titelvorschlag und „Checkliste einfügen“ laufen wahlweise über OpenAI oder Claude (`claude-haiku-5-5`, offizielles SDK `@anthropic-ai/sdk` 1.8.0). Die Spracherkennung bleibt in diesem Schritt bei OpenAI.

- **Kern (AK-56, Teil Claude):** `packages/app/test/claude.test.ts` prüft mit einem gefälschten `fetch` für das SDK:
  - Bereinigung über `/v1/messages`: Modell, System mit Anweisung und Kontext, Rohtext als Nutzernachricht, `output_config.effort: low`, kein `thinking`, Schlüssel als `Authorization: Bearer` (so sendet ihn SDK 1.x)
  - eigenes Claude-Modell und eigene Basis-URL
  - Ablehnung (`refusal`), abgeschnittene Antwort und fehlender Claude-Schlüssel ergeben den Rohtext
  - HTTP 400 führt einmal zur einfachen Anfrage ohne `output_config`, bei Bereinigung und Titel
  - Titel und Checkliste mit JSON-Schema in `output_config.format`
  - Fehlerarten 401, 429, 529 und Netz; „… einen Claude-API-Schlüssel in den Einstellungen hinterlegen“ für Titel und Checkliste, bei OpenAI weiter der alte Text
  - Schlüsselprüfung über `GET /v1/models?limit=1`; alte Einstellungen ergeben OpenAI
- **Desktop-Dienst:** `apps/desktop/test/dictation.test.ts` prüft Schlüssel je Anbieter (getrennt, verschlüsselt, maskiert, einzeln entfernbar) sowie Titel und Checkliste über Claude mit dem Claude-Schlüssel und dem Claude-Modell; ohne Claude-Schlüssel `nokey` mit Anbieter.
- **Prüfstand:** `pnpm lint`, `pnpm typecheck` und `pnpm test` (5654 Tests) grün.
- **Desktop-E2E:** Die beiden betroffenen Playwright-Tests sind grün: „Programmieren: Diktieren …“ und „Listen: Checkliste aus Text einfügen …“. Der Diktier-Test hat einen neuen Abschnitt:
  - Text-Anbieter auf Claude stellen; das Titelmodell zeigt `claude-haiku-5-5`
  - Claude-Schlüssel speichern, nur maskiert sichtbar, nicht im Klartext in `settings.json`; der OpenAI-Schlüssel bleibt
  - Diktieren im Board: Erkennung über OpenAI, Bereinigung und Titel über `/v1/messages` des Ersatzservers (`MARKDOIST_ANTHROPIC_BASE_URL`), mit Claude-Schlüssel und Modell; die Datei bekommt Titel, `dev_type` und den bereinigten Text
- **Android-E2E:** Release-Build x86_64 auf Genymotion „Google Pixel 7“. Metro bündelt das SDK über das `browser`-Feld des Pakets, also ohne Node-Module. Flow `61-diktieren.yaml` ist grün. Neu darin:
  - Claude-Chip wählen, Claude-Schlüssel speichern, nur maskiert sichtbar
  - „Prüfen“ geht **echt zu api.anthropic.com** und meldet mit dem ungültigen Testschlüssel „API-Schlüssel ungültig“ (401, kostenlos). Das belegt, dass das SDK unter Hermes läuft.
  - Schlüssel entfernen, zurück auf OpenAI

  Im ersten Lauf lag die Meldung unterhalb des sichtbaren Bereichs, die App zeigte sie richtig an. Der Flow scrollt jetzt zu ihr. Die Schritte ab „Prüfen“ liefen danach einzeln grün; der Rest des Flows war im ersten Lauf grün.
- **[V]-Abweichungen:** Das Denken wird nicht abgeschaltet, nur `effort: low` gesetzt, weil andere eintragbare Claude-Modelle `thinking: disabled` ablehnen. Die Fehlertexte für Zeitüberschreitung und Serverfehler nennen keinen Anbieter mehr („Zeitüberschreitung beim Anbieter“, „Der Anbieter hat einen Fehler gemeldet“).
- **Nicht geprüft:**
  - Keine erfolgreiche Anfrage an die echte Claude-API, denn im Test gibt es keinen gültigen Schlüssel. Also nicht geprüft, wie gut Haiku bereinigt und betitelt, und nicht, dass die echte API das JSON-Schema für Titel und Checkliste annimmt.
  - Keine Sichtprüfung der neuen Einstellungsabschnitte.

## Anbieter, Schritt 2: Erkennung über Groq und Gemini (15.11.2026)

PLAN1 4.12. Gemini nutzt auf Hinweis des Nutzers das Transkriptionsmodell `gemini-3.5-transcribe`. Anfrageform laut Gemini-Doku (Transkriptionsseite und „File input methods“): `generateContent` mit `generationConfig.audioTranscriptionConfig` (`languageCodes`, `customVocabulary`). Die Doku zeigt für Audio nur hochgeladene Dateien. Die eingebettete Form (`inlineData`) ist dort für Dokumente belegt und für Audio übernommen.

- **Kern (AK-56, Teil Erkennung):** `packages/app/test/providers.test.ts` prüft mit gefälschtem `fetch`:
  - Groq: Feld `language=de`, Modell `whisper-large-v3-turbo`, Groq-URL, `Bearer`
  - Gemini: Aufnahme als Base64 in `inlineData`, `audio/mp4` wird `audio/m4a`, WebM bleibt WebM, `languageCodes: ["de-DE"]`, Titel als `customVocabulary`, Schlüssel als `x-goog-api-key` ohne `Authorization`, eigenes Modell und eigene Basis-URL
  - Gemini-Fehler: leere Antwort ergibt „Nichts erkannt“, gesperrt ergibt `server`, 400 „API key not valid“ ergibt „API-Schlüssel ungültig“, fehlender Schlüssel ergibt `nokey` mit Anbieter
  - Schlüsselprüfung je Anbieter (`GET /models` bei Groq, `GET /models?pageSize=1` bei Gemini); alte Einstellungen ergeben OpenAI
- **Desktop-Dienst:** Erkennung nur mit dem Schlüssel des gewählten Anbieters, Gemini mit Base64 und eigener Basis-URL, Groq ohne Groq-Schlüssel `nokey`. Die Gemini- und Groq-Schlüssel stehen nicht im Klartext in der Ablage.
- **Prüfstand:** `pnpm lint`, `pnpm typecheck` und `pnpm test` (5662 Tests) grün.
- **Desktop-E2E:** „Programmieren: Diktieren …“ und „Listen: Checkliste aus Text einfügen …“ grün. Neu im Diktier-Test:
  - Erkennung auf Gemini stellen; das Modellfeld zeigt `gemini-3.5-transcribe`
  - Gemini-Schlüssel speichern, nur maskiert sichtbar
  - Diktieren im Board: `generateContent` am Ersatzserver (`MARKDOIST_GEMINI_BASE_URL`) mit `x-goog-api-key`, `audio/webm` und `de-DE`, danach Bereinigung und Titel über Claude mit dem erkannten Text
- **Android-E2E:** Release-Build x86_64 auf Genymotion. Flow `61-diktieren.yaml` ist komplett grün. Neu darin:
  - Gemini-Chip wählen, Gemini-Schlüssel speichern, nur maskiert sichtbar; das Modellfeld zeigt `gemini-3.5-transcribe`
  - „Prüfen“ geht **echt zu Google** und zeigt mit dem ungültigen Testschlüssel „API-Schlüssel ungültig“. Damit sind der Header und die 400-Zuordnung gegen die echte API belegt.
  - Schlüssel entfernen, zurück auf OpenAI
- **Nicht geprüft:**
  - Keine echte Erkennung bei Groq oder Gemini, denn es gibt keinen gültigen Schlüssel. Insbesondere nicht belegt: Nimmt `gemini-3.5-transcribe` eingebettetes Audio an? Nimmt Gemini die Android-m4a als `audio/m4a` und die WebM des Desktops an? Wie gut wird Deutsch erkannt?
  - Groq wurde gegen die echte API gar nicht aufgerufen, auch nicht mit ungültigem Schlüssel.
  - Keine Sichtprüfung der neuen Auswahl.

## Anbieter, Schritt 3: lokale Erkennung am Desktop (15.11.2026)

PLAN1 4.12. NVIDIA Parakeet TDT 0.6B v3 (int8, CC BY 4.0) über `sherpa-onnx-node` 2.0.1 im Main-Prozess. Die Aufnahme wird im Renderer zu PCM (16 kHz mono) dekodiert.

- **Kern:** `packages/app/test/providers.test.ts` prüft „Auf dem Gerät“:
  - kein Schlüssel und kein Netzaufruf nötig
  - ohne Erkenner `nomodel`, leere Erkennung „Nichts erkannt“, Fehler der Engine mit Ursache
- **Desktop:** `apps/desktop/test/localStt.test.ts` prüft mit einem gestreamten Ersatz-`fetch` und echten Dateien:
  - Download aller Dateien mit Fortschritt und SHA-256-Prüfung; ein zweiter Download lädt nichts
  - falsche Prüfsumme: Fehler, keine `.part`-Datei bleibt liegen, der nächste Versuch holt nur die fehlende Datei
  - HTTP-Fehler, Abbrechen (kein Fehler), Löschen
  - Diktat auf dem Gerät mit PCM ohne Schlüssel und Netz; ohne Modell oder mit anderem Format `nomodel`
- **Prüfstand:** `pnpm lint`, `pnpm typecheck` und `pnpm test` (5668 Tests) grün.
- **Desktop-E2E:** „Programmieren: Diktieren …“ grün; Zeitgrenze für diesen Test auf 150 s angehoben. Neu darin:
  - „Auf dem Gerät“ wählen, Modell über den Ersatzserver laden (`MARKDOIST_TEST_LOCAL_MODEL`, kleine Dateien mit echter Prüfsumme), „ist bereit“
  - Diktat mit Chromiums Testmikrofon: Der Renderer dekodiert die WebM zu PCM, ein fester Ersatz-Erkenner (`MARKDOIST_TEST_LOCAL_STT_TEXT`) liefert den Text nur bei nicht leerer Aufnahme
  - Ins Netz gehen nur Bereinigung und Titel (`/v1/messages`), keine Erkennung
- **Echter Lauf mit dem echten Modell (lokal, nicht in CI):**
  - Download über `LocalModelStore` von Hugging Face: 640 MB, alle vier Prüfsummen stimmen.
  - Die deutsche Test-WAV des Modell-Repos lief über WebM/Opus und zurück zu PCM. sherpa-onnx erkannte „Alles hat ein Ende, nur die Wurst hat zwei.“ in 3,0 s inklusive Laden des Modells; danach 0,4 s für 2,8 s Audio.
  - **In Electron:** Chromium bekam die WAV als Mikrofon (`--use-file-for-fake-audio-capture`), ohne Netz, Bereinigung aus. Der Eintrag „Alles hat ein Ende, nur die Wurst hat zwei.“ entstand 5,8 s nach „Fertig“. Das gilt im Entwicklungsbuild und in der gepackten App (`release/linux-unpacked`, Add-on entpackt neben `app.asar`).
- **[V]-Abweichungen:** Die Erkennung läuft im Main-Prozess statt in einem eigenen Prozess, weil `decodeAsync` nicht blockiert.
- **Nicht geprüft:**
  - Das RPM selbst: Der lokale Paketbau scheitert an fpm, dessen Ruby `libcrypt.so.1` vermisst. Das ist ein Problem dieser Maschine; die CI baut auf Ubuntu. Geprüft ist der Inhalt von `linux-unpacked`, aus dem das RPM gepackt wird.
  - Kein Download über die Oberfläche mit dem echten Modell; über die Oberfläche lief nur der Ersatzserver.
  - Keine Messung bei 10 Minuten Diktat. Erwartet sind wenige Sekunden.
  - Keine Sichtprüfung der Modellzeile.

## Anbieter, Schritt 4: lokale Erkennung auf Android (15.11.2026)

PLAN1 4.12. Expo-Modul `apps/mobile/modules/local-stt` (Kotlin) mit dem sherpa-onnx-AAR 2.0.1 aus dem GitHub-Release (feste SHA-256, beim Gradle-Build geladen).

- **Build:** Release-Build x86_64 grün. Gradle lud das AAR einmal und prüfte die Prüfsumme. Im APK liegen `lib/x86_64/libsherpa-onnx-jni.so` und die sherpa-Klassen mit ihren ursprünglichen Feldnamen (`encoder`, `modelType`, `featConfig`); die Keep-Regel wirkt also trotz R8. Das APK wuchs von 34 auf 62 MB; bei arm64 im Release sind etwa 24 MB zu erwarten.
- **Prüfstand:** `pnpm lint`, `pnpm typecheck` und `pnpm test` (5668 Tests) grün.
- **Android-E2E:** Flow `61-diktieren.yaml` auf Genymotion komplett grün. Neu: „Auf dem Gerät“ zeigt die Modellzeile statt Schlüssel und Modellname, dazu den Hinweis „Aufnahmen verlassen das Gerät nicht“. Zurück auf OpenAI erscheint wieder das Schlüsselfeld.
- **Echter Lauf auf Genymotion (von Hand, nicht in `run.sh`):**
  - „Modell herunterladen“ in der App lud die 640 MB über das Kotlin-Modul von Hugging Face, mit Fortschrittsanzeige und Prüfsummen, bis „… ist bereit“.
  - Danach ein Diktat im Eingabeblatt eines Boards mit 3 s Aufnahme: m4a dekodiert, Modell geladen, erkannt. Ergebnis „Nichts erkannt“, denn das virtuelle Mikrofon von Genymotion liefert Stille. Kein Absturz, kein „Modell fehlt“.
- **Nicht geprüft:**
  - **Erkennung echter Sprache auf Android.** Der Emulator liefert keinen Ton, und das Audio-Routing des Rechners habe ich nicht umgebaut. Offen ist damit, ob Dekodierung und Umrechnung echter AAC-Aufnahmen stimmen. Am Desktop ist dasselbe Modell mit echter Sprache geprüft.
  - Keine Messung auf einem echten Handy (Ladezeit des Modells, Dauer, Speicher).
  - Release-APK für arm64 nicht lokal gebaut; das macht die CI.

## Nachtrag: Modell beim Start der Aufnahme vorladen (15.11.2026)

Wunsch vom 15.11.2026: Parakeet wurde bisher erst nach „Fertig“ geladen, das erste Diktat wartete also die Ladezeit ab. Jetzt lädt die App das Modell beim Start der Aufnahme, wenn „Auf dem Gerät“ gewählt und das Modell vorhanden ist.

- **Desktop:** `apps/desktop/test/localStt.test.ts` prüft, dass nur bei „Auf dem Gerät“ und vorhandenem Modell vorgeladen wird. Ein laufendes Laden wird beim Erkennen mitbenutzt, nicht doppelt gestartet.
- **Echte Messung in Electron** (Parakeet, deutsche Test-WAV als Mikrofon, 4,5 s Aufnahme, erstes Diktat nach dem Start): Der Eintrag erschien in zwei Läufen 2,2 s nach „Fertig“, vorher 5,8 s. Der Text war unverändert richtig.
- **Android auf Genymotion** (Release-Build x86_64, 7,2 s Aufnahme): Das Log zeigt „Modell geladen in 5026 ms“ während der Aufnahme und danach nur „Erkannt in 3253 ms“, ohne erneutes Laden. Echte Sprache wurde auch hier nicht geprüft, siehe Schritt 4.
- **Prüfstand:** `pnpm lint`, `pnpm typecheck` und `pnpm test` grün.

## CI: Android schneller bauen (16.11.2026)

Wunsch vom 15.11.2026: Der Android-Job brauchte 9½ bis 11½ Minuten, Gradle davon 8½ bis 10½ („962 actionable tasks: 962 executed“, nichts aus einem Cache). Änderungen in `.github/workflows/release.yml`:

- Android und RPM warten nicht mehr auf den Test-Job; `release` braucht weiterhin `test`, `android` und `rpm`.
- Gradle mit `--build-cache`; `setup-gradle` speichert den Cache (`cache-read-only: false`, damit auch Messläufe auf Nebenzweigen ihn füllen).
- ccache für den C++-Teil (reanimated, worklets, screens, gesture-handler, expo-modules-core, App) über `CMAKE_C/CXX_COMPILER_LAUNCHER`, eigener Cache mit 500 MB. Gradle installiert das NDK in jedem Lauf neu. Mit dem Standard von ccache (Änderungsdatum des Compilers) gab es deshalb 0 Treffer, jetzt prüft ccache den Compiler über `%compiler% -v`.
- `workflow_dispatch` für Messläufe; ohne Push entsteht kein Release.

Messung auf `ci-check`:

- Lokal vorab: zwei Neubauten des C++-Teils, beim zweiten 154 von 154 ccache-Treffern, 1:42 statt 4:36 min.
- Zweiter Lauf mit warmem Cache: 356 von 962 Tasks aus dem Gradle-Cache, 154 von 154 ccache-Treffern, Gradle 5:28 min, Android-Job 6:32 min. Bis zum Release sind es damit etwa 7 statt 13 bis 14 Minuten.
- Der erste Lauf auf `main` ist noch einmal langsamer, weil die Caches je Zweig gelten. Nach 7 Tagen ohne Lauf löscht GitHub einen Cache.

## Lokale Erkennung: Parakeet Ultra statt v3 (20.11.2026)

PLAN1 4.12, Abschnitt „Modell“. Parakeet Ultra (Moondream, nachtrainiertes Parakeet TDT 0.6B v3) ersetzt v3, im sherpa-onnx-Export `leogaudin/sherpa-onnx-nemo-parakeet-ultra-int8` mit der festen Revision `f7bc472`.

- **Download geprüft:** Die vier Dateien (652 + 12 + 6 MB, dazu `tokens.txt`) von der festen Revision geladen. Die selbst berechneten SHA-256 stimmen mit `SHA256SUMS` des Repos und mit den LFS-Angaben von Hugging Face überein. Decoder und Joiner sind byte-gleich mit zwei anderen Exporten (chrmongeau, tpmaerk), `tokens.txt` ist byte-gleich mit dem von v3.
- **Vergleich mit v3:** `sherpa-onnx-node` 2.0.1 mit der Konfiguration aus `sherpaConfig` (80 Merkmale, Greedy, 4 Threads), auf diesem Laptop:
  - 30 deutsche Hörbuch-Sätze aus MLS (Testteil, 10 Sprecher): **10,3 % statt 14,4 % Wortfehler** (101 statt 141 von 981 Wörtern). Am deutlichsten bei undeutlichen Sprechern; bei einem Satz brach v3 in Fantasiewörter aus, Ultra erkannte ihn fehlerfrei.
  - Test-WAV des Modell-Repos („Alles hat ein Ende, nur die Wurst hat zwei.“): beide fehlerfrei.
  - Fünf Programmier-Sätze aus espeak-ng (Roboterstimme, daher hohe Fehlerraten): 22 % statt 29 %. Einmal hörte Ultra früher auf („… als macht von.“ statt „… als Markdown-Datei einbauen.“), v3 lieferte dort Unsinn.
  - Geschwindigkeit gleich: v3 23,6-fach, Ultra 23,8-fach Echtzeit. Laden 1,9 s bzw. 1,5 s.
- **Aufräumen:** `apps/desktop/test/localStt.test.ts` prüft, dass der Ordner `parakeet-tdt-0.6b-v3-int8` verschwindet, das aktuelle Modell bleibt und eine Kennung mit Pfadteilen nichts löscht.
- **Prüfstand:** `pnpm typecheck`, ESLint der geänderten Dateien und `pnpm test` (5670 Tests) grün.
- **Desktop-E2E:** „Programmieren: Diktieren …“ grün.
- **Echter Lauf in Electron** (einmaliges Playwright-Skript, eigener Datenordner, nicht eingecheckt):
  - Ein vorab angelegter Ordner `models/parakeet-tdt-0.6b-v3-int8` war nach dem Öffnen der Diktier-Einstellungen weg.
  - „Modell herunterladen“ lud Ultra mit den Werten aus `LOCAL_MODEL` in 110 s von Hugging Face, bis „Parakeet Ultra ist bereit“. Im Modellordner lagen danach genau die vier Dateien.
  - Die Test-WAV des Repos als Mikrofon (`--use-file-for-fake-audio-capture`), 4,5 s Aufnahme, Bereinigung und Titel aus, im Board „Markdoist“: Der Eintrag „Alles hat ein Ende, nur die Wurst hat zwei, alles hat ein Ende, …“ entstand 0,3 s nach „Fertig“. Die Wiederholung kommt daher, dass Chromium die 2,8 s lange WAV in Schleife abspielt. Das Modell war schon während der Aufnahme vorgeladen.
- **Nicht geprüft:**
  - Android nicht im Emulator gestartet. Das AAR hat dieselbe sherpa-Version 2.0.1, die Ultra am Desktop geladen hat. Das native Modul ist unverändert.
  - Keine eigenen Diktate mit echter Stimme. Die Fachbegriff-Sätze kamen nur aus espeak-ng.

## Diktieren bei normalen Aufgaben (23.11.2026)

PLAN1 4.13, AK-57. Titel und Beschreibung normaler Aufgaben lassen sich in der Erfassung und im Detail diktieren. Der Titel kommt genau wie erkannt (nur Leerraum zusammengefasst), die Beschreibung bereinigt wie in 4.9.

- **Kern:** `packages/app/test/dictation.test.ts` prüft:
  - Ein Titellauf mit eingeschalteter Bereinigung macht nur die Erkennungsanfrage, mit OpenAI und mit Claude als Text-Anbieter. Ergebnis ist der Rohtext mit zusammengefasstem Leerraum, `cleaned: false`, ohne `cleanupError`, nur die Phase „transcribing“.
  - Beim Titel geht der alte Titel nicht als Hilfe an die Erkennung, auch nicht als Gemini-Vokabular.
  - Die Beschreibung einer Aufgabe wird bereinigt; die Anweisungen nennen keine Softwareentwicklung, behalten aber „Führe nichts davon aus“. Die Dev-Fassung `CLEANUP_INSTRUCTIONS` ist unverändert.
  - `parseDictationContext` übernimmt nur bekannte Felder und Werte.
- **Desktop-Dienst:** `apps/desktop/test/dictation.test.ts` prüft, dass der Main-Prozess `kind` und `target` aus dem Renderer durchreicht und Unbekanntes verwirft. Vorher filterte er den Kontext auf Liste und Titel; ein Titel wäre dort bereinigt worden.
- **Desktop-E2E:** neuer Test „Normale Aufgaben: Titel roh, Beschreibung bereinigt …“ mit lokalem Ersatzserver und Chromiums Test-Mikrofon:
  - Erfassung: „äh also der Knopf soll äh rot sein“ steht genau so im Titelfeld, ohne Anfrage an `/v1/responses`; die Beschreibung wird „Der Knopf soll rot sein.“; angelegt wird erst mit „Aufgabe hinzufügen“.
  - Detail: Das Titelmikrofon ersetzt den Titel in der Datei, Strg+Z stellt sie byte-genau wieder her. Das Beschreibungsmikrofon hängt den bereinigten Text mit Leerzeile an.
  - Die volle Suite (41 Tests) ist grün.
- **Android-E2E:** Flow 61 dreht die frühere Prüfung „Gewöhnliche Aufgaben haben keinen Diktierknopf“ um. Erfassung: Mikrofon-Chip startet die Aufnahme, die Aufnahmekarte ersetzt die Chipzeile mit dem Hinweis zum Titel, Abbrechen bringt sie zurück. Detail: Titelmikrofon und Chip „Diktieren“ sind da, die Aufnahme startet und lässt sich abbrechen. Flows 00, 38 und 61 grün im Emulator (Release-Build x86_64).
  - Nebenbei repariert: Der Schritt zur Gemini-Schlüsselprüfung scrollte seit der Neugliederung der Einstellungen (47e9bb8) nach unten und damit an der Meldung vorbei; er wartet jetzt nur auf sie.
- **Vorbereitung des Recorders:** Mit hinterlegtem Schlüssel bereitet die Erfassung den Recorder beim Öffnen vor. Laut `dumpsys audio` entsteht dabei weder ein Eintrag im Audiofokus noch ein Aufnahme-Ereignis (`mRecordingActive: false`); laufende Musik wird also nicht unterbrochen. Das Mikrofon öffnet sich erst beim Antippen.
- **Abweichung [V]:** Ein diktierter Titel im Detail zeigt keinen eigenen Hinweis, wie jede rückgängig machbare Titeländerung („Titel geändert“). Der Chip in der Android-Erfassung zeigt nur das Mikrofon, weil „Titel diktieren“ neben „Beschreibung“ und „Bearbeiten“ nicht mehr ganz sichtbar war.
- **Nicht geprüft:** echte Sprache und echte Anbieter. Erkennung und Bereinigung kamen im Desktop-E2E vom Ersatzserver, im Android-E2E wurde nur gestartet und abgebrochen.
- **Prüfstand:** `pnpm lint`, `pnpm typecheck` und `pnpm test` grün.

## Geteilte Listen (30.12.2026)

PLAN1 4.15; Entscheidungen in `.fragen/2026-12-30-1313-geteilte-einkaufsliste.md`. Link einer share-list-Liste einfügen und live mit dem Web abhaken (AK-59).

- **Kern:** `packages/app/test/sharedList.test.ts` prüft Einfügen, Bearbeiten, Livestrom, Rückgängig, Offline mit Neustart, Verbindungsabbruch, gleichzeitige Änderungen, byte-gleiche Dateien auf zwei Geräten und die Obergrenze. `pnpm test` grün: 54 Dateien, 5765 Tests.
- **Zugriffsregeln:** Die Schreibweise der App (ein `PATCH` mit mehreren Pfaden) lief im Firebase-Emulator gegen die echten `database.rules.json` der Webseite; Haken an gelöschten Einträgen lehnen die Regeln wie erwartet ab. Die echte Datenbank wurde nur gelesen, mit einer nicht vergebenen Nummer.
- **Desktop-E2E:** `e2e/shared.spec.ts` (2 Tests) gegen `tools/share-server.mjs` grün, dazu die Tests zu Listen, Seitenleiste und „Checkliste einfügen“ (4 Tests), weil Zeile und Dialog jetzt gemeinsam genutzt werden. Übrige Desktop-Tests nicht wiederholt.
- **Android-E2E (Emulator `Markdoist_API_36`, Release-Build x86_64):** `e2e/shared.sh` grün. Zusätzlich von Hand gesteuert: ohne Netz abhaken, App beenden, mit Netz starten; der Haken kam im Web an.
  - Der Lauf braucht einen eigenen Build: `EXPO_PUBLIC_SHARE_BASE_URL=http://localhost:9077` beim Gradle-Aufruf und vorübergehend `android:usesCleartextTraffic="true"` in `android/app/src/main/AndroidManifest.xml` (Ordner ist nicht versioniert). Darum gehört der Flow nicht zu `run.sh`.
- **Nicht geprüft:** Schreiben in die echte Datenbank aus der App; „Checkliste einfügen“ in eine geteilte Liste (gleicher Code wie bei Listen, anderes Ziel); Teilen-Blatt und Browser am Handy.
