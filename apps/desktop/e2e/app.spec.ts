// Desktop-E2E (M4): echte Electron-App gegen einen temporären Aufgabenordner, Testuhr 12.10.2026.
import { _electron as electron, expect, test, type ElectronApplication, type Page } from "@playwright/test";
import { mkdtemp, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";

const appDir = join(__dirname, "..");
// Fenster bleiben verborgen; MARKDOIST_E2E_SHOW=1 zeigt sie zum Zuschauen.
const hide = process.env.MARKDOIST_E2E_SHOW ? {} : { MARKDOIST_TEST_HIDDEN: "1" };
let base: string;
let folder: string;
let app: ElectronApplication;
let page: Page;

const fm = (lines: string[], body = "") => `---\n${lines.join("\n")}\n---\n${body}`;

async function seed() {
  await writeFile(
    join(folder, "Zahnarzt.md"),
    fm(["id: 01K7C9V3QH2T8M4N6P0R5S1W9X", "format_version: 1", "title: Zahnarzttermin vereinbaren", "status: open", "priority: none", "inbox: true", "due: 2026-10-12", "dateCreated: 2026-10-10T08:00:00+02:00", "dateModified: 2026-10-10T08:00:00+02:00"], "Praxis anrufen.\n"),
  );
  await writeFile(
    join(folder, "Bettwäsche.md"),
    fm(["id: 01K6B2N8R4T6V8X0Z2C4E6G8J0", "format_version: 1", "title: Bettwäsche wechseln", "status: open", "priority: low", "inbox: false", "scheduled: 2026-10-12", "dateCreated: 2026-10-01T08:00:00+02:00"], "- [x] Bezüge\n- [ ] Laken\n"),
  );
  await writeFile(
    join(folder, "Wochenrückblick.md"),
    fm([
      "id: 01K69X4D2M7Q0B5T8V3W6Y1Z4C",
      "format_version: 1",
      "title: Wochenrückblick",
      "status: open",
      "priority: normal",
      "inbox: false",
      "due: 2026-10-12",
      "recurrence: FREQ=WEEKLY;BYDAY=MO",
      "recurrence_revision: 01K69X4D2M7Q0B5T8V3W6Y1Z4D",
      "recurrence_start: 2026-10-05",
      "recurrence_anchor: calendar",
      "recurrence_field: due",
      "recurrence_instance: 2026-10-12",
      "complete_instances: [2026-10-05]",
    ]),
  );
  await writeFile(
    join(folder, "Packliste.md"),
    fm(["id: 01K7LISTE0000000000000000P", "format_version: 1", "title: Packliste Urlaub", "kind: list", "status: open", "inbox: false", "dateModified: 2026-10-11T08:00:00+02:00"], "- [ ] Zahnbürste\n- [x] Pass\n- [ ] Ladekabel\n"),
  );
  await writeFile(join(folder, "Kaputt.md"), "---\ntitle: [\n---\n");
  await writeFile(join(folder, "Notiz ohne Frontmatter.md"), "# Nur Text\n");
  await mkdir(join(folder, "Unterordner"));
  await writeFile(join(folder, "Unterordner", "Versteckt.md"), fm(["title: Unterordneraufgabe"]));
}

test.beforeEach(async () => {
  base = await mkdtemp(join(tmpdir(), "markdoist-e2e-"));
  folder = join(base, "Aufgaben");
  await mkdir(folder);
  await seed();
  app = await electron.launch({
    args: [join(appDir, "out/main/index.js")],
    env: {
      ...process.env,
      ...hide,
      MARKDOIST_FOLDER: folder,
      MARKDOIST_DATA_DIR: join(base, "data"),
      MARKDOIST_TEST_NOW: "2026-10-12T10:00",
      MARKDOIST_TEST_TZ: "Europe/Berlin",
    },
  });
  page = await app.firstWindow();
  await page.getByTestId("list").waitFor();
  await expect(page.getByText(/wird geprüft/)).toHaveCount(0);
});

test.afterEach(async () => {
  await app.close();
  await rm(base, { recursive: true, force: true });
});

const row = (title: string) => page.locator(`[data-testid=task-row][data-title="${title}"]`);
const file = (name: string) => readFile(join(folder, name), "utf8");

test("Heute zeigt Fällig und Geplant; Unterordner wird nicht eingelesen (AK-28)", async () => {
  await expect(page.getByTestId("section-0")).toContainText("Zahnarzttermin vereinbaren");
  await expect(page.getByTestId("section-0")).toContainText("Wochenrückblick");
  await expect(page.getByTestId("section-1")).toContainText("Bettwäsche wechseln");
  await page.getByTestId("search").fill("Unterordneraufgabe");
  await expect(page.getByText("Keine Treffer.")).toBeVisible();
});

test("Erfassung aus Heute landet im Eingang ohne Termin (AK-01)", async () => {
  await page.keyboard.press("n");
  // Lange Titel brechen um und bleiben ganz sichtbar; eingefügte Zeilenumbrüche werden zu Leerzeichen, Enter erfasst.
  const title = page.getByTestId("capture-title");
  const oneLine = (await title.boundingBox())!.height;
  await title.fill("Sehr lange Aufgabe ".repeat(12));
  expect((await title.boundingBox())!.height).toBeGreaterThan(oneLine * 1.5);
  await title.fill("Steuer: Belege\nsammeln?");
  await expect(title).toHaveValue("Steuer: Belege sammeln?");
  await title.press("Enter");
  // Neuanlage landet im Verlauf, nicht in einer Meldung (4.4).
  await expect.poll(() => file("Steuer Belege sammeln.md").catch(() => "")).toContain("inbox: true");
  await expect(page.getByTestId("toast")).toHaveCount(0);
  const text = await file("Steuer Belege sammeln.md");
  expect(text).toContain("inbox: true");
  expect(text).toContain("title: \"Steuer: Belege sammeln?\"");
  expect(text).not.toMatch(/^due:|^scheduled:/m);
  await expect(row("Steuer: Belege sammeln?")).toHaveCount(0); // nicht in Heute
  await page.getByTestId("nav-inbox").click();
  await expect(row("Steuer: Belege sammeln?")).toBeVisible();
});

test("Frist setzen: Heute und Geplant statt Eingang, inbox bleibt (AK-02)", async () => {
  await page.getByTestId("capture-button").click();
  await page.getByTestId("capture-title").fill("Neue Frist");
  await page.getByTestId("capture-edit").click();
  await page.getByTestId("field-due").fill("2026-10-12");
  await expect(row("Neue Frist")).toBeVisible();
  // Das Kopier-Icon gibt es nur bei Programmier-Einträgen (4.8).
  await expect(page.getByTestId("copy-item")).toHaveCount(0);
  const text = await file("Neue Frist.md");
  expect(text).toContain("due: 2026-10-12");
  expect(text).toContain("inbox: true");
  // Erstes Escape verlässt das Datumsfeld, zweites schließt das Detail.
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("detail")).toHaveCount(0);
  await page.getByTestId("nav-inbox").click();
  await expect(row("Neue Frist")).toHaveCount(0);
  await page.getByTestId("nav-planned").click();
  await expect(page.locator(".section", { hasText: "Heute" }).first()).toBeVisible();
  await expect(row("Neue Frist")).toBeVisible();
  await page.getByTestId("nav-today").click();
  await expect(row("Neue Frist")).toBeVisible();
});

test("Termin im Titel erkennen: „heute“, „jeden Tag“, abwählen (4.14, AK-58)", async () => {
  const title = page.getByTestId("capture-title");
  const chip = page.getByTestId("capture-date");
  await page.keyboard.press("n");
  await title.fill("heute Müll rausbringen");
  await expect(chip).toHaveText(/Heute/);
  // Das erkannte Wort ist im Titelfeld hinterlegt, deckungsgleich mit dem Feld.
  const mark = page.getByTestId("capture-mark");
  await expect(mark).toHaveText("heute");
  const [m, f] = [(await mark.boundingBox())!, (await title.boundingBox())!];
  expect(Math.abs(m.x - f.x)).toBeLessThan(1);
  expect(m.width).toBeLessThan(f.width / 2);
  await title.press("Enter");
  await expect(row("Müll rausbringen")).toBeVisible(); // steht in Heute
  await expect.poll(() => file("Müll rausbringen.md").catch(() => "")).toMatch(/^due: 2026-10-12$/m);
  expect(await file("Müll rausbringen.md")).toContain("inbox: true");

  await page.keyboard.press("n");
  await title.fill("Tabletten nehmen jeden Tag");
  await expect(chip).toHaveText(/täglich/);
  await title.press("Enter");
  await expect(row("Tabletten nehmen")).toBeVisible();
  await expect.poll(() => file("Tabletten nehmen.md").catch(() => "")).toMatch(/^recurrence: FREQ=DAILY$/m);
  expect(await file("Tabletten nehmen.md")).toMatch(/^due: 2026-10-12$/m);

  // Abgewählt bleibt das Wort im Titel und die Aufgabe ohne Termin.
  await page.keyboard.press("n");
  await title.fill("Heute Show sehen");
  await page.getByTestId("capture-date-dismiss").click();
  await expect(chip).toHaveCount(0);
  await expect(page.getByTestId("capture-mark")).toHaveCount(0);
  await expect(title).toBeFocused();
  await title.press("Enter");
  await expect.poll(() => file("Heute Show sehen.md").catch(() => "")).toContain("title: Heute Show sehen");
  expect(await file("Heute Show sehen.md")).not.toMatch(/^due:/m);
});

test("Erledigen per Leertaste und Aufgaben-Undo stellt exakt wieder her", async () => {
  const before = await file("Zahnarzt.md");
  await row("Zahnarzttermin vereinbaren").click();
  await page.keyboard.press(" ");
  await expect.poll(() => file("Zahnarzt.md")).toContain("status: done");
  await page.keyboard.press("Control+z");
  await expect.poll(() => file("Zahnarzt.md")).toBe(before);
});

test("Abhaken per Klick: Haken sofort, Zeile blendet aus, Rückgängig über den Verlauf", async () => {
  const r = row("Zahnarzttermin vereinbaren");
  const check = r.getByRole("checkbox");
  await check.click();
  await expect(check).toHaveAttribute("aria-checked", "true");
  await expect(r).toHaveCount(0);
  await expect.poll(() => file("Zahnarzt.md")).toContain("status: done");
  await expect(page.getByTestId("toast")).toHaveCount(0);
  await page.getByTestId("nav-history").click();
  const h = page.locator('[data-testid=history-row][data-title="Zahnarzttermin vereinbaren"]');
  await expect(h).toContainText("Erledigt");
  await h.getByTestId("history-undo").click();
  await expect(h).toContainText("Zurückgenommen");
  await expect(h.getByTestId("history-undo")).toHaveCount(0);
  await page.getByTestId("nav-today").click();
  await expect(row("Zahnarzttermin vereinbaren")).toBeVisible();
  await expect(row("Zahnarzttermin vereinbaren").getByRole("checkbox")).toHaveAttribute("aria-checked", "false");
});

test("Haken trifft auch knapp neben dem Kreis, der Titel daneben wählt nur aus", async () => {
  const r = row("Zahnarzttermin vereinbaren");
  const check = r.getByRole("checkbox");
  // Titelbeginn: Klick dort öffnet nur das Detail, hakt nicht ab.
  await r.locator(".title").click({ position: { x: 2, y: 10 } });
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(check).toHaveAttribute("aria-checked", "false");
  const box = (await check.boundingBox())!;
  // 5 px links unterhalb des Kreises liegt noch in der unsichtbaren Klickfläche.
  await page.mouse.click(box.x - 5, box.y + box.height + 5);
  await expect.poll(() => file("Zahnarzt.md")).toContain("status: done");
});

