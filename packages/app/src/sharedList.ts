// Geteilte Listen (4.15): Das Original steht im Web, die App zeigt es live und schreibt dorthin.
// Änderungen gelten sofort, liegen bis zur Bestätigung gerätelokal bereit und werden ohne Netz nachgeholt.
// Der bestätigte Stand wird in die Markdown-Datei der Liste gespiegelt.
import { cleanItemText, parseShareLink, shareBody, sharedListsView, shareUrl, type ShareItem } from "@markdoist/core";
import type { Outcome, Repository } from "./repository";
import type { ShareEvent, SharePaths, ShareTransport } from "./shareTransport";
import type { KeyValueStore } from "./storage";
import { T } from "./texts";

/** Grenzen der Webseite und ihrer Datenbankregeln */
export const SHARE_MAX_ITEMS = 500;
export const SHARE_MAX_TEXT = 200;
export const SHARE_MAX_TITLE = 80;

const RETRY_MS = [1000, 2000, 4000, 8000, 15_000, 30_000];
const MIRROR_MS = 600;

type Json = Record<string, unknown>;
const isObject = (v: unknown): v is Json => typeof v === "object" && v !== null && !Array.isArray(v);

/** Setzt einen Wert im Baum, ohne den alten zu ändern; null entfernt ihn (wie in der Datenbank). */
export function setPath(tree: unknown, path: readonly string[], value: unknown): unknown {
  const [head, ...rest] = path;
  if (head === undefined) return value;
  const out: Json = isObject(tree) ? { ...tree } : {};
  const next = setPath(out[head], rest, value);
  if (next === null || next === undefined || (isObject(next) && !Object.keys(next).length)) delete out[head];
  else out[head] = next;
  return out;
}

const segments = (path: string) => path.split("/").filter(Boolean);
const itemsOf = (tree: unknown): Json => (isObject(tree) && isObject(tree.items) ? tree.items : {});

/** Pfade anwenden. Haken und Text eines inzwischen gelöschten Eintrags fallen weg, wie in der Datenbank. */
function applyPaths(tree: unknown, paths: SharePaths): unknown {
  let out = tree;
  for (const [p, v] of Object.entries(paths)) {
    const s = segments(p);
    if (s[0] === "items" && s.length > 2 && !(s[1]! in itemsOf(out))) continue;
    out = setPath(out, s, v);
  }
  return out;
}

export function readShareItems(tree: unknown): ShareItem[] {
  return Object.entries(itemsOf(tree))
    .flatMap(([key, v]) => {
      if (!isObject(v) || typeof v.text !== "string") return [];
      const section = typeof v.section === "string" ? cleanItemText(v.section) : "";
      return [{ key, text: cleanItemText(v.text), done: v.done === true, ...(section ? { section } : {}) }];
    })
    // Schlüssel sind zeitlich sortiert.
    .sort((a, b) => (a.key < b.key ? -1 : 1));
}

const titleOf = (tree: unknown) => (isObject(tree) && typeof tree.title === "string" && cleanItemText(tree.title)) || T.shared.badge;
/** Eine Liste gibt es nur mit Anlagezeitpunkt; ein Rest ohne ihn zählt wie auf der Webseite als fehlend. */
const exists = (tree: unknown) => isObject(tree) && tree.createdAt !== undefined;

const KEY_CHARS = "-0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdefghijklmnopqrstuvwxyz";

