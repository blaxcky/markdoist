// Geteilte Listen (4.15) am Desktop: echte Electron-App gegen einen Ersatz der Web-Datenbank.
import { _electron as electron, expect, test, type ElectronApplication, type Page } from "@playwright/test";
import { mkdir, mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
// @ts-expect-error – kleines Skript ohne Typen, auch für den Android-Lauf
import { startShareServer } from "../../../tools/share-server.mjs";

type Server = { port: number; url: string; patch(p: Record<string, unknown>): boolean; items(): string[]; title(): string; close(): Promise<void> };
const hide = process.env.MARKDOIST_E2E_SHOW ? {} : { MARKDOIST_TEST_HIDDEN: "1" };
const LINK = "https://blaxcky.github.io/share-list/#482915730264";
let base: string;
let folder: string;
let web: Server;
let app: ElectronApplication;
let page: Page;

async function start() {
  app = await electron.launch({
    args: [join(__dirname, "..", "out/main/index.js")],
    env: { ...process.env, ...hide, MARKDOIST_FOLDER: folder, MARKDOIST_DATA_DIR: join(base, "data"), MARKDOIST_SHARE_BASE_URL: web.url },
  });
  page = await app.firstWindow();
  await page.getByTestId("nav-shared").waitFor();
}
const file = () => readFile(join(folder, "Wocheneinkauf.md"), "utf8");
const row = (text: string) => page.locator(`[data-testid="item-row"][data-text="${text}"]`);

test.beforeEach(async () => {
  base = await mkdtemp(join(tmpdir(), "markdoist-shared-"));
  folder = join(base, "Aufgaben");
  await mkdir(folder);
  web = await startShareServer();
  await start();
});
test.afterEach(async () => {
  await app.close();
  await web.close();
  await rm(base, { recursive: true, force: true });
});

test("Link einfügen, eintragen und abhaken gehen live in beide Richtungen und in die Datei", async () => {
  await page.getByTestId("nav-shared").click();
  await page.getByTestId("shared-add").click();
  await page.getByTestId("shared-link").fill("kein Link");
  await page.getByTestId("shared-link").press("Enter");
  await expect(page.getByTestId("toast")).toContainText("Kein Link");
  await page.getByTestId("shared-link").fill(LINK);
  await page.getByTestId("shared-link").press("Enter");
  await expect(page.getByTestId("shared-title")).toHaveText("Wocheneinkauf");
  await expect(page.getByTestId("shared-state")).toHaveText("Live");
  await expect(page.getByTestId("item-row")).toHaveCount(3);

  await row("Milch").getByTestId("item-check").click();
  await expect.poll(() => web.items()).toContain("x Milch");
  await expect(page.locator(".checked-group")).toContainText("Milch");
  await page.getByTestId("add-item").fill("Käse");
  await page.getByTestId("add-item").press("Enter");
  await expect.poll(() => web.items()).toContain("  Käse");
  await row("Brot").locator(".title").click();
  await page.getByTestId("item-input").fill("Vollkornbrot");
  await page.getByTestId("item-input").press("Enter");
  await expect.poll(() => web.items()).toContain("  Vollkornbrot");

  // Der Partner hakt ab und trägt ein.
  web.patch({ "items/-B/done": true, "items/-D": { text: "Eier", done: false } });
  await expect(row("Eier")).toBeVisible();
  await expect(page.locator(".checked-group")).toContainText("Äpfel");
  await expect.poll(file).toContain("- [x] Milch\n- [ ] Vollkornbrot\n- [ ] Eier\n- [ ] Käse\n\n## Obst\n\n- [x] Äpfel\n");
  expect(await file()).toContain(`kind: shared-list\nshare_url: ${LINK}\n`);
  if (process.env.SHARED_SHOT) await page.screenshot({ path: process.env.SHARED_SHOT });

  // Löschen mit Rückgängig, Umbenennen
  await page.getByTestId("shared-menu").click();
  await page.getByTestId("remove-checked").click();
  await expect.poll(() => web.items().length).toBe(3);
  await page.getByTestId("toast-undo").click();
  await expect.poll(() => web.items().length).toBe(5);
  await page.getByTestId("shared-menu").click();
  await page.getByTestId("shared-rename").click();
  await page.getByTestId("shared-title-input").fill("Samstag");
  await page.getByTestId("shared-title-input").press("Enter");
  await expect.poll(() => web.title()).toBe("Samstag");

  // Nicht unter „Listen“, aber in der Suche
  await page.getByTestId("nav-lists").click();
  await expect(page.getByTestId("list-row")).toHaveCount(0);
  await page.getByTestId("search").fill("Käse");
  await page.getByTestId("list-row").click();
  await expect(page.getByTestId("shared-title")).toHaveText("Samstag");

  // Entfernen nimmt nur die Datei weg.
  await page.getByTestId("shared-menu").click();
  await page.getByTestId("shared-remove").click();
  await expect(page.getByTestId("shared-lists").getByTestId("list-row")).toHaveCount(0);
  expect(web.items().length).toBe(5);
});

test("ohne Netz weiter abhaken; nach Neustart und Rückkehr wird nachgeholt", async () => {
  await page.getByTestId("nav-shared").click();
  await page.getByTestId("shared-add").click();
  await page.getByTestId("shared-link").fill(LINK);
  await page.getByTestId("shared-link").press("Enter");
  await expect(page.getByTestId("shared-state")).toHaveText("Live");
  const port = web.port;
  await web.close();
  await expect(page.getByTestId("shared-state")).toContainText("Offline");
  await row("Milch").getByTestId("item-check").click();
  await expect(page.getByTestId("shared-state")).toContainText("1 Änderung wird nachgeholt");
  await app.close();
  web = await startShareServer(port);
  await start();
  // Schon der Start holt nach, ohne die Liste zu öffnen.
  await expect.poll(() => web.items(), { timeout: 10_000 }).toContain("x Milch");
  await expect.poll(file).toContain("- [x] Milch");
});