test("Priorität ändert nur priority und dateModified (AK-07)", async () => {
  const before = await file("Zahnarzt.md");
  await row("Zahnarzttermin vereinbaren").click();
  await page.getByTestId("field-priority").selectOption("high");
  await expect.poll(() => file("Zahnarzt.md")).toContain("priority: high");
  const after = await file("Zahnarzt.md");
  const strip = (s: string) => s.replace(/priority: \w+\n/, "").replace(/dateModified: .*\n/, "");
  expect(strip(after)).toBe(strip(before));
});

test("Tastenbefehle wirken nicht im Eingabefeld (AK-43)", async () => {
  const before = await file("Zahnarzt.md");
  await row("Zahnarzttermin vereinbaren").click();
  await page.getByTestId("field-title").click();
  await page.keyboard.press("End");
  await page.keyboard.type(" e d");
  // Escape verwirft die Eingabe im Titel.
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("field-title")).toHaveValue("Zahnarzttermin vereinbaren");
  await page.waitForTimeout(300);
  expect(await file("Zahnarzt.md")).toBe(before);
});

test("Suche ignoriert Umlaute (AK-25)", async () => {
  await page.getByTestId("search").fill("bettwasche");
  await expect(row("Bettwäsche wechseln")).toBeVisible();
  await page.getByTestId("search").fill("PRAXIS");
  await expect(row("Zahnarzttermin vereinbaren")).toBeVisible();
});

test("Serie: Vorkommen erledigen schreibt nächsten Termin", async () => {
  await row("Wochenrückblick").click();
  await page.getByTestId("series-complete").click();
  await expect.poll(() => file("Wochenrückblick.md")).toContain("due: 2026-10-19");
  const t = await file("Wochenrückblick.md");
  expect(t).toContain("  - 2026-10-12");
  expect(t).toContain("inbox: false");
});

test("Wiederholung anlegen: wöchentlich 5-mal mit Vorschau", async () => {
  await row("Zahnarzttermin vereinbaren").click();
  await page.getByTestId("edit-recurrence").click();
  await page.getByTestId("rec-end").selectOption("count");
  await page.getByTestId("rec-count").fill("5");
  await expect(page.getByTestId("rec-preview")).toContainText("wöchentlich am Mo, 5-mal");
  await expect(page.getByTestId("rec-preview")).toContainText("Mo 09.11.2026");
  await page.getByTestId("rec-save").click();
  await expect.poll(() => file("Zahnarzt.md")).toContain("recurrence: FREQ=WEEKLY;BYDAY=MO;COUNT=5");
});