/** Schlüssel wie Firebase `push()`: Zeit in 8 Zeichen, dann Zufall; im selben Moment fortlaufend. */
export function createKeyMaker(now: () => number, random: (b: Uint8Array) => void): () => string {
  let last = -1;
  let tail: number[] = [];
  return () => {
    // Nie rückwärts, auch wenn die Uhr nachgestellt wird: Ein neuer Eintrag steht hinter dem vorigen.
    let t = Math.max(now(), last);
    if (t === last && tail.every((x) => x === 63)) t++;
    if (t === last) {
      let i = 11;
      while (tail[i] === 63) tail[i--] = 0;
      tail[i]!++;
    } else {
      const b = new Uint8Array(12);
      random(b);
      tail = Array.from(b, (x) => x % 64);
    }
    last = t;
    let head = "";
    for (let i = 0, r = t; i < 8; i++, r = Math.floor(r / 64)) head = KEY_CHARS[r % 64]! + head;
    return head + tail.map((x) => KEY_CHARS[x]!).join("");
  };
}

export interface SharedListState {
  title: string;
  items: ShareItem[];
  /** Inhalt bekannt (aus dem Netz oder vom letzten Mal) */
  loaded: boolean;
  /** Live verbunden */
  online: boolean;
  /** Zu diesem Link gibt es keine Liste */
  missing: boolean;
  /** Änderungen, die noch nicht im Web angekommen sind */
  pending: number;
}

interface ListDeps {
  kv: KeyValueStore;
  transport: ShareTransport;
  newKey(): string;
  onError(message: string): void;
  /** Bestätigter Stand hat sich geändert */
  onServer(id: string): void;
}

export class SharedList {
  private tree: unknown = null;
  private queue: SharePaths[] = [];
  private missing = false;
  private online = false;
  private live = 0;
  private active = true;
  private closed = false;
  private stop: (() => void) | null = null;
  private reconnect: ReturnType<typeof setTimeout> | null = null;
  private retry: ReturnType<typeof setTimeout> | null = null;
  private failures = 0;
  private sendFailures = 0;
  private flushing: Promise<void> | null = null;
  /** seit dem Absenden des laufenden Schreibvorgangs vom Strom gemeldete Pfade */
  private touched: string[][] = [];
  private acks = 0;
  private saving: Promise<void> = Promise.resolve();
  private saveQueued = false;
  private listeners = new Set<() => void>();
  private state: SharedListState = { title: "", items: [], loaded: false, online: false, missing: false, pending: 0 };
  /** Letzter Stand und offene Änderungen sind geladen. */
  readonly ready: Promise<void>;

  constructor(readonly id: string, private readonly deps: ListDeps) {
    this.ready = this.load();
  }

