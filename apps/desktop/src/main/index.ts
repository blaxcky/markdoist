import { app, BrowserWindow, clipboard, dialog, ipcMain, nativeTheme, safeStorage, session, shell } from "electron";
import { createHash } from "node:crypto";
import { readFile, stat } from "node:fs/promises";
import { basename, join } from "node:path";
import icon from "../../build/icons/256x256.png?asset";
import { FsAdapter } from "./fsAdapter";
import { LocalStore, loadSettings, saveSettings, type Settings } from "./settings";
import { stepZoom, zoomCommand, type ZoomCommand } from "./zoom";
import { DictationService } from "./dictation";
import { createShareTransport, LOCAL_MODEL, type ApiProvider, type DictationContext, type DictationSettings, type FetchLike, type LocalModelInfo, type ShareFetch, type SharePaths } from "@markdoist/app";
import { FakeEngine, LocalModelStore, SherpaEngine } from "./localStt";

// Datenverzeichnis: ~/.config/markdoist (Plan 3.1). Für Tests überschreibbar.
const dataDir = process.env.MARKDOIST_DATA_DIR ?? join(app.getPath("appData"), "markdoist");
app.setPath("userData", dataDir);

// Nur eine App-Instanz schreibt; weitere Starts aktivieren sie (2.1).
if (!app.requestSingleInstanceLock()) {
  app.quit();
}

let win: BrowserWindow | null = null;
let settings: Settings = { folder: null, theme: "system", zoom: 1 };
let adapter: FsAdapter | null = null;
let unwatch: (() => void) | null = null;
const store = new LocalStore(dataDir);

// Lokale Erkennung (4.12). MARKDOIST_TEST_LOCAL_MODEL (Modellbeschreibung als JSON) und
// MARKDOIST_TEST_LOCAL_STT_TEXT (fester Text statt Erkennung) nur für E2E-Tests.
const testModel = process.env.MARKDOIST_TEST_LOCAL_MODEL ? (JSON.parse(process.env.MARKDOIST_TEST_LOCAL_MODEL) as LocalModelInfo) : LOCAL_MODEL;
const local = {
  store: new LocalModelStore(join(dataDir, "models"), fetch, testModel),
  engine: process.env.MARKDOIST_TEST_LOCAL_STT_TEXT ? new FakeEngine(process.env.MARKDOIST_TEST_LOCAL_STT_TEXT) : new SherpaEngine(),
};

// Diktieren (4.9, 4.12). Die MARKDOIST_*_BASE_URL nur für E2E-Tests (lokaler Ersatzserver).
const dictation = new DictationService(
  safeStorage,
  () => settings.dictation,
  async (d) => {
    settings = { ...settings, dictation: d };
    if (!d) delete settings.dictation;
    await saveSettings(dataDir, settings);
  },
  fetch as unknown as FetchLike,
  {
    openai: process.env.MARKDOIST_OPENAI_BASE_URL,
    anthropic: process.env.MARKDOIST_ANTHROPIC_BASE_URL,
    groq: process.env.MARKDOIST_GROQ_BASE_URL,
    gemini: process.env.MARKDOIST_GEMINI_BASE_URL,
  },
  undefined,
  local,
);

// Geteilte Listen (4.15): Das Netz liegt im Main-Prozess, der Renderer darf nur zu Listennummern sprechen.
// MARKDOIST_SHARE_BASE_URL nur für E2E-Tests.
const share = createShareTransport({ fetch: fetch as unknown as ShareFetch, base: process.env.MARKDOIST_SHARE_BASE_URL });
const shareStreams = new Map<string, () => void>();

/** Einstellungen ohne Diktier-Geheimnisse für den Renderer */
function publicSettings() {
  const { dictation: _d, ...rest } = settings;
  return rest;
}

function journalDir(folder: string) {
  const id = createHash("sha256").update(folder).digest("hex").slice(0, 16);
  return join(dataDir, "journal", id);
}