test("Probleme: ungültige Datei und Übernahme ohne Frontmatter (AK-09)", async () => {
  await page.getByTestId("nav-problems").click();
  await expect(page.getByTestId("problem-file")).toHaveCount(2);
  const before = await file("Kaputt.md");
  await page.getByRole("button", { name: "Als Aufgabe übernehmen" }).click();
  await expect.poll(() => file("Notiz ohne Frontmatter.md")).toContain("title: Notiz ohne Frontmatter");
  expect(await file("Notiz ohne Frontmatter.md")).toMatch(/---\n# Nur Text\n$/);
  expect(await file("Kaputt.md")).toBe(before);
});

test("Löschen und Wiederherstellen (AK-24)", async () => {
  const before = await file("Zahnarzt.md");
  await row("Zahnarzttermin vereinbaren").click();
  await page.keyboard.press("Delete");
  await expect.poll(async () => (await readdir(folder)).includes("Zahnarzt.md")).toBe(false);
  expect(await readFile(join(folder, ".todo-trash", "Zahnarzt.md"), "utf8")).toBe(before);
  await page.getByTestId("nav-trash").click();
  await page.getByRole("button", { name: "Wiederherstellen" }).click();
  await expect.poll(() => file("Zahnarzt.md")).toBe(before);
});

test("Notiz bearbeiten: Autosave und Checkbox in der Vorschau", async () => {
  await page.getByTestId("nav-all").click();
  await row("Bettwäsche wechseln").click();
  await page.getByTestId("tab-preview").click();
  await page.locator(".md-check").nth(1).click();
  await expect.poll(() => file("Bettwäsche.md")).toContain("- [x] Laken");
  await page.getByRole("tab", { name: "Bearbeiten" }).click();
  await page.locator(".cm-content").click();
  await page.keyboard.press("Control+End");
  await page.keyboard.type("Neue Zeile");
  await expect(page.getByTestId("save-state")).toHaveText("Gespeichert", { timeout: 5000 });
  expect(await file("Bettwäsche.md")).toContain("Neue Zeile");
  // Kästchen direkt im Editor: ein Klick schreibt sofort, ohne Umweg über die Vorschau.
  const box = page.locator(".cm-check").nth(1);
  await expect(box).toHaveAttribute("aria-checked", "true");
  await box.click();
  await expect(box).toHaveAttribute("aria-checked", "false");
  await expect.poll(() => file("Bettwäsche.md")).toContain("- [x] Bezüge\n- [ ] Laken\nNeue Zeile");
});

test("Detail: Höhe folgt dem Inhalt, langer Titel bricht um, Menü ragt hinaus (4.5)", async () => {
  await row("Zahnarzttermin vereinbaren").click();
  const detail = page.getByTestId("detail");
  const title = page.getByTestId("field-title");
  const low = (await detail.boundingBox())!.height;
  expect(low).toBeLessThan(450);
  const oneLine = (await title.boundingBox())!.height;
  await title.fill("Sehr langer Titel ".repeat(10).trim());
  expect((await title.boundingBox())!.height).toBeGreaterThan(oneLine * 1.5);
  await title.press("Enter");
  await expect.poll(() => file("Zahnarzt.md")).toContain("Sehr langer Titel Sehr langer Titel");
  await page.keyboard.press("Escape");
  await expect(detail).toHaveCount(0);
  await row("Wochenrückblick").click();
  await page.getByTestId("series-menu").click();
  // Der letzte Eintrag liegt unterhalb des Dialogs und bleibt trotzdem bedienbar.
  await page.getByTestId("series-remove").click({ trial: true });
});

test("Schnell hintereinander abhaken: erste Zeile taucht nicht wieder auf (4.5)", async () => {
  // Größte Höhe der ersten Zeile, nachdem sie einmal eingeklappt war
  await row("Zahnarzttermin vereinbaren").evaluate((el) => {
    const w = window as unknown as { back: number };
    w.back = 0;
    let shut = false;
    const t = setInterval(() => {
      const h = el.isConnected ? (el as HTMLElement).offsetHeight : 0;
      if (h === 0) shut = true;
      else if (shut) w.back = Math.max(w.back, h);
    }, 5);
    setTimeout(() => clearInterval(t), 4000);
  });
  await row("Zahnarzttermin vereinbaren").getByRole("checkbox").click();
  await page.waitForTimeout(350);
  await row("Bettwäsche wechseln").getByRole("checkbox").click();
  await expect(row("Bettwäsche wechseln")).toHaveCount(0);
  await expect(row("Zahnarzttermin vereinbaren")).toHaveCount(0);
  expect(await page.evaluate(() => (window as unknown as { back: number }).back)).toBe(0);
});

test("Konfliktkopie: Variante behalten (AK-33)", async () => {
  const orig = await file("Zahnarzt.md");
  await writeFile(join(folder, "Zahnarzt.sync-conflict-20261012-101010-ABCDEFG.md"), orig.replace("priority: none", "priority: high"));
  await page.getByTestId("rescan").click();
  await page.getByTestId("nav-problems").click();
  await page.getByTestId("open-conflict").click();
  await page.getByTestId("keep-variant").first().click();
  await expect.poll(async () => (await readdir(folder)).filter((n) => n.startsWith("Zahnarzt"))).toEqual(["Zahnarzt.md"]);
  expect(await file("Zahnarzt.md")).toBe(orig);
  expect((await readdir(join(folder, ".todo-trash"))).length).toBe(1);
});

test("Externe Änderung wird per Watcher erkannt (7.1)", async () => {
  await writeFile(join(folder, "Extern.md"), fm(["id: 01K7C9V3QH2T8M4N6P0R5S1EXT", "title: Extern angelegt", "status: open", "inbox: true"]));
  await page.getByTestId("nav-inbox").click();
  await expect(row("Extern angelegt")).toBeVisible({ timeout: 5000 });
});

test("Zeile: Frist mit „bis“ und Farbe, Planungsdatum grau als „ab …“ nur ohne Frist (4.2)", async () => {
  await writeFile(
    join(folder, "Papiermüll.md"),
    fm(["id: 01K7C9V3QH2T8M4N6P0R5S1PAP", "format_version: 1", "title: Papiermüll", "status: open", "inbox: false", "scheduled: 2026-10-12", "due: 2026-10-22"]),
  );
  const paper = row("Papiermüll");
  await expect(paper).toBeVisible({ timeout: 5000 });
  await expect(page.getByTestId("section-1")).toContainText("Papiermüll");
  await expect(paper.locator(".date").first()).toHaveText("bis 22. Okt (10d)");
  // Mit Frist steht das Planungsdatum nicht in der Zeile, nur im Detail.
  await expect(paper.locator(".date.sched")).toHaveCount(0);
  // Ohne Frist steht es grau als „ab …“, ohne Farbstufe.
  const sheets = row("Bettwäsche wechseln").locator(".date.sched");
  await expect(sheets).toHaveText("ab heute");
  await expect(sheets).not.toHaveClass(/tone-/);
  // Unter „Fällig“ steht die heutige Frist unverändert als „Heute“.
  await expect(row("Zahnarzttermin vereinbaren").locator(".date").first()).toHaveText("Heute");
  if (process.env.MARKDOIST_E2E_SHOT) await page.screenshot({ path: process.env.MARKDOIST_E2E_SHOT });
});

test("Externer Body + lokale Priorität bleiben beide erhalten (AK-10)", async () => {
  await row("Zahnarzttermin vereinbaren").click();
  const orig = await file("Zahnarzt.md");
  // Externe Änderung am Body, ohne dass die App sie vorher eingelesen haben muss.
  await writeFile(join(folder, "Zahnarzt.md"), orig.replace("Praxis anrufen.", "Praxis anrufen – extern ergänzt."));
  await page.getByTestId("field-priority").selectOption("high");
  await expect.poll(() => file("Zahnarzt.md")).toContain("priority: high");
  expect(await file("Zahnarzt.md")).toContain("extern ergänzt");
});

test("Gleiche Frist extern und lokal geändert → Konflikt, nichts überschrieben (AK-10)", async () => {
  await row("Zahnarzttermin vereinbaren").click();
  const orig = await file("Zahnarzt.md");
  const ext = orig.replace("due: 2026-10-12", "due: 2026-10-19");
  await writeFile(join(folder, "Zahnarzt.md"), ext);
  await page.getByTestId("field-due").fill("2026-10-16");
  await expect(page.getByTestId("toast")).toContainText(/geändert|Konflikt/);
  expect(await file("Zahnarzt.md")).toBe(ext);
});

test("Dialoge: Fokus beim Öffnen, Escape schließt, keine Aufgabenkürzel im Dialog (4.5)", async () => {
  await row("Zahnarzttermin vereinbaren").click();
  await page.getByTestId("edit-recurrence").click();
  await expect(page.getByTestId("recurrence-editor")).toBeVisible();
  const focused = await page.evaluate(() => document.activeElement?.closest("[data-testid=recurrence-editor]") !== null);
  expect(focused).toBe(true);
  const before = await file("Zahnarzt.md");
  await page.keyboard.press("n");
  await expect(page.getByTestId("capture")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("recurrence-editor")).toHaveCount(0);
  expect(await file("Zahnarzt.md")).toBe(before);
});

test("Prozessabbruch beim Schreiben: alte Fassung bleibt, Wiederherstellung angeboten (AK-22, M7)", async () => {
  const before = await file("Zahnarzt.md");
  await app.close();
  const env = { ...process.env, ...hide, MARKDOIST_FOLDER: folder, MARKDOIST_DATA_DIR: join(base, "data"), MARKDOIST_TEST_NOW: "2026-10-12T10:00" };
  const crashing = await electron.launch({ args: [join(appDir, "out/main/index.js")], env: { ...env, MARKDOIST_TEST_CRASH: "write:before-rename" } });
  const p1 = await crashing.firstWindow();
  await p1.getByTestId("list").waitFor();
  await p1.locator('[data-testid=task-row][data-title="Zahnarzttermin vereinbaren"]').click();
  const exited = new Promise((r) => crashing.process().on("exit", r));
  await p1.getByTestId("field-priority").selectOption("high");
  await exited;
  expect(await file("Zahnarzt.md")).toBe(before);
  // Neustart ohne Haken: Wiederherstellungsfall unter Probleme, Datei unverändert, keine Temp-Reste.
  app = await electron.launch({ args: [join(appDir, "out/main/index.js")], env });
  page = await app.firstWindow();
  await page.getByTestId("list").waitFor();
  await page.getByTestId("nav-problems").click();
  await expect(page.getByText(/Änderung wurde nicht gespeichert/)).toBeVisible();
  expect(await file("Zahnarzt.md")).toBe(before);
  expect((await readdir(folder)).filter((n) => n.endsWith(".todo-tmp"))).toEqual([]);
});

test("Textkonflikt: externe Änderung während der Eingabe, „Meine Version“ (7.3)", async () => {
  await row("Zahnarzttermin vereinbaren").click();
  await page.locator(".cm-content").click();
  await page.keyboard.press("Control+End");
  await page.keyboard.type(" Mein Zusatz");
  const orig = await file("Zahnarzt.md");
  await writeFile(join(folder, "Zahnarzt.md"), orig.replace("Praxis anrufen.", "Praxis per Mail kontaktieren."));
  await expect(page.getByTestId("draft-conflict")).toBeVisible({ timeout: 6000 });
  await page.getByTestId("resolve-mine").click();
  await expect.poll(() => file("Zahnarzt.md")).toContain("Mein Zusatz");
});

test("Sortierung wählbar und Zeitraum-Filter (4.3)", async () => {
  await page.getByTestId("nav-all").click();
  await page.getByTestId("filter-toggle").click();
  await page.getByTestId("sort-title").click();
  const titles = await page.locator("[data-testid=task-row]").evaluateAll((els) => els.map((e) => e.getAttribute("data-title")));
  expect(titles).toEqual([...titles].sort((a, b) => a!.localeCompare(b!, "de")));
  await page.getByTestId("filter-due-range").click();
  await page.getByLabel("von").first().fill("2026-10-12");
  await page.getByLabel("bis").first().fill("2026-10-12");
  await expect(page.locator("[data-testid=task-row]")).toHaveCount(2); // Zahnarzt und Wochenrückblick
});

test("Ausnahme: künftigen Termin überspringen (5.4)", async () => {
  await row("Wochenrückblick").click();
  await page.getByTestId("exception-2026-10-19").click();
  await expect(page.getByTestId("exception-2026-10-19")).toBeChecked();
  await expect.poll(() => file("Wochenrückblick.md")).toContain("skipped_instances:\n  - 2026-10-19");
  await page.getByTestId("series-complete").click();
  await expect.poll(() => file("Wochenrückblick.md")).toContain("due: 2026-10-26");
});

test("Vorschau vor dem Erledigen nennt Folgetermin und übergangene Ausnahme (5.2, 5.4)", async () => {
  await row("Wochenrückblick").click();
  await expect(page.getByTestId("complete-preview")).toContainText("Nächstes Vorkommen: Mo, 19.10.2026");
  await page.getByTestId("exception-2026-10-19").click();
  await expect(page.getByTestId("complete-preview")).toContainText("Nächstes Vorkommen: Mo, 26.10.2026");
  await expect(page.getByTestId("complete-preview")).toContainText("19.10.2026 ist als Ausnahme übersprungen");
  // weiter entfernter Termin über das Datumsfeld im Serien-Menü
  await page.getByTestId("series-menu").click();
  await page.getByTestId("exception-date").fill("2027-03-01");
  await page.getByTestId("exception-add").click();
  await expect.poll(() => file("Wochenrückblick.md")).toContain("  - 2027-03-01");
  await expect(page.getByTestId("exception-2027-03-01")).toBeChecked();
});

test("Regel ändern: Ausnahmen ausdrücklich übernehmen, Vorschau zeigt Wirkung (5.1)", async () => {
  await row("Wochenrückblick").click();
  await page.getByTestId("exception-2026-10-26").click();
  await expect.poll(() => file("Wochenrückblick.md")).toContain("  - 2026-10-26");
  await page.getByTestId("edit-recurrence").click();
  await expect(page.getByTestId("rec-effect")).toContainText("Keine Änderung");
  await page.getByTestId("rec-end").selectOption("count");
  await page.getByTestId("rec-count").fill("3");
  await expect(page.getByTestId("rec-effect")).toContainText("Neuer Abschnitt");
  await page.getByTestId("rec-carry-2026-10-26").check();
  await page.getByTestId("rec-save").click();
  await expect.poll(() => file("Wochenrückblick.md")).toContain("recurrence: FREQ=WEEKLY;BYDAY=MO;COUNT=3");
  const t = await file("Wochenrückblick.md");
  expect(t).toMatch(/\nskipped_instances:\n {2}- 2026-10-26\n/);
  expect(t).toContain("closed_reason: rule-change");
});

test("Beendete Serie: mit neuer Regel fortsetzen (5.4, AK-32)", async () => {
  await writeFile(
    join(folder, "Einmal.md"),
    fm([
      "id: 01K7EINMAL0000000000000000",
      "format_version: 1",
      "title: Einmalige Serie",
      "status: done",
      "priority: none",
      "inbox: false",
      "due: 2026-10-05",
      "completedDate: 2026-10-05T10:00:00+02:00",
      "recurrence: FREQ=WEEKLY;BYDAY=MO;COUNT=1",
      "recurrence_revision: REVEINMAL",
      "recurrence_start: 2026-10-05",
      "recurrence_anchor: calendar",
      "recurrence_field: due",
      "recurrence_instance: 2026-10-05",
      "complete_instances: [2026-10-05]",
    ]),
  );
  await page.getByTestId("rescan").click();
  await page.getByTestId("nav-done").click();
  await row("Einmalige Serie").click();
  await expect(page.getByTestId("series-reopen")).toHaveCount(0);
  await page.getByTestId("series-continue").click();
  await expect(page.getByTestId("rec-restart")).toBeChecked();
  await expect(page.getByTestId("rec-effect")).toContainText("Erster Termin: Mo, 12.10.2026");
  await page.getByTestId("rec-save").click();
  await expect.poll(() => file("Einmal.md")).toContain("status: open");
  const t = await file("Einmal.md");
  expect(t).toContain("due: 2026-10-12");
  expect(t).not.toMatch(/^recurrence_revision: REVEINMAL$/m);
  expect(t).toContain("closed_reason: rule-change");
});

test("Filter: Mehrfachauswahl Priorität (ODER) und Frist mit Offset in Ortszeit (4.3, 3.3)", async () => {
  await writeFile(
    join(folder, "Import.md"),
    fm(["id: 01K7IMPORT0000000000000000", "title: Importierte Frist", "status: open", "priority: high", "inbox: false", "due: 2026-10-14T15:00Z"]),
  );
  await page.getByTestId("rescan").click();
  await page.getByTestId("nav-all").click();
  await page.getByTestId("filter-toggle").click();
  await page.getByTestId("filter-priority-high").click();
  await page.getByTestId("filter-priority-low").click();
  const titles = await page.locator("[data-testid=task-row]").evaluateAll((els) => els.map((e) => e.getAttribute("data-title")).sort());
  expect(titles).toEqual(["Bettwäsche wechseln", "Importierte Frist"]);
  // Der aktive Filter steht als Chip über der Liste; ein Klick entfernt ihn.
  await page.keyboard.press("Escape");
  const chip = page.getByTestId("active-filter-priority");
  await expect(chip).toHaveText("Priorität: Hoch, Niedrig");
  await chip.click();
  await expect(chip).toHaveCount(0);
  await expect(row("Zahnarzttermin vereinbaren")).toBeVisible();
  await expect(page.getByTestId("filter-toggle")).toHaveText("Anzeige");
  await row("Importierte Frist").click();
  await expect(page.getByTestId("field-due")).toHaveValue("2026-10-14");
  await expect(page.getByLabel("Uhrzeit").first()).toHaveValue("17:00");
  expect(await file("Import.md")).toContain("due: 2026-10-14T15:00Z");
});

test("Papierkorb leeren ist endgültig: kein „Rückgängig“ (4.4)", async () => {
  await row("Zahnarzttermin vereinbaren").click();
  await page.getByTestId("detail-more").click();
  await page.getByTestId("delete").click();
  await page.getByTestId("nav-history").click();
  const h = page.locator('[data-testid=history-row][data-title="Zahnarzttermin vereinbaren"]');
  await expect(h.getByTestId("history-undo")).toBeVisible();
  await page.getByTestId("nav-trash").click();
  await page.getByTestId("empty-trash").click();
  await page.getByTestId("confirm-empty").click();
  await expect.poll(async () => (await readdir(join(folder, ".todo-trash"))).length).toBe(0);
  await page.getByTestId("nav-history").click();
  await expect(h).toContainText("Datei nicht mehr vorhanden");
  await expect(h.getByTestId("history-undo")).toHaveCount(0);
});

test("Menü einer anderen Aufgabe: Leertaste trifft die Menüaufgabe, nicht die Auswahl (R9)", async () => {
  await row("Zahnarzttermin vereinbaren").click();
  await page.keyboard.press("Escape"); // Detail schließen, Auswahl bleibt auf A
  await expect(row("Zahnarzttermin vereinbaren")).toHaveAttribute("aria-selected", "true");
  const other = row("Bettwäsche wechseln");
  await other.hover();
  await other.getByRole("button", { name: "Weitere Aktionen" }).click();
  const menu = page.getByRole("menu", { name: "Aufgabenaktionen" });
  await expect(menu).toBeVisible();
  // Der erste Eintrag („Erledigen“) hat den Fokus; Pfeil runter und wieder hoch prüfen die Menünavigation.
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowUp");
  expect(await page.evaluate(() => document.activeElement?.textContent)).toContain("Erledigen");
  await page.keyboard.press(" ");
  await expect.poll(() => file("Bettwäsche.md")).toContain("status: done");
  await expect(menu).toHaveCount(0);
  expect(await file("Zahnarzt.md")).toContain("status: open");
});

test("Listen: anlegen, Einträge hinzufügen, abhaken, Abgehakte entfernen (4.6)", async () => {
  await page.getByTestId("nav-lists").click();
  await page.getByTestId("new-list").click();
  await page.getByTestId("new-list-title").fill("Einkauf Samstag");
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("list-title")).toHaveText("Einkauf Samstag");
  const add = page.getByTestId("add-item");
  await expect(add).toBeFocused();
  await add.fill("Milch");
  await add.press("Enter");
  await expect(page.locator('[data-testid="item-row"][data-text="Milch"]')).toBeVisible();
  await add.fill("Brot");
  await add.press("Enter");
  await expect.poll(() => file("Einkauf Samstag.md")).toMatch(/kind: list\n[\s\S]*---\n- \[ \] Milch\n- \[ \] Brot\n$/);
  await page.locator('[data-testid="item-row"][data-text="Milch"]').getByTestId("item-check").click();
  await expect.poll(() => file("Einkauf Samstag.md")).toContain("- [x] Milch\n- [ ] Brot\n");
  await expect(page.getByTestId("checked-toggle")).toContainText("1");
  await page.getByTestId("list-menu").click();
  await page.getByTestId("remove-checked").click();
  await expect.poll(() => file("Einkauf Samstag.md")).not.toContain("Milch");
  // Listen erscheinen nicht zwischen den Aufgaben
  await page.getByTestId("nav-all").click();
  await expect(row("Einkauf Samstag")).toHaveCount(0);
  await expect(row("Packliste Urlaub")).toHaveCount(0);
});