  getState = () => this.state;
  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => void this.listeners.delete(fn);
  };

  private emit() {
    const view = this.queue.reduce(applyPaths, this.tree);
    const loaded = exists(this.tree);
    this.state = { title: loaded ? titleOf(view) : "", items: loaded ? readShareItems(view) : [], loaded, online: this.online, missing: this.missing, pending: this.queue.length };
    for (const l of this.listeners) l();
  }

  private get kvKey() {
    return `share:${this.id}`;
  }

  private async load() {
    try {
      const raw = JSON.parse((await this.deps.kv.get(this.kvKey)) ?? "null") as { tree?: unknown; queue?: SharePaths[] } | null;
      if (raw && this.tree === null) this.tree = raw.tree ?? null;
      if (raw && Array.isArray(raw.queue)) this.queue = [...raw.queue, ...this.queue];
    } catch {
      // unlesbar: Der Stand kommt aus dem Netz
    }
    if (!this.closed) this.emit();
  }

  private save() {
    if (this.saveQueued) return;
    this.saveQueued = true;
    this.saving = this.saving.then(async () => {
      await this.ready;
      this.saveQueued = false;
      await this.deps.kv.set(this.kvKey, JSON.stringify({ tree: this.tree, queue: this.queue })).catch(() => undefined);
    });
  }

  // --- Bearbeiten ---------------------------------------------------------

  private change(paths: SharePaths): Outcome {
    if (!this.state.loaded) return { status: "blocked", message: T.shared.notLoaded };
    this.queue.push(paths);
    this.save();
    this.emit();
    void this.flush();
    return { status: "ok" };
  }

  setDone(key: string, done: boolean): Outcome {
    return this.change({ [`items/${key}/done`]: done });
  }

  /** Neuer Text; ein geleerter löscht den Eintrag. */
  setText(key: string, text: string): Outcome {
    const t = clip(text, SHARE_MAX_TEXT);
    return t ? this.change({ [`items/${key}/text`]: t }) : this.remove([key]);
  }

  setTitle(title: string): Outcome {
    const t = clip(title, SHARE_MAX_TITLE);
    return t ? this.change({ title: t }) : { status: "noop" };
  }

  add(texts: readonly string[]): Outcome {
    const clean = texts.map((t) => clip(t, SHARE_MAX_TEXT)).filter(Boolean);
    if (!clean.length) return { status: "noop" };
    const room = Math.max(0, SHARE_MAX_ITEMS - this.state.items.length);
    if (clean.length > room) return { status: "blocked", message: T.shared.full(SHARE_MAX_ITEMS) };
    return this.change(Object.fromEntries(clean.map((text) => [`items/${this.deps.newKey()}`, { text, done: false }])));
  }

  /** Löscht Einträge; das Ergebnis trägt `undo`, das sie an ihrer alten Stelle wieder anlegt. */
  remove(keys: readonly string[]): Outcome {
    const items = this.state.items.filter((i) => keys.includes(i.key));
    if (!items.length) return { status: "noop" };
    const o = this.change(Object.fromEntries(items.map((i) => [`items/${i.key}`, null])));
    if (o.status !== "ok") return o;
    return {
      status: "ok",
      message: T.shared.removed(items.length),
      undo: () => void this.change(Object.fromEntries(items.map(({ key, ...item }) => [`items/${key}`, item]))),
    };
  }

  removeDone(): Outcome {
    return this.remove(this.state.items.filter((i) => i.done).map((i) => i.key));
  }

  // --- Nachholen ----------------------------------------------------------

  /** Offene Änderungen der Reihe nach schreiben; ohne Netz später erneut. */
  flush(): Promise<void> {
    if (this.retry) clearTimeout(this.retry);
    this.retry = null;
    this.flushing ??= this.send().finally(() => {
      this.flushing = null;
      if (this.queue.length && !this.retry && !this.closed) void this.flush();
    });
    return this.flushing;
  }

  private async send() {
    await this.ready;
    while (this.queue.length && !this.closed) {
      const paths = this.queue[0]!;
      this.touched = [];
      const r = await this.deps.transport.patch(this.id, paths);
      if (this.closed) return;
      if (r.status === "offline") {
        this.retry = setTimeout(() => void this.flush(), delay(this.sendFailures++));
        return;
      }
      this.sendFailures = 0;
      this.queue.shift();
      if (r.status === "ok") {
        this.acks++;
        // Hat der Strom denselben Pfad inzwischen gemeldet, kennt er den jüngeren Stand (oder liefert ihn gleich).
        const open = Object.entries(paths).filter(([p]) => !this.touched.some((t) => overlaps(t, segments(p))));
        this.tree = applyPaths(this.tree, Object.fromEntries(open));
        if (this.online) this.deps.onServer(this.id);
      } else if (this.matters(paths)) this.deps.onError(this.missing ? T.shared.missing : T.shared.rejected);
      this.save();
      this.emit();
    }
  }

  /** Abgelehnt, obwohl es das Ziel noch gibt? Haken an einem anderswo gelöschten Eintrag sind belanglos. */
  private matters(paths: SharePaths) {
    return Object.keys(paths).some((p) => {
      const s = segments(p);
      return !(s[0] === "items" && s.length > 2 && !(s[1]! in itemsOf(this.tree)));
    });
  }

  // --- Verbindung ---------------------------------------------------------

  /** Live halten, solange die Liste offen ist; die Rückgabe beendet das. */
  open(): () => void {
    this.live++;
    this.connect();
    let done = false;
    return () => {
      if (done) return;
      done = true;
      this.live--;
      if (!this.live) this.disconnect();
    };
  }

  /** App im Vordergrund? Im Hintergrund hält sie keine Verbindung. */
  setActive(on: boolean) {
    this.active = on;
    if (on) this.connect();
    else this.disconnect();
  }

  close() {
    this.closed = true;
    this.disconnect();
    if (this.retry) clearTimeout(this.retry);
  }

  private connect() {
    if (this.stop || !this.live || !this.active || this.closed) return;
    if (this.reconnect) clearTimeout(this.reconnect);
    this.reconnect = null;
    this.stop = this.deps.transport.stream(this.id, (e) => this.onEvent(e));
  }

  private disconnect() {
    if (this.reconnect) clearTimeout(this.reconnect);
    this.reconnect = null;
    this.stop?.();
    this.stop = null;
    this.setOffline();
  }

  private setOffline() {
    if (!this.online) return;
    this.online = false;
    this.emit();
  }

  private onEvent(e: ShareEvent) {
    if (this.closed) return;
    if (e.type === "closed") {
      this.stop = null;
      this.setOffline();
      if (this.live && this.active) this.reconnect = setTimeout(() => this.connect(), delay(this.failures++));
      return;
    }
    const at = segments(e.path);
    // Ohne den ganzen Stand vom Anfang der Verbindung sagen einzelne Änderungen nichts.
    if (!this.online && at.length) return;
    const parts = e.type === "put" ? [[at, e.data] as const] : Object.entries(isObject(e.data) ? e.data : {}).map(([k, v]) => [[...at, ...segments(k)], v] as const);
    for (const [path, value] of parts) {
      this.touched.push([...path]);
      this.tree = setPath(this.tree, path, value);
    }
    const first = !this.online;
    this.online = true;
    this.failures = 0;
    this.confirmed();
    if (first) void this.flush();
  }

  /** `tree` ist gerade vom Server bestätigt. */
  private confirmed() {
    this.missing = !exists(this.tree);
    if (this.missing) this.tree = null;
    this.save();
    this.emit();
    if (!this.missing) this.deps.onServer(this.id);
  }

  /** Einmal abgleichen, ohne verbunden zu bleiben: Offenes nachholen, dann den Stand lesen. */
  async refresh(): Promise<void> {
    await this.flush();
    for (let i = 0; i < 3 && !this.closed && !this.online; i++) {
      const acks = this.acks;
      const r = await this.deps.transport.get(this.id);
      if (this.closed || this.online || r.status !== "ok") return;
      // Währenddessen geschrieben: Die Antwort kann älter sein.
      if (this.acks !== acks) continue;
      this.tree = r.value;
      this.confirmed();
      return;
    }
  }

  /** Stand aus einer gerade geprüften Antwort übernehmen (neu eingefügter Link). */
  seed(tree: unknown) {
    this.tree = tree;
    this.confirmed();
  }

  /** Bestätigter Stand für die Datei; offene Änderungen zählen noch nicht. */
  server(): { title: string; items: ShareItem[] } | null {
    return exists(this.tree) ? { title: titleOf(this.tree), items: readShareItems(this.tree) } : null;
  }
}