function openFolder(folder: string | null) {
  unwatch?.();
  unwatch = null;
  // Nur für E2E-Abbruchtests: MARKDOIST_TEST_CRASH=write:before-rename beendet den Prozess hart.
  const crash = process.env.MARKDOIST_TEST_CRASH;
  const hook = crash
    ? (kind: string, phase: string) => {
        // Harter Abbruch wie bei einem Absturz; process.exit liefe in Electron noch weiter.
        if (`${kind}:${phase}` === crash) process.kill(process.pid, "SIGKILL");
      }
    : undefined;
  adapter = folder ? new FsAdapter(folder, journalDir(folder), hook) : null;
  if (adapter) {
    unwatch = adapter.watch((overflow) => win?.webContents.send("storage:changed", overflow));
  }
}

function requireAdapter(): FsAdapter {
  if (!adapter) throw new Error("Kein Aufgabenordner gewählt");
  return adapter;
}

function createWindow(): void {
  // Nur für E2E-Tests: MARKDOIST_TEST_HIDDEN=1 lässt das Fenster verborgen, damit Testläufe nicht stören.
  const hidden = !!process.env.MARKDOIST_TEST_HIDDEN;
  win = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 720,
    minHeight: 480,
    title: "Markdoist",
    icon,
    show: false,
    autoHideMenuBar: true,
    backgroundColor: nativeTheme.shouldUseDarkColors ? "#1e1f22" : "#ffffff",
    webPreferences: {
      preload: join(__dirname, "../preload/index.cjs"),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      backgroundThrottling: !hidden,
      zoomFactor: settings.zoom,
    },
  });
  if (!hidden) win.on("ready-to-show", () => win?.show());
  // Ansichtsgröße (4.5): Ctrl+Plus/Minus/0 und Ctrl+Mausrad, gespeichert in settings.json.
  // Nach jedem Laden erneut setzen, damit Chromiums eigene Zoom-Erinnerung nicht abweicht.
  win.webContents.on("did-finish-load", () => win?.webContents.setZoomFactor(settings.zoom));
  win.webContents.on("before-input-event", (e, input) => {
    const cmd = zoomCommand(input);
    if (!cmd) return;
    // Verhindert auch die Zoom-Kürzel des Standardmenüs.
    e.preventDefault();
    applyZoom(cmd);
  });
  win.webContents.on("zoom-changed", (_e, dir) => applyZoom(dir));
  // Links nur extern und nur http(s) öffnen (2.2).
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) void shell.openExternal(url);
    return { action: "deny" };
  });
  win.webContents.on("will-navigate", (e) => e.preventDefault());
  win.on("focus", () => win?.webContents.send("app:focus"));
  // Testuhr nur für E2E-Tests (MARKDOIST_TEST_NOW=2026-10-12T10:00, MARKDOIST_TEST_TZ=Europe/Berlin).
  const query: Record<string, string> = {};
  if (process.env.MARKDOIST_TEST_NOW) {
    query.now = process.env.MARKDOIST_TEST_NOW;
    query.tz = process.env.MARKDOIST_TEST_TZ ?? "Europe/Berlin";
  }
  if (process.env.ELECTRON_RENDERER_URL) {
    const u = new URL(process.env.ELECTRON_RENDERER_URL);
    for (const [k, v] of Object.entries(query)) u.searchParams.set(k, v);
    void win.loadURL(u.toString());
  } else void win.loadFile(join(__dirname, "../renderer/index.html"), { query });
}

function applyZoom(cmd: ZoomCommand) {
  const zoom = stepZoom(settings.zoom, cmd);
  win?.webContents.setZoomFactor(zoom);
  if (zoom === settings.zoom) return;
  settings = { ...settings, zoom };
  void saveSettings(dataDir, settings);
}