test("Seitenleiste: Bereiche aufklappen, Liste direkt öffnen, neue Liste über + (4.5)", async () => {
  const kid = page.getByTestId("nav-lists-item");
  await expect(kid).toHaveCount(1);
  await expect(kid).toContainText("Packliste Urlaub");
  await expect(kid).toContainText("2");
  await kid.click();
  await expect(page.getByTestId("list-title")).toHaveText("Packliste Urlaub");
  await expect(kid).toHaveAttribute("aria-current", "page");
  await expect(page.getByTestId("nav-lists")).not.toHaveAttribute("aria-current", "page");
  // Zuklappen: der Bereich trägt die Markierung und zeigt die Zahl der Listen.
  await page.getByTestId("nav-lists-toggle").click();
  await expect(kid).toHaveCount(0);
  await expect(page.getByTestId("nav-lists")).toHaveAttribute("aria-current", "page");
  await expect(page.getByTestId("nav-lists")).toContainText("1");
  await page.getByTestId("nav-lists-toggle").click();
  await expect(kid).toHaveCount(1);
  // Abschnitt „Archiv“ zuklappen und wieder auf
  await page.getByTestId("side-archive").click();
  await expect(page.getByTestId("nav-trash")).toHaveCount(0);
  await page.getByTestId("side-archive").click();
  await expect(page.getByTestId("nav-trash")).toBeVisible();
  // „+“ öffnet die Übersicht mit dem Eingabefeld
  await page.getByTestId("nav-lists").hover();
  await page.getByTestId("nav-lists-add").click();
  await expect(page.getByTestId("new-list-title")).toBeFocused();
  await page.keyboard.type("Baumarkt");
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("list-title")).toHaveText("Baumarkt");
  await expect(kid).toHaveCount(2);
  await expect(kid.first()).toContainText("Baumarkt");
  await expect(kid.first()).toHaveAttribute("aria-current", "page");
});

test("Listen: nach offenen Einträgen sortieren, Richtung umschalten, filtern (4.6)", async () => {
  await writeFile(
    join(folder, "Baumarkt.md"),
    fm(["id: 01K7LISTE0000000000000000B", "title: Baumarkt", "kind: list", "status: open", "inbox: false", "dateModified: 2026-10-10T08:00:00+02:00"], "- [ ] Schrauben\n- [x] Dübel\n"),
  );
  await writeFile(
    join(folder, "Geschenke.md"),
    fm(["id: 01K7LISTE0000000000000000G", "title: Geschenke", "kind: list", "status: open", "inbox: false", "dateModified: 2026-10-09T08:00:00+02:00"], "- [x] Buch\n- [x] Schal\n"),
  );
  await page.getByTestId("rescan").click();
  await page.getByTestId("nav-lists").click();
  const titles = () => page.locator('[data-testid="list-row"]').evaluateAll((els) => els.map((e) => e.getAttribute("data-title")));
  await expect.poll(titles).toEqual(["Packliste Urlaub", "Baumarkt", "Geschenke"]);
  await page.getByTestId("filter-toggle").click();
  await page.getByTestId("list-sort-open").click();
  await expect(page.getByTestId("list-sort-dir-desc")).toHaveAttribute("aria-pressed", "true");
  await expect.poll(titles).toEqual(["Packliste Urlaub", "Baumarkt", "Geschenke"]);
  await page.getByTestId("list-sort-dir-asc").click();
  await expect.poll(titles).toEqual(["Geschenke", "Baumarkt", "Packliste Urlaub"]);
  await page.getByTestId("list-filter-open").click();
  await expect.poll(titles).toEqual(["Baumarkt", "Packliste Urlaub"]);
  await expect(page.locator(".page-count").first()).toContainText("2 Listen");
  await expect(page.getByTestId("filter-toggle")).toContainText("Anzeige: 3");
  // Einstellung bleibt nach Öffnen und Schließen einer Liste
  await page.keyboard.press("Escape");
  await page.locator('[data-testid="list-row"][data-title="Baumarkt"]').click();
  await expect(page.getByTestId("list-title")).toHaveText("Baumarkt");
  // Erstes Escape verlässt das fokussierte Eingabefeld, zweites führt zur Übersicht.
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await expect.poll(titles).toEqual(["Baumarkt", "Packliste Urlaub"]);
  await page.getByTestId("filter-toggle").click();
  await page.getByTestId("list-filter-none-open").click();
  await expect.poll(titles).toEqual(["Geschenke"]);
  await page.getByTestId("list-options-reset").click();
  await expect.poll(titles).toEqual(["Packliste Urlaub", "Baumarkt", "Geschenke"]);
});

test("Listen: Reihenfolge ziehen, Haken zurücksetzen, Text ändern, Suche öffnet Liste (4.6)", async () => {
  await page.getByTestId("search").fill("packliste");
  await page.locator('[data-testid="list-row"][data-title="Packliste Urlaub"]').click();
  await expect(page.getByTestId("list-title")).toHaveText("Packliste Urlaub");
  const item = (t: string) => page.locator(`[data-testid="item-row"][data-text="${t}"]`);
  await item("Ladekabel").dragTo(item("Zahnbürste"));
  await expect.poll(() => file("Packliste.md")).toMatch(/---\n- \[ \] Ladekabel\n- \[ \] Zahnbürste\n- \[x\] Pass\n$/);
  await page.getByTestId("list-menu").click();
  await page.getByTestId("reset-items").click();
  await expect.poll(() => file("Packliste.md")).toContain("- [ ] Pass\n");
  await item("Pass").locator(".title").click();
  await page.getByTestId("item-input").fill("Reisepass");
  await page.keyboard.press("Enter");
  await expect.poll(() => file("Packliste.md")).toContain("- [ ] Reisepass\n");
  await page.keyboard.press("Escape");
  await expect(page.locator('[data-testid="list-row"][data-title="Packliste Urlaub"]')).toContainText("0/3");
});

test("Listen: X zum Löschen bleibt erreichbar, wenn die Maus aus der Zeile hinüberfährt (4.6)", async () => {
  await page.getByTestId("nav-lists").click();
  await page.locator('[data-testid="list-row"][data-title="Packliste Urlaub"]').click();
  const item = page.locator('[data-testid="item-row"][data-text="Zahnbürste"]');
  const box = (await item.boundingBox())!;
  const y = box.y + box.height / 2;
  // Wie eine echte Maus: aus der Zeile über den schmalen Spalt rechts daneben bis zum X.
  const x = (await item.getByTestId("item-remove").boundingBox())!;
  for (const px of [box.x + box.width - 2, box.x + box.width + 2, x.x + x.width / 2]) await page.mouse.move(px, y);
  await expect(item.locator(".row-actions")).toHaveCSS("opacity", "1");
  await page.mouse.down();
  await page.mouse.up();
  await expect.poll(() => file("Packliste.md")).not.toContain("Zahnbürste");
  // Von unten aus dem Rand angefahren erscheint das X ebenfalls.
  const next = page.locator('[data-testid="item-row"][data-text="Ladekabel"]');
  const nx = (await next.getByTestId("item-remove").boundingBox())!;
  await page.mouse.move(nx.x + nx.width / 2, nx.y + nx.height + 40);
  await page.mouse.move(nx.x + nx.width / 2, nx.y + nx.height / 2);
  await expect(next.locator(".row-actions")).toHaveCSS("opacity", "1");
});

test("Programmieren als Board: Text ablegen, Art, Filter, Ziehen, erledigen, Liste löschen (4.8, 4.10, AK-53)", async () => {
  test.setTimeout(120_000);
  await page.keyboard.press("Control+8");
  await expect(page.getByTestId("dev-empty")).toBeVisible();
  await page.getByTestId("new-dev-list").click();
  await page.getByTestId("new-dev-list-title").fill("Markdoist");
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("dev-title")).toHaveText("Markdoist");
  // Nur Text, kein Titelfeld; Strg+Enter legt ab, Enter bricht um.
  const add = page.getByTestId("dev-add-item");
  await expect(add).toBeFocused();
  await add.fill("Absturz unter Mesa");
  await add.press("Enter");
  await add.pressSequentially("Beim Start mit Mesa 26");
  await add.press("Control+Enter");
  await expect(add).toHaveValue("");
  await add.fill("Idee: Programmieren-Bereich");
  await add.press("Control+Enter");
  const item = (t: string) => page.locator(`[data-testid="dev-item-row"][data-text="${t}"]`);
  const first = item("Absturz unter Mesa Beim Start mit Mesa 26");
  await expect(first).toBeVisible();
  await expect(first.locator(".dev-pending")).toHaveText("Titel vorläufig");
  // Der Auszug wiederholt einen vorläufigen Titel nicht.
  await expect(first.getByTestId("dev-item-note")).toHaveCount(0);
  await expect(page.getByTestId("dev-col-open").getByTestId("dev-item-row")).toHaveCount(2);
  const listId = /\nid: (\S+)\n/.exec(await file("Markdoist.md"))![1];
  const name = "Absturz unter Mesa Beim Start mit Mesa 26.md";
  await expect.poll(() => file(name)).toContain(`kind: dev-item\ndev_list: ${listId}\ntitle_pending: true\n`);
  expect(await file(name)).toMatch(/---\nAbsturz unter Mesa\nBeim Start mit Mesa 26\n$/);

  // Detail: Art wählen, Titel von Hand ändern (dann nie mehr vorläufig), kopieren.
  await first.getByTestId("dev-item-open").click();
  await expect(page.getByTestId("detail")).toBeVisible();
  await expect(page.locator(".detail-head .crumb")).toHaveText("Programmieren · Markdoist");
  await expect(page.getByTestId("field-inbox")).toHaveCount(0);
  await expect(page.getByTestId("dev-title-pending")).toBeVisible();
  await page.getByTestId("dev-type-select").selectOption("bug");
  await expect.poll(() => file(name)).toContain("dev_type: bug\n");
  await page.getByTestId("field-title").fill("Bug: Absturz unter Mesa");
  await page.getByTestId("field-title").press("Enter");
  await expect.poll(() => file(name)).toMatch(/title: "?Bug: Absturz unter Mesa"?\n/);
  expect(await file(name)).not.toContain("title_pending");
  await expect(page.getByTestId("dev-title-pending")).toHaveCount(0);
  await page.getByTestId("copy-item").click();
  await expect(page.getByTestId("toast")).toHaveText("Kopiert");
  expect(await app.evaluate(({ clipboard }) => clipboard.readText())).toBe("Bug: Absturz unter Mesa\n\nAbsturz unter Mesa\nBeim Start mit Mesa 26");
  await page.getByTestId("detail").getByRole("button", { name: "Schließen", exact: true }).click();
  const bug = item("Bug: Absturz unter Mesa");
  await expect(bug.getByTestId("dev-type")).toHaveText("Bug");

  // Filter nach Art: Einträge ohne Art nur unter „Alle“.
  await expect(page.getByTestId("dev-filter-bug")).toContainText("1");
  await page.getByTestId("dev-filter-bug").click();
  await expect(page.getByTestId("dev-item-row")).toHaveCount(1);
  await page.getByTestId("dev-filter-idea").click();
  await expect(page.getByTestId("dev-item-row")).toHaveCount(0);
  await page.getByTestId("dev-filter-all").click();
  await expect(page.getByTestId("dev-item-row")).toHaveCount(2);

  // Erster Klick: In Arbeit (halber Kreis), die Karte wandert in die mittlere Spalte.
  const check = bug.getByTestId("dev-item-check");
  await check.click();
  await expect(check).toHaveAttribute("aria-checked", "mixed");
  await expect.poll(() => file(name)).toContain("status: in-progress");
  await expect(page.getByTestId("dev-col-work").getByTestId("dev-item-row")).toHaveCount(1);
  // Der Haken öffnet kein Detail, ein Klick auf den Auszug schon (ganze Karte klickbar).
  await expect(page.getByTestId("detail")).toBeHidden();
  // Im Detail ebenfalls halb; „Nicht mehr in Arbeit“ setzt ihn zurück auf Neu.
  await bug.getByTestId("dev-item-note").click();
  await expect(page.locator(".detail .check.big")).toHaveAttribute("aria-checked", "mixed");
  await page.getByTestId("detail-more").click();
  await page.getByTestId("stop-work").click();
  await expect.poll(() => file(name)).toContain("status: open");
  await page.getByTestId("detail").getByRole("button", { name: "Schließen", exact: true }).click();
  await expect(page.getByTestId("dev-col-open").getByTestId("dev-item-row")).toHaveCount(2);

  // Ziehen nach „Erledigt“ setzt completedDate, zurück nach „Neu“ entfernt es; Rückgängig geht.
  await bug.dragTo(page.getByTestId("dev-col-done"));
  await expect.poll(() => file(name)).toContain("status: done");
  expect(await file(name)).toContain("completedDate: ");
  await expect(page.getByTestId("dev-col-count-done")).toHaveText("1");
  await bug.dragTo(page.getByTestId("dev-col-open"));
  await expect.poll(() => file(name)).toContain("status: open");
  expect(await file(name)).not.toContain("completedDate");
  // Menü der Karte: Status setzen
  await bug.getByTestId("dev-card-menu").click();
  await page.getByTestId("dev-move-work").click();
  await expect.poll(() => file(name)).toContain("status: in-progress");

  // Kreis aus „In Arbeit“ erledigt: wandert nach „Erledigt“, erscheint nirgends zwischen den Aufgaben.
  await check.click();
  await expect.poll(() => file(name)).toContain("status: done");
  await expect(page.getByTestId("dev-col-count-done")).toHaveText("1");
  await page.getByTestId("dev-menu").click();
  await page.getByTestId("dev-remove-done").click();
  await expect.poll(() => readdir(folder)).not.toContain(name);
  for (const nav of ["nav-inbox", "nav-all", "nav-done", "nav-lists"]) {
    await page.getByTestId(nav).click();
    await expect(page.getByText("Idee: Programmieren-Bereich")).toHaveCount(0);
  }

  // Suche findet Einträge und Listen.
  await page.getByTestId("search").fill("markdoist");
  await page.locator('[data-testid="dev-list-row"][data-title="Markdoist"]').click();
  await expect(page.getByTestId("dev-title")).toHaveText("Markdoist");

  // Liste löschen: Liste und Einträge in den Papierkorb.
  await page.getByTestId("dev-menu").click();
  await page.getByTestId("dev-delete-list").click();
  await page.getByTestId("dev-confirm-delete").click();
  await expect.poll(() => readdir(folder)).not.toContain("Markdoist.md");
  expect(await readdir(folder)).not.toContain("Idee Programmieren-Bereich.md");
  await expect(page.getByTestId("dev-empty")).toBeVisible();
});