const clip = (text: string, max: number) => cleanItemText(text.replace(/\s+/g, " ")).slice(0, max).trim();
const delay = (n: number) => RETRY_MS[Math.min(n, RETRY_MS.length - 1)]!;
const overlaps = (a: readonly string[], b: readonly string[]) => a.slice(0, b.length).every((s, i) => s === b[i]);

export interface SharedListsOptions {
  repo: Repository;
  kv: KeyValueStore;
  transport: ShareTransport;
  random(b: Uint8Array): void;
  now?: () => number;
}

/** Alle geteilten Listen eines Aufgabenordners. */
export class SharedLists {
  private readonly lists = new Map<string, SharedList>();
  private readonly timers = new Map<string, ReturnType<typeof setTimeout>>();
  private readonly newKey: () => string;
  private readonly offRepo: () => void;
  private started = false;
  private active = true;
  private closed = false;
  /** Meldet abgelehnte Änderungen; setzt die Oberfläche. */
  onError: (message: string) => void = () => {};

  constructor(private readonly opts: SharedListsOptions) {
    this.newKey = createKeyMaker(opts.now ?? Date.now, opts.random);
    // Nach dem ersten Abgleich des Ordners einmal alle Listen abgleichen.
    this.offRepo = opts.repo.subscribe(() => {
      const s = opts.repo.getState();
      if (this.started || s.loading || s.unverified) return;
      this.started = true;
      void this.refreshAll();
    });
  }