function registerIpc() {
  ipcMain.handle("app:info", () => ({ version: app.getVersion() }));
  ipcMain.handle("settings:get", () => publicSettings());
  ipcMain.handle("settings:theme", async (_e, theme: Settings["theme"]) => {
    if (!["system", "light", "dark"].includes(theme)) return publicSettings();
    settings = { ...settings, theme };
    nativeTheme.themeSource = theme;
    await saveSettings(dataDir, settings);
    return publicSettings();
  });
  ipcMain.handle("settings:quiet-rows", async (_e, on: unknown) => {
    settings = { ...settings, quietRows: on === true };
    await saveSettings(dataDir, settings);
    return publicSettings();
  });
  ipcMain.handle("folder:choose", async () => {
    const r = await dialog.showOpenDialog(win!, {
      title: "Aufgabenordner wählen",
      properties: ["openDirectory", "createDirectory"],
    });
    if (r.canceled || !r.filePaths[0]) return publicSettings();
    return setFolder(r.filePaths[0]);
  });
  ipcMain.handle("folder:set", async (_e, folder: string) => setFolder(folder));
  // Müllabfuhr-Import (4.7): nur lesen, die Datei bleibt, wo sie ist.
  ipcMain.handle("ics:choose", async () => {
    const r = await dialog.showOpenDialog(win!, {
      title: "Kalender der Müllabfuhr importieren",
      properties: ["openFile"],
      filters: [{ name: "Kalender (ICS)", extensions: ["ics"] }],
    });
    const path = r.filePaths[0];
    if (r.canceled || !path) return null;
    const info = await stat(path);
    if (info.size > 5 * 1024 * 1024) return { name: basename(path), error: "Datei ist größer als 5 MB" };
    return { name: basename(path), text: await readFile(path, "utf8") };
  });
  ipcMain.handle("open:external", (_e, url: string) => {
    if (/^https?:\/\//i.test(url)) void shell.openExternal(url);
  });
  // Zwischenablage im Main-Prozess: navigator.clipboard verlangt ein fokussiertes Fenster (4.8).
  ipcMain.handle("clipboard:write", (_e, text: string) => clipboard.writeText(String(text)));

  // Ordnerbezogene Speicheroperationen; Referenzen werden im Adapter gegen den Ordner geprüft.
  // Jeder Aufruf nennt seinen Ordner: Aufträge eines alten Repositorys schreiben nach einem
  // Ordnerwechsel nie in den neuen Ordner (7.1, AK-36).
  const s = (name: string, fn: (...args: never[]) => Promise<unknown>) =>
    ipcMain.handle(`storage:${name}`, (_e, folder: unknown, ...args) => {
      if (folder !== settings.folder) throw new Error("Der Aufgabenordner wurde gewechselt – Vorgang verworfen");
      return (fn as (...a: unknown[]) => Promise<unknown>)(...args);
    });
  s("list", (scope: "tasks" | "trash") => requireAdapter().list(scope));
  s("read", (ref: string) => requireAdapter().read(ref));
  s("write", (ref: string, text: string, h: string) => requireAdapter().write(ref, text, h));
  s("create", (name: string, text: string) => requireAdapter().create(name, text));
  s("moveToTrash", (ref: string, h: string) => requireAdapter().moveToTrash(ref, h));
  s("restoreFromTrash", (ref: string, h: string) => requireAdapter().restoreFromTrash(ref, h));
  s("rename", (ref: string, n: string, h: string) => requireAdapter().rename(ref, n, h));
  s("deletePermanently", (ref: string, h: string) => requireAdapter().deletePermanently(ref, h));
  s("recover", () => requireAdapter().recover());
  s("resolveRecovery", (opId: string) => requireAdapter().resolveRecovery(opId));

  ipcMain.handle("dictation:status", () => dictation.status());
  ipcMain.handle("dictation:setKey", (_e, key: string, p?: ApiProvider) => dictation.setKey(key, p));
  ipcMain.handle("dictation:clearKey", (_e, p?: ApiProvider) => dictation.clearKey(p));
  ipcMain.handle("dictation:check", (_e, p?: ApiProvider) => dictation.check(p));
  ipcMain.handle("dictation:setSettings", (_e, s: Partial<DictationSettings>) => dictation.setSettings(s));
  ipcMain.handle("dictation:title", (_e, note: string, list: string, force: boolean) => dictation.suggestTitle(note, list, force === true));
  ipcMain.handle("dictation:checklist", (_e, text: string, list: string) => dictation.checklist(text, list));
  ipcMain.handle("dictation:model:status", () => dictation.modelState());
  ipcMain.handle("dictation:model:download", (e) =>
    dictation.downloadModel((s) => {
      if (!e.sender.isDestroyed()) e.sender.send("dictation:model:progress", s);
    }),
  );
  ipcMain.handle("dictation:model:cancel", () => dictation.cancelModel());
  ipcMain.handle("dictation:model:warm", () => dictation.warmModel());
  ipcMain.handle("dictation:model:remove", () => dictation.removeModel());
  ipcMain.handle("dictation:run", (e, audio: ArrayBuffer | Uint8Array, mime: string, ctx: DictationContext) =>
    dictation.run(audio, mime, ctx, (p) => {
      if (!e.sender.isDestroyed()) e.sender.send("dictation:phase", p);
    }),
  );

  ipcMain.handle("share:get", (_e, id: string) => share.get(String(id)));
  ipcMain.handle("share:patch", (_e, id: string, paths: SharePaths) => share.patch(String(id), paths));
  ipcMain.handle("share:open", (e, id: string) => {
    const key = String(id);
    shareStreams.get(key)?.();
    const stop = share.stream(key, (event) => {
      // Nur der aktuelle Strom meldet: Ein ersetzter darf den neuen nicht als geschlossen melden.
      if (shareStreams.get(key) !== stop) return;
      if (event.type === "closed") shareStreams.delete(key);
      if (!e.sender.isDestroyed()) e.sender.send("share:event", key, event);
    });
    shareStreams.set(key, stop);
  });
  ipcMain.handle("share:close", (_e, id: string) => {
    shareStreams.get(String(id))?.();
    shareStreams.delete(String(id));
  });

  ipcMain.handle("kv:get", (_e, k: string) => store.get(k));
  ipcMain.handle("kv:set", (_e, k: string, v: string) => store.set(k, v));
  ipcMain.handle("kv:delete", (_e, k: string) => store.delete(k));
}

async function setFolder(folder: string): Promise<Omit<Settings, "dictation">> {
  const st = await stat(folder);
  if (!st.isDirectory()) throw new Error("Kein Ordner");
  settings = { ...settings, folder };
  await saveSettings(dataDir, settings);
  openFolder(folder);
  return publicSettings();
}

app.on("second-instance", () => {
  if (win) {
    if (win.isMinimized()) win.restore();
    win.focus();
  }
});

void app.whenReady().then(async () => {
  settings = await loadSettings(dataDir);
  if (process.env.MARKDOIST_FOLDER) settings.folder = process.env.MARKDOIST_FOLDER;
  nativeTheme.themeSource = settings.theme;
  openFolder(settings.folder);
  registerIpc();
  // Mikrofon nur für das eigene Fenster und nur Audio (Diktieren, 4.9); alles andere ablehnen.
  session.defaultSession.setPermissionRequestHandler((wc, permission, cb, details) => {
    const media = permission === "media" && (!("mediaTypes" in details) || (details.mediaTypes ?? []).every((t) => t === "audio"));
    cb(media && wc === win?.webContents);
  });
  session.defaultSession.setPermissionCheckHandler((wc, permission) => permission === "media" && wc === win?.webContents);
  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  unwatch?.();
  for (const stop of shareStreams.values()) stop();
  app.quit();
});