test("Programmieren: Übersicht sortieren und filtern, Einträge sortieren (4.8)", async () => {
  const list = (name: string, id: string, modified: string) =>
    writeFile(join(folder, `${name}.md`), fm([`id: ${id}`, "format_version: 1", `title: ${name}`, "kind: dev-list", "status: open", "inbox: false", `dateModified: ${modified}`]));
  const entry = (name: string, devList: string, status: string, created: string) =>
    writeFile(join(folder, `${name}.md`), fm(["format_version: 1", `title: ${name}`, "kind: dev-item", `dev_list: ${devList}`, `status: ${status}`, "inbox: false", `dateCreated: ${created}`]));
  await list("App", "01K7DEV0000000000000000APP", "2026-10-11T08:00:00+02:00");
  await list("Web", "01K7DEV0000000000000000WEB", "2026-10-10T08:00:00+02:00");
  await entry("Export", "01K7DEV0000000000000000APP", "open", "2026-10-01T08:00:00+02:00");
  await entry("Absturz", "01K7DEV0000000000000000APP", "open", "2026-10-05T08:00:00+02:00");
  await entry("Login", "01K7DEV0000000000000000WEB", "done", "2026-10-02T08:00:00+02:00");
  await entry("Verwaist", "01K7DEV00000000000000GONE0", "open", "2026-10-02T08:00:00+02:00");
  await page.getByTestId("rescan").click();
  await page.getByTestId("nav-dev").click();
  const titles = () => page.locator('[data-testid="dev-list-row"]').evaluateAll((els) => els.map((e) => e.getAttribute("data-title")));
  await expect.poll(titles).toEqual(["App", "Web"]);
  await expect(page.getByTestId("dev-orphans")).toContainText("0/1");
  await page.getByTestId("filter-toggle").click();
  await page.getByTestId("list-filter-none-open").click();
  await expect.poll(titles).toEqual(["Web"]);
  await page.getByTestId("list-options-reset").click();
  await page.keyboard.press("Escape");
  await page.locator('[data-testid="dev-list-row"][data-title="App"]').click();
  const items = () => page.locator('[data-testid="dev-item-row"]').evaluateAll((els) => els.map((e) => e.getAttribute("data-text")));
  await expect.poll(items).toEqual(["Absturz", "Export"]);
  await page.getByTestId("filter-toggle").click();
  await page.getByTestId("dev-item-sort-title").click();
  await page.getByTestId("dev-item-sort-dir-desc").click();
  await expect.poll(items).toEqual(["Export", "Absturz"]);
  // Die Listen-Übersicht behält ihre eigene Wahl.
  await page.keyboard.press("Escape");
  await page.getByTestId("nav-lists").click();
  await expect(page.getByTestId("filter-toggle")).toHaveText("Anzeige");
});

/** Maustaste Zurück bzw. Vor über das DevTools-Protokoll; Playwrights Maus kennt nur links, Mitte, rechts. */
async function mouseNav(button: "back" | "forward") {
  const cdp = await page.context().newCDPSession(page);
  for (const type of ["mousePressed", "mouseReleased"] as const) await cdp.send("Input.dispatchMouseEvent", { type, x: 400, y: 300, button, clickCount: 1 });
  await cdp.detach();
}

test("Maustasten Zurück/Vor: Programmier-Liste, Listen, Detail, gelöschte Liste (4.5)", async () => {
  const list = (name: string, id: string) =>
    writeFile(join(folder, `${name}.md`), fm([`id: ${id}`, "format_version: 1", `title: ${name}`, "kind: dev-list", "status: open", "inbox: false"]));
  await list("App", "01K7DEV0000000000000000APP");
  await list("Web", "01K7DEV0000000000000000WEB");
  await writeFile(join(folder, "Export.md"), fm(["format_version: 1", "title: Export", "kind: dev-item", "dev_list: 01K7DEV0000000000000000APP", "status: open", "inbox: false"]));
  await page.getByTestId("rescan").click();
  const devRow = (t: string) => page.locator(`[data-testid="dev-list-row"][data-title="${t}"]`);

  await page.getByTestId("nav-dev").click();
  await devRow("App").click();
  await expect(page.getByTestId("dev-title")).toHaveText("App");
  await mouseNav("back");
  await expect(devRow("App")).toBeVisible();
  await mouseNav("forward");
  await expect(page.getByTestId("dev-title")).toHaveText("App");

  // Über Ansichten hinweg: Listen → Packliste, dann Schritt für Schritt zurück bis Heute.
  await page.getByTestId("nav-lists").click();
  await page.locator('[data-testid="list-row"][data-title="Packliste Urlaub"]').click();
  await expect(page.getByTestId("list-title")).toHaveText("Packliste Urlaub");
  await mouseNav("back");
  await expect(page.getByTestId("list-title")).toHaveCount(0);
  await expect(page.getByTestId("nav-lists")).toHaveAttribute("aria-current", "page");
  await mouseNav("back");
  await expect(page.getByTestId("dev-title")).toHaveText("App");
  await mouseNav("back");
  await expect(devRow("App")).toBeVisible();
  await mouseNav("back");
  await expect(page.getByTestId("nav-today")).toHaveAttribute("aria-current", "page");
  await mouseNav("back");
  await expect(page.getByTestId("nav-today")).toHaveAttribute("aria-current", "page");

  // Ein neuer Ort nach Zurück verwirft die Vor-Einträge.
  await mouseNav("forward");
  await expect(devRow("App")).toBeVisible();
  await devRow("Web").click();
  await expect(page.getByTestId("dev-title")).toHaveText("Web");
  await mouseNav("forward");
  await expect(page.getByTestId("dev-title")).toHaveText("Web");

  // Offenes Detail: Zurück schließt nur das Detail.
  await mouseNav("back");
  await devRow("App").click();
  await page.locator('[data-testid="dev-item-row"][data-text="Export"]').click();
  await expect(page.getByTestId("detail")).toBeVisible();
  await mouseNav("back");
  await expect(page.getByTestId("detail")).toHaveCount(0);
  await expect(page.getByTestId("dev-title")).toHaveText("App");

  // Gelöschte Liste wird übersprungen: aus der Übersicht führt Zurück gleich nach Heute.
  await page.getByTestId("dev-menu").click();
  await page.getByTestId("dev-delete-list").click();
  await page.getByTestId("dev-confirm-delete").click();
  await expect.poll(() => readdir(folder)).not.toContain("App.md");
  await expect(devRow("Web")).toBeVisible();
  await mouseNav("back");
  await expect(page.getByTestId("nav-today")).toHaveAttribute("aria-current", "page");
});