  list(id: string): SharedList {
    let l = this.lists.get(id);
    if (!l) {
      l = new SharedList(id, {
        kv: this.opts.kv,
        transport: this.opts.transport,
        newKey: this.newKey,
        onError: (m) => this.onError(m),
        onServer: (x) => this.scheduleMirror(x),
      });
      l.setActive(this.active);
      this.lists.set(id, l);
    }
    return l;
  }

  private files(id?: string) {
    return sharedListsView(this.opts.repo.getState().index).filter((v) => v.task.fields.shareId && (!id || v.task.fields.shareId === id));
  }

  /** Jede Liste einmal abgleichen (Start, Zurückwechseln, Ziehen). Ohne geteilte Liste geht nichts ins Netz. */
  async refreshAll(): Promise<void> {
    const ids = new Set(this.files().map((v) => v.task.fields.shareId!));
    await Promise.all([...ids].map((id) => this.list(id).refresh()));
  }

  setActive(on: boolean) {
    if (this.active === on) return;
    this.active = on;
    for (const l of this.lists.values()) l.setActive(on);
    if (on && this.started) void this.refreshAll();
    // Im Hintergrund kann der Prozess enden: den Stand gleich in die Dateien schreiben.
    if (!on) for (const id of [...this.timers.keys()]) void this.mirror(id);
  }

  /** Link einfügen: Liste im Web prüfen, dann ihre Datei anlegen. Ein schon eingefügter Link öffnet die vorhandene. */
  async add(link: string): Promise<Outcome> {
    const id = parseShareLink(link);
    if (!id) return { status: "blocked", message: T.shared.badLink };
    const known = this.files(id)[0];
    if (known) return { status: "ok", ref: known.task.ref, message: T.shared.known };
    const r = await this.opts.transport.get(id);
    if (r.status === "offline") return { status: "error", message: T.shared.offlineAdd };
    if (r.status === "denied" || !exists(r.value)) return { status: "error", message: T.shared.missing };
    const list = this.list(id);
    await list.ready;
    list.seed(r.value);
    const s = list.server()!;
    return this.opts.repo.create({ title: s.title, kind: "shared-list", shareUrl: shareUrl(id), note: shareBody(s.items) });
  }

  private scheduleMirror(id: string) {
    const t = this.timers.get(id);
    if (t) clearTimeout(t);
    if (!this.active) return void this.mirror(id);
    this.timers.set(id, setTimeout(() => void this.mirror(id), MIRROR_MS));
  }

  private async mirror(id: string) {
    const t = this.timers.get(id);
    if (t) clearTimeout(t);
    this.timers.delete(id);
    const s = this.lists.get(id)?.server();
    if (!s || this.closed) return;
    // Mehrere Dateien mit demselben Link (Kopie im Ordner) bekommen denselben Stand.
    for (const v of this.files(id)) await this.opts.repo.mirrorShared(v.task.ref, s.title, shareBody(s.items));
  }

  close() {
    this.closed = true;
    this.offRepo();
    for (const t of this.timers.values()) clearTimeout(t);
    for (const l of this.lists.values()) l.close();
  }
}