test("Müllabfuhr: ICS importieren, Abfuhrart öffnen, Termin überspringen, erneuter Import ändert nichts (4.7)", async () => {
  // Nachbildung der Vorlage ohne echte Adresse; der Dateidialog des Hauptprozesses liefert sie direkt.
  const ics = join(__dirname, "../../../packages/app/test/fixtures/abfuhr-2026.ics");
  await app.evaluate(({ dialog }, p) => {
    dialog.showOpenDialog = (async () => ({ canceled: false, filePaths: [p] })) as never;
  }, ics);
  await page.keyboard.press("Control+7");
  await expect(page.getByText(/Noch keine Abfuhrtermine/)).toBeVisible();
  await page.getByTestId("waste-import").click();
  await expect(page.getByTestId("waste-import-dialog")).toBeVisible();
  await expect(page.getByTestId("waste-import-effect-0")).toHaveText("neu, 5 Termine");
  await expect(page.getByTestId("waste-import-name-0")).toHaveValue("Bioabfallbehaelter");
  await page.getByTestId("waste-import-name-0").fill("Biotonne");
  await page.getByTestId("waste-import-name-2").fill("Restmüll");
  await page.getByTestId("waste-import-apply").click();
  await expect(page.getByTestId("toast")).toHaveText("Kalender importiert: 4 Abfuhrarten, 10 Termine");
  await expect(page.getByTestId("waste-row")).toHaveCount(4);
  await expect(page.getByTestId("waste-row").first()).toHaveAttribute("data-title", "Biotonne");
  const rest = await file("Restmüll.md");
  expect(rest).toContain("format_version: 3\n");
  expect(rest).toContain("waste_type: Restabfallbehaelter 120 l\n");
  // Frist am Vortag der Abholung (13.11.), geplant eine Woche vor der Abholung.
  expect(rest).toContain("due: 2026-11-12\n");
  expect(rest).toContain("recurrence_instance: 2026-11-13\n");
  expect(rest).toContain("scheduled: 2026-11-06\n");
  expect(rest).not.toMatch(/MUSTERWEG|BEISPIELORT/);

  // Abfuhrart öffnen: aktuelles Vorkommen als Aufgabe, weitere Termine darunter.
  await page.locator('[data-testid="waste-row"][data-title="Restmüll"]').click();
  await expect(page.getByTestId("waste-desc")).toHaveText("Feste Termine aus dem Kalender: noch 2, bis Fr 11.12.2026");
  await expect(row("Restmüll")).toHaveCount(1);
  await page.getByTestId("waste-date-menu-2026-12-11").click();
  await page.getByTestId("waste-skip").click();
  await expect.poll(() => file("Restmüll.md")).toMatch(/skipped_instances:\n {2}- 2026-12-11\n/);
  await expect(page.getByTestId("waste-desc")).toHaveText("Feste Termine aus dem Kalender: noch 1, bis Fr 11.12.2026");
  // Vorlauf ändern
  await page.getByTestId("waste-lead").click();
  await page.getByTestId("datelist-lead").fill("3");
  await page.getByTestId("datelist-save").click();
  await expect.poll(() => file("Restmüll.md")).toContain("scheduled: 2026-11-10\n");
  expect(await file("Restmüll.md")).toContain("due: 2026-11-12\n");
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("waste-row")).toHaveCount(4);

  // In „Alle offenen“ steht je Abfuhrart nur der nächste Termin.
  await page.getByTestId("nav-all").click();
  await expect(row("Biotonne")).toHaveCount(1);

  // Derselbe Kalender erneut: keine Änderung, nichts zu übernehmen.
  await page.getByTestId("nav-waste").click();
  await page.getByTestId("waste-import").click();
  await expect(page.getByTestId("waste-import-effect-0")).toHaveText("keine Änderung");
  await expect(page.getByTestId("waste-import-apply")).toBeDisabled();
});

test("Müllabfuhr: bestehende Abfuhrart wird einmalig auf die Frist am Vortag umgestellt (4.7)", async () => {
  // Stand vor dem 09.12.2026: Frist am Abholtag (Fr 16.10.), Formatversion 2.
  await writeFile(
    join(folder, "Restmüll.md"),
    fm([
      "id: 01KAB3M6Q4X0V2N8R5T7W9Y1ZC",
      "format_version: 2",
      "title: Restmüll",
      "status: open",
      "priority: none",
      "inbox: false",
      "due: 2026-10-16",
      "scheduled: 2026-10-09",
      "recurrence_dates:",
      "  - 2026-10-16",
      "  - 2026-10-30",
      "recurrence_revision: 01KAB3M6Q4Y6D8F0H2J4K6M8NP",
      "recurrence_start: 2026-10-16",
      "recurrence_anchor: calendar",
      "recurrence_field: due",
      "recurrence_offset_days: -7",
      "recurrence_instance: 2026-10-16",
      "waste_type: Restabfallbehaelter 120 l",
      "dateCreated: 2026-10-01T19:10:00+02:00",
      "dateModified: 2026-10-01T19:10:00+02:00",
    ]),
  );
  await page.getByTestId("rescan").click();
  await expect.poll(() => file("Restmüll.md")).toContain("due: 2026-10-15\n");
  const text = await file("Restmüll.md");
  expect(text).toContain("format_version: 3\n");
  expect(text).toContain("recurrence_field_shift_days: -1\n");
  expect(text).toContain("recurrence_instance: 2026-10-16\n");
  expect(text).toContain("scheduled: 2026-10-09\n");
  // Die Übersicht nennt weiter den Abholtag.
  await page.keyboard.press("Control+7");
  await expect(page.locator('[data-testid="waste-row"][data-title="Restmüll"]')).toContainText("16.10.");
});

// Ersatz für die Dateien des lokalen Modells (4.12)
const FAKE_MODEL: Record<string, string> = { "encoder.int8.onnx": "E".repeat(20_000), "tokens.txt": "a 0\nb 1\n" };

test("Programmieren: Diktieren mit Schlüssel, Erkennung, Bereinigung, Fehler, erneuter Versuch und Titelvorschlag (4.9, 4.10, 4.12)", async () => {
  // Lang: OpenAI, Claude, Gemini und die lokale Erkennung nacheinander.
  test.setTimeout(150_000);
  // Lokaler Ersatz für die OpenAI- und die Claude-API; das Mikrofon liefert Chromiums Testton.
  const seen: { path: string; auth: string; goog: string; body: string }[] = [];
  let mode: "ok" | "401" = "ok";
  const server = createServer((req, res) => {
    let body = "";
    req.setEncoding("latin1");
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      seen.push({ path: req.url ?? "", auth: req.headers.authorization ?? "", goog: String(req.headers["x-goog-api-key"] ?? ""), body });
      res.setHeader("Content-Type", "application/json");
      if (mode === "401") return void res.writeHead(401).end("{}");
      // Lokales Modell (4.12): kleine Ersatzdateien statt Parakeet
      if (req.url?.startsWith("/model/")) {
        res.setHeader("Content-Type", "application/octet-stream");
        return void res.end(FAKE_MODEL[req.url.slice(7)] ?? "");
      }
      // Gemini (4.12): Transkription über generateContent
      if (req.url === "/v1beta/models/gemini-3.5-transcribe:generateContent") return void res.end(JSON.stringify({ candidates: [{ content: { role: "model", parts: [{ text: "äh Gemini hat das erkannt" }] } }] }));
      // Claude (4.12): Messages API
      if (req.url === "/v1/messages") {
        // Bereinigung: das Diktat aus der <diktat>-Hülle ohne Füllwörter, mit „(Claude)“ als Kennung.
        const cleaned = () => {
          // Der Server liest latin1 (wegen der Audiodateien); JSON kommt als UTF-8.
          const said = String((JSON.parse(Buffer.from(body, "latin1").toString("utf8")) as { messages: { content: string }[] }).messages[0]!.content)
            .replace(/<\/?diktat>/g, "")
            .replace(/(^|\s)(äh|also)(?=\s|$)/gi, "$1")
            .replace(/\s+/g, " ")
            .trim();
          return JSON.stringify({ bereinigter_text: `${said.charAt(0).toUpperCase()}${said.slice(1)} (Claude).` });
        };
        const text = body.includes('"bereinigter_text"') ? cleaned() : JSON.stringify({ title: "Knopf rot (Claude)", type: "bug" });
        return void res.end(
          JSON.stringify({ id: "msg_e2e", type: "message", role: "assistant", model: "claude-haiku-5-5", content: [{ type: "text", text }], stop_reason: "end_turn", stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } }),
        );
      }
      if (req.url === "/v1/audio/transcriptions") return void res.end(JSON.stringify({ text: "äh also der Knopf soll äh rot sein" }));
      const out = (text: string) => res.end(JSON.stringify({ output: [{ type: "reasoning" }, { type: "message", content: [{ type: "output_text", text }] }] }));
      // Titelvorschlag (4.10): strukturierte Ausgabe
      if (req.url === "/v1/responses" && body.includes('"name":"eintrag"')) return void out(JSON.stringify({ title: "Knopf rot färben", type: "feature" }));
      if (req.url === "/v1/responses") return void out("Der Knopf soll rot sein.");
      res.end(JSON.stringify({ data: [] }));
    });
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  const port = (server.address() as AddressInfo).port;
  try {
    await app.close();
    app = await electron.launch({
      args: [join(appDir, "out/main/index.js"), "--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"],
      env: {
        ...process.env,
        ...hide,
        MARKDOIST_FOLDER: folder,
        MARKDOIST_DATA_DIR: join(base, "data"),
        MARKDOIST_TEST_NOW: "2026-10-12T10:00",
        MARKDOIST_TEST_TZ: "Europe/Berlin",
        MARKDOIST_OPENAI_BASE_URL: `http://127.0.0.1:${port}/v1`,
        MARKDOIST_ANTHROPIC_BASE_URL: `http://127.0.0.1:${port}`,
        MARKDOIST_GEMINI_BASE_URL: `http://127.0.0.1:${port}/v1beta`,
        MARKDOIST_TEST_LOCAL_MODEL: JSON.stringify({
          id: "test-model",
          baseUrl: `http://127.0.0.1:${port}/model`,
          files: Object.entries(FAKE_MODEL).map(([name, text]) => ({ name, size: Buffer.byteLength(text), sha256: createHash("sha256").update(text).digest("hex") })),
        }),
        MARKDOIST_TEST_LOCAL_STT_TEXT: "äh lokal auf dem Gerät erkannt",
      },
    });
    page = await app.firstWindow();
    await page.getByTestId("list").waitFor();

    await page.keyboard.press("Control+8");
    await page.getByTestId("new-dev-list").click();
    await page.getByTestId("new-dev-list-title").fill("Markdoist");
    await page.keyboard.press("Enter");
    const add = page.getByTestId("dev-add-item");
    await add.fill("Farbe des Knopfs");
    await add.press("Control+Enter");
    // Ohne Schlüssel kein Vorschlag: Der vorläufige Titel bleibt, ohne Fehlermeldung.
    const item = page.locator('[data-testid="dev-item-row"][data-text="Farbe des Knopfs"]');
    await expect(item.locator(".dev-pending")).toBeVisible();
    await item.getByTestId("dev-item-open").click();

    // Ohne Schlüssel: Hinweis und Einstellungen öffnen sich.
    await page.getByTestId("dictate").click();
    await expect(page.getByTestId("toast")).toContainText("API-Schlüssel in den Einstellungen");
    await expect(page.getByTestId("dictation-settings")).toBeVisible();
    await page.getByTestId("dictation-key").fill("sk-test-e2e-geheim-1234");
    await page.getByTestId("dictation-key-save").click();
    await expect(page.getByTestId("dictation-key-masked")).toHaveText("sk-…1234");
    await page.getByTestId("dictation-key-check").click();
    await expect(page.getByTestId("dictation-status")).toHaveText("Schlüssel funktioniert");
    expect(await readFile(join(base, "data", "settings.json"), "utf8")).not.toContain("geheim");
    await page.getByTestId("dictation-settings-close").click();

    // Aufnahme → Fertig → bereinigter Text landet in der Notiz und in der Datei.
    await page.getByTestId("dictate").click();
    await expect(page.getByTestId("dictate-state")).toContainText("Aufnahme");
    await page.waitForTimeout(1500);
    await page.getByTestId("dictate-stop").click();
    await expect(page.locator(".cm-content")).toHaveText(/Farbe des Knopfs\s*Der Knopf soll rot sein\./);
    await expect(page.getByTestId("save-state")).toHaveText("Gespeichert", { timeout: 5000 });
    expect(await file("Farbe des Knopfs.md")).toMatch(/---\nFarbe des Knopfs\n\nDer Knopf soll rot sein\.\n$/);
    const upload = seen.find((s) => s.path === "/v1/audio/transcriptions")!;
    expect(upload.auth).toBe("Bearer sk-test-e2e-geheim-1234");
    expect(upload.body).toContain('filename="diktat.webm"');
    expect(upload.body).toContain("gpt-transcribe");
    expect(upload.body).toContain("Projekt: Markdoist");
    expect(seen.find((s) => s.path === "/v1/responses")!.body).toContain('"model":"gpt-6.1-terra"');

    // Schlüssel abgelehnt: Aufnahme bleibt, „Erneut versuchen“ hängt den Text an.
    mode = "401";
    await page.getByTestId("dictate").click();
    await expect(page.getByTestId("dictate-state")).toContainText("Aufnahme");
    await page.waitForTimeout(800);
    await page.getByTestId("dictate-stop").click();
    await expect(page.getByTestId("dictate-state")).toHaveText("API-Schlüssel ungültig");
    mode = "ok";
    await page.getByTestId("dictate-retry").click();
    await expect(page.locator(".cm-content")).toHaveText(/Der Knopf soll rot sein\.\s*Der Knopf soll rot sein\./);
    await expect.poll(() => file("Farbe des Knopfs.md")).toMatch(/---\nFarbe des Knopfs\n\nDer Knopf soll rot sein\.\n\nDer Knopf soll rot sein\.\n$/);
    await expect(page.getByTestId("dictate")).toBeVisible();

    // Versehentlich „Abbrechen“: Die Aufnahme bleibt kurz liegen, „Wiederherstellen“ schickt sie wie „Fertig“.
    const copies = async () => ((await page.locator(".cm-content").textContent()) ?? "").split("Der Knopf soll rot sein.").length - 1;
    const uploads = () => seen.filter((x) => x.path === "/v1/audio/transcriptions").length;
    const up0 = uploads();
    await page.getByTestId("dictate").click();
    await expect(page.getByTestId("dictate-state")).toContainText("Aufnahme");
    await page.waitForTimeout(800);
    await page.getByTestId("dictate-cancel").click();
    await expect(page.getByTestId("dictate-state")).toHaveText("Aufnahme verworfen");
    await page.waitForTimeout(300);
    expect(uploads()).toBe(up0);
    await page.getByTestId("dictate-restore").click();
    await expect.poll(copies).toBe(3);
    await expect(page.getByTestId("dictate-bar")).toHaveCount(0);
    expect(uploads()).toBe(up0 + 1);

    // Neue Aufnahme während der Frist verwirft die abgebrochene endgültig; nur die neue kommt an.
    await page.getByTestId("dictate").click();
    await expect(page.getByTestId("dictate-state")).toContainText("Aufnahme");
    await page.waitForTimeout(800);
    await page.getByTestId("dictate-cancel").click();
    await expect(page.getByTestId("dictate-state")).toHaveText("Aufnahme verworfen");
    await page.getByTestId("dictate").click();
    await expect(page.getByTestId("dictate-state")).toHaveText(/^Aufnahme \d/);
    await page.waitForTimeout(800);
    await page.getByTestId("dictate-stop").click();
    await expect.poll(copies).toBe(4);
    await expect(page.getByTestId("dictate-bar")).toHaveCount(0);
    expect(uploads()).toBe(up0 + 2);

    // „Neu vorschlagen“ im Detail: Titel und Art von der KI (4.10).
    await page.getByTestId("dev-suggest-title").click();
    await expect(page.getByTestId("field-title")).toHaveValue("Knopf rot färben");
    await expect.poll(() => file("Farbe des Knopfs.md")).toContain("dev_type: feature\n");
    expect(await file("Farbe des Knopfs.md")).not.toContain("title_pending");
    expect(seen.filter((x) => x.body.includes('"name":"eintrag"')).at(-1)!.body).toContain('"model":"gpt-6-luna"');
    await page.getByTestId("detail").getByRole("button", { name: "Schließen", exact: true }).click();

    // Diktieren im Eingabefeld des Boards legt den Eintrag direkt an; Titel und Art folgen (AK-54).
    const before = seen.length;
    await page.getByTestId("dev-dictate").click();
    await expect(page.getByTestId("dictate-state")).toContainText("Aufnahme");
    await page.waitForTimeout(800);
    await page.getByTestId("dictate-stop").click();
    await expect(page.getByTestId("toast")).toContainText("Eintrag angelegt");
    await expect(page.locator('[data-testid="dev-item-row"][data-text="Knopf rot färben"]')).toHaveCount(2);
    expect(seen.slice(before).map((x) => x.path)).toEqual(["/v1/audio/transcriptions", "/v1/responses", "/v1/responses"]);
    const created = (await readdir(folder)).find((n) => n.startsWith("Der Knopf soll rot sein"))!;
    await expect.poll(() => file(created)).toContain("dev_type: feature\n");
    expect(await file(created)).toMatch(/title: Knopf rot färben\n/);
    expect(await file(created)).toMatch(/---\nDer Knopf soll rot sein\.\n$/);

    // Claude als Text-Anbieter (4.12): eigener Schlüssel, Bereinigung und Titel über /v1/messages.
    await page.getByTestId("user-menu").click();
    await page.getByTestId("menu-dictation").click();
    await page.getByTestId("dictation-text-provider").selectOption("anthropic");
    await expect(page.getByTestId("dictation-model-title")).toHaveValue("claude-haiku-5-5");
    await page.getByTestId("dictation-anthropic-key").fill("sk-ant-e2e-geheim-5678");
    await page.getByTestId("dictation-anthropic-key-save").click();
    await expect(page.getByTestId("dictation-anthropic-key-masked")).toHaveText("sk-…5678");
    await expect(page.getByTestId("dictation-key-masked")).toHaveText("sk-…1234");
    expect(await readFile(join(base, "data", "settings.json"), "utf8")).not.toContain("geheim");
    await page.getByTestId("dictation-settings-close").click();
    const mark = seen.length;
    await page.getByTestId("dev-dictate").click();
    await expect(page.getByTestId("dictate-state")).toContainText("Aufnahme");
    await page.waitForTimeout(800);
    await page.getByTestId("dictate-stop").click();
    await expect(page.locator('[data-testid="dev-item-row"][data-text="Knopf rot (Claude)"]')).toHaveCount(1);
    expect(seen.slice(mark).map((x) => x.path)).toEqual(["/v1/audio/transcriptions", "/v1/messages", "/v1/messages"]);
    const claudeCalls = seen.slice(mark).filter((x) => x.path === "/v1/messages");
    expect(claudeCalls[0]!.auth).toBe("Bearer sk-ant-e2e-geheim-5678");
    expect(claudeCalls[0]!.body).toContain('"model":"claude-haiku-5-5"');
    const byClaude = (await readdir(folder)).find((n) => n.startsWith("Der Knopf soll rot sein (Claude)"))!;
    await expect.poll(() => file(byClaude)).toContain("dev_type: bug\n");
    expect(await file(byClaude)).toMatch(/---\nDer Knopf soll rot sein \(Claude\)\.\n$/);

    // Erkennung über Gemini (4.12): eigener Schlüssel, Aufnahme als Base64 im JSON, Bereinigung weiter über Claude.
    await page.getByTestId("user-menu").click();
    await page.getByTestId("menu-dictation").click();
    await page.getByTestId("dictation-transcribe-provider").selectOption("gemini");
    await expect(page.getByTestId("dictation-model-transcribe")).toHaveValue("gemini-3.5-transcribe");
    await page.getByTestId("dictation-gemini-key").fill("AIza-e2e-geheim-9012");
    await page.getByTestId("dictation-gemini-key-save").click();
    await expect(page.getByTestId("dictation-gemini-key-masked")).toHaveText("AI…9012");
    await page.getByTestId("dictation-settings-close").click();
    const mark2 = seen.length;
    await page.getByTestId("dev-dictate").click();
    await expect(page.getByTestId("dictate-state")).toContainText("Aufnahme");
    await page.waitForTimeout(800);
    await page.getByTestId("dictate-stop").click();
    await expect(page.locator('[data-testid="dev-item-row"][data-text="Knopf rot (Claude)"]')).toHaveCount(2);
    expect(seen.slice(mark2).map((x) => x.path)).toEqual(["/v1beta/models/gemini-3.5-transcribe:generateContent", "/v1/messages", "/v1/messages"]);
    const geminiCall = seen[mark2]!;
    expect(geminiCall.goog).toBe("AIza-e2e-geheim-9012");
    expect(geminiCall.auth).toBe("");
    expect(geminiCall.body).toContain('"mimeType":"audio/webm"');
    expect(geminiCall.body).toContain('"languageCodes":["de-DE"]');
    expect(seen[mark2 + 1]!.body).toContain("Gemini hat das erkannt");

    // Auf dem Gerät (4.12): Modell laden (Ersatzdateien mit Prüfsumme), dann Diktat ohne Erkennung im Netz.
    await page.getByTestId("user-menu").click();
    await page.getByTestId("menu-dictation").click();
    await page.getByTestId("dictation-transcribe-provider").selectOption("local");
    await expect(page.getByTestId("dictation-gemini-key-masked")).toHaveCount(0);
    await page.getByTestId("local-model-download").click();
    await expect(page.getByTestId("local-model-state")).toHaveText(/ist bereit$/);
    expect((await readdir(join(base, "data", "models", "test-model"))).sort()).toEqual(Object.keys(FAKE_MODEL).sort());
    await page.getByTestId("dictation-settings-close").click();
    const mark3 = seen.length;
    await page.getByTestId("dev-dictate").click();
    await expect(page.getByTestId("dictate-state")).toContainText("Aufnahme");
    await page.waitForTimeout(800);
    await page.getByTestId("dictate-stop").click();
    await expect(page.locator('[data-testid="dev-item-row"][data-text="Knopf rot (Claude)"]')).toHaveCount(3);
    // Nur Bereinigung und Titel gehen ins Netz; der erkannte Text kommt vom Gerät.
    expect(seen.slice(mark3).map((x) => x.path)).toEqual(["/v1/messages", "/v1/messages"]);
    expect(Buffer.from(seen[mark3]!.body, "latin1").toString("utf8")).toContain('"content":"<diktat>\\näh lokal auf dem Gerät erkannt\\n</diktat>"');
  } finally {
    server.close();
  }
});

test("Normale Aufgaben: Titel roh, Beschreibung bereinigt diktieren, in Erfassung und Detail (4.13, AK-57)", async () => {
  test.setTimeout(90_000);
  // Lokaler Ersatz für die OpenAI-API; das Mikrofon liefert Chromiums Testton.
  const seen: { path: string; body: string }[] = [];
  const server = createServer((req, res) => {
    let body = "";
    req.setEncoding("latin1");
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      seen.push({ path: req.url ?? "", body });
      res.setHeader("Content-Type", "application/json");
      if (req.url === "/v1/audio/transcriptions") return void res.end(JSON.stringify({ text: "äh also der Knopf soll äh rot sein" }));
      if (req.url === "/v1/responses") return void res.end(JSON.stringify({ output: [{ type: "message", content: [{ type: "output_text", text: "Der Knopf soll rot sein." }] }] }));
      res.end(JSON.stringify({ data: [] }));
    });
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  const port = (server.address() as AddressInfo).port;
  const record = async (testId: string) => {
    await page.getByTestId(testId).click();
    await expect(page.getByTestId("dictate-state")).toContainText("Aufnahme");
    await page.waitForTimeout(800);
    await page.getByTestId("dictate-stop").click();
    await expect(page.getByTestId("dictate-bar")).toHaveCount(0);
  };
  try {
    await app.close();
    app = await electron.launch({
      args: [join(appDir, "out/main/index.js"), "--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"],
      env: {
        ...process.env,
        ...hide,
        MARKDOIST_FOLDER: folder,
        MARKDOIST_DATA_DIR: join(base, "data"),
        MARKDOIST_TEST_NOW: "2026-10-12T10:00",
        MARKDOIST_TEST_TZ: "Europe/Berlin",
        MARKDOIST_OPENAI_BASE_URL: `http://127.0.0.1:${port}/v1`,
      },
    });
    page = await app.firstWindow();
    await page.getByTestId("list").waitFor();
    await page.getByTestId("user-menu").click();
    await page.getByTestId("menu-dictation").click();
    await page.getByTestId("dictation-key").fill("sk-test-e2e-aufgabe-1234");
    await page.getByTestId("dictation-key-save").click();
    await expect(page.getByTestId("dictation-key-masked")).toHaveText("sk-…1234");
    await page.getByTestId("dictation-settings-close").click();

    // Erfassung: Der Titel kommt genau so, wie erkannt, ohne Anfrage an das Textmodell.
    await page.getByTestId("capture-button").click();
    let mark = seen.length;
    await record("capture-dictate-title");
    await expect(page.getByTestId("capture-title")).toHaveValue("äh also der Knopf soll äh rot sein");
    expect(seen.slice(mark).map((x) => x.path)).toEqual(["/v1/audio/transcriptions"]);
    expect(seen[mark]!.body).toContain("Diktierter Titel einer Aufgabe.");
    // Die Beschreibung wird bereinigt, ohne Bezug zur Softwareentwicklung.
    mark = seen.length;
    await record("capture-dictate-note");
    await expect(page.getByTestId("capture-note")).toHaveValue("Der Knopf soll rot sein.\n");
    expect(seen.slice(mark).map((x) => x.path)).toEqual(["/v1/audio/transcriptions", "/v1/responses"]);
    expect(seen[mark + 1]!.body).not.toContain("Softwareentwicklung");
    // Erfasst wird erst auf Knopfdruck.
    await page.getByTestId("capture-submit").click();
    await page.getByTestId("nav-inbox").click();
    await expect(row("äh also der Knopf soll äh rot sein")).toBeVisible();
    const created = (await readdir(folder)).find((n) => n.startsWith("äh also der Knopf"))!;
    expect(await file(created)).toContain("title: äh also der Knopf soll äh rot sein\n");
    expect(await file(created)).toMatch(/---\nDer Knopf soll rot sein\.\n$/);

    // Detail: Das Titelmikrofon ersetzt den Titel, rückgängig wie jede Titeländerung.
    const before = await file("Zahnarzt.md");
    await page.getByTestId("nav-today").click();
    await row("Zahnarzttermin vereinbaren").click();
    await record("dictate-title");
    await expect(page.getByTestId("field-title")).toHaveValue("äh also der Knopf soll äh rot sein");
    await expect.poll(() => file("Zahnarzt.md")).toContain("title: äh also der Knopf soll äh rot sein\n");
    await page.getByTestId("detail").locator(".crumb").click();
    await page.keyboard.press("Control+z");
    await expect.poll(() => file("Zahnarzt.md")).toBe(before);
    await expect(page.getByTestId("field-title")).toHaveValue("Zahnarzttermin vereinbaren");
    // Das Beschreibungsmikrofon hängt den bereinigten Text an.
    await record("dictate");
    await expect(page.locator(".cm-content")).toHaveText(/Praxis anrufen\.\s*Der Knopf soll rot sein\./);
    await expect.poll(() => file("Zahnarzt.md")).toMatch(/---\nPraxis anrufen\.\n\nDer Knopf soll rot sein\.\n$/);
    await page.getByTestId("detail").getByRole("button", { name: "Schließen", exact: true }).click();

    // Listen haben kein Mikrofon.
    await page.getByTestId("nav-lists").click();
    await page.getByText("Packliste Urlaub").first().click();
    await expect(page.getByTestId("dictate-title")).toHaveCount(0);
    await expect(page.getByTestId("dictate")).toHaveCount(0);
  } finally {
    server.close();
  }
});

test("Listen: Checkliste aus Text einfügen, ein Rückgängig, Fehler behält den Text (4.11, AK-55)", async () => {
  // Lokaler Ersatz für die OpenAI-API.
  const seen: { auth: string; body: string }[] = [];
  let mode: "ok" | "401" = "ok";
  const server = createServer((req, res) => {
    let body = "";
    req.setEncoding("utf8");
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      seen.push({ auth: req.headers.authorization ?? "", body });
      res.setHeader("Content-Type", "application/json");
      if (mode === "401") return void res.writeHead(401).end(JSON.stringify({ error: { message: "Incorrect API key" } }));
      if (req.url === "/v1/responses" && body.includes('"name":"checkliste"')) {
        const text = JSON.stringify({ items: ["2 Milch", "Brot (Vollkorn)", "Eier", "Spüli"] });
        return void res.end(JSON.stringify({ output: [{ type: "message", content: [{ type: "output_text", text }] }] }));
      }
      res.end(JSON.stringify({ data: [] }));
    });
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  const port = (server.address() as AddressInfo).port;
  try {
    await app.close();
    app = await electron.launch({
      args: [join(appDir, "out/main/index.js")],
      env: {
        ...process.env,
        ...hide,
        MARKDOIST_FOLDER: folder,
        MARKDOIST_DATA_DIR: join(base, "data"),
        MARKDOIST_TEST_NOW: "2026-10-12T10:00",
        MARKDOIST_TEST_TZ: "Europe/Berlin",
        MARKDOIST_OPENAI_BASE_URL: `http://127.0.0.1:${port}/v1`,
      },
    });
    page = await app.firstWindow();
    await page.getByTestId("list").waitFor();
    await page.getByTestId("nav-lists").click();
    await page.locator('[data-testid="list-row"][data-title="Packliste Urlaub"]').click();
    await expect(page.getByTestId("list-title")).toHaveText("Packliste Urlaub");
    const original = await file("Packliste.md");
    const message = "Hi 😘 kannst du noch 2 Milch, Brot (Vollkorn) und Eier mitbringen? Ach ja und Spüli. Danke!";

    // Ohne Schlüssel: Hinweis, Einstellungen öffnen sich, der Text bleibt.
    await page.getByTestId("list-menu").click();
    await page.getByTestId("paste-checklist").click();
    const text = page.getByTestId("paste-checklist-text");
    await expect(text).toBeFocused();
    await text.fill(message);
    await text.press("Control+Enter");
    await expect(page.getByTestId("dictation-settings")).toBeVisible();
    await page.getByTestId("dictation-key").fill("sk-test-e2e-liste-5678");
    await page.getByTestId("dictation-key-save").click();
    await expect(page.getByTestId("dictation-key-masked")).toHaveText("sk-…5678");
    // Escape schließt nur die Einstellungen; der Dialog darunter bleibt mit dem Text.
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("dictation-settings")).toHaveCount(0);
    await expect(page.getByTestId("paste-checklist-dialog")).toBeVisible();
    await expect(page.getByTestId("paste-checklist-status")).toHaveText("Für „Checkliste einfügen“ einen OpenAI-API-Schlüssel in den Einstellungen hinterlegen");
    await expect(text).toHaveValue(message);
    expect(seen).toHaveLength(0);

    // Schlüssel abgelehnt: Meldung mit Ursache, Text bleibt, nichts geschrieben.
    mode = "401";
    await page.getByTestId("paste-checklist-submit").click();
    await expect(page.getByTestId("paste-checklist-status")).toHaveText("Checkliste nicht eingefügt: API-Schlüssel ungültig");
    await expect(text).toHaveValue(message);
    expect(await file("Packliste.md")).toBe(original);

    // Erfolg: alle Einträge als ein Schreibvorgang hinter den letzten Eintrag, Dialog schließt.
    mode = "ok";
    await page.getByTestId("paste-checklist-submit").click();
    await expect(page.getByTestId("toast")).toHaveText(/4 Einträge eingefügt/);
    await expect(page.getByTestId("paste-checklist-dialog")).toHaveCount(0);
    await expect(page.locator('[data-testid="item-row"][data-text="Brot (Vollkorn)"]')).toBeVisible();
    await expect.poll(() => file("Packliste.md")).toMatch(/---\n- \[ \] Zahnbürste\n- \[x\] Pass\n- \[ \] Ladekabel\n- \[ \] 2 Milch\n- \[ \] Brot \(Vollkorn\)\n- \[ \] Eier\n- \[ \] Spüli\n$/);
    const req = seen.at(-1)!;
    expect(req.auth).toBe("Bearer sk-test-e2e-liste-5678");
    expect(req.body).toContain('"model":"gpt-6-luna"');
    expect(req.body).toContain("Liste: Packliste Urlaub");
    expect(req.body).toContain("Spüli. Danke!");

    // Ein Rückgängig nimmt alle Einträge zurück.
    await page.keyboard.press("Control+z");
    await expect.poll(() => file("Packliste.md")).toBe(original);

    // Abbrechen schließt ohne Anfrage.
    const before = seen.length;
    await page.getByTestId("list-menu").click();
    await page.getByTestId("paste-checklist").click();
    await page.getByTestId("paste-checklist-text").fill("Butter");
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("paste-checklist-dialog")).toHaveCount(0);
    expect(seen.length).toBe(before);
  } finally {
    server.close();
  }
});

test("Ruhige Aufgabenzeile: aus als Standard, umschaltbar, beim Überfahren springt nichts (4.5)", async () => {
  const task = row("Zahnarzttermin vereinbaren");
  const saved = async () => JSON.parse(await readFile(join(base, "data", "settings.json"), "utf8").catch(() => "{}")).quietRows;
  await expect(task).not.toHaveClass(/quiet/);
  await expect(task.locator(".date")).toHaveText("Heute");
  await page.getByTestId("user-menu").click();
  await page.getByTestId("quiet-rows").click();
  await expect(task).toHaveClass(/quiet/);
  await expect.poll(saved).toBe(true);
  await page.keyboard.press("Escape");
  await expect(task.locator(".date")).toHaveCount(0);
  // Langer Titel: Höhe bleibt beim Überfahren gleich, die Aktionen liegen innerhalb der Zeile.
  await task.locator(".strike").evaluate((el) => (el.textContent = "Langer Titel mit vielen Wörtern ".repeat(9)));
  const before = (await task.boundingBox())!;
  await task.hover();
  const actions = task.locator(".row-actions");
  await expect(actions).toHaveCSS("opacity", "1");
  const after = (await task.boundingBox())!;
  const box = (await actions.boundingBox())!;
  expect(after.height).toBe(before.height);
  expect(box.x + box.width).toBeLessThanOrEqual(after.x + after.width);
  await page.keyboard.press("Control+4");
  await expect(task.locator(".date")).toHaveText("Heute");
  await page.getByTestId("user-menu").click();
  await page.getByTestId("quiet-rows").click();
  await expect(task).not.toHaveClass(/quiet/);
  await expect.poll(saved).toBe(false);
});

test("Ansicht mit Ctrl+Plus vergrößern, Größe bleibt nach Neustart (4.5)", async () => {
  // Tasten über den Main-Prozess: Playwright-Tastendrücke erreichen before-input-event nicht.
  const press = (keyCode: string) =>
    app.evaluate(({ BrowserWindow }, keyCode) => {
      const wc = BrowserWindow.getAllWindows()[0]!.webContents;
      wc.sendInputEvent({ type: "keyDown", keyCode, modifiers: ["control"] });
      wc.sendInputEvent({ type: "keyUp", keyCode, modifiers: ["control"] });
    }, keyCode);
  const zoom = () => app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]!.webContents.getZoomFactor());
  const saved = async () => JSON.parse(await readFile(join(base, "data", "settings.json"), "utf8").catch(() => "{}")).zoom;

  expect(await zoom()).toBe(1);
  await press("Plus");
  await press("numadd");
  await expect.poll(zoom).toBeCloseTo(1.2);
  await press("-");
  await expect.poll(zoom).toBeCloseTo(1.1);
  await expect.poll(saved).toBe(1.1);

  await app.close();
  app = await electron.launch({
    args: [join(appDir, "out/main/index.js")],
    env: { ...process.env, ...hide, MARKDOIST_FOLDER: folder, MARKDOIST_DATA_DIR: join(base, "data"), MARKDOIST_TEST_NOW: "2026-10-12T10:00" },
  });
  page = await app.firstWindow();
  await page.getByTestId("list").waitFor();
  await expect.poll(zoom).toBeCloseTo(1.1);

  await press("0");
  await expect.poll(zoom).toBe(1);
  await expect.poll(saved).toBe(1);
});
