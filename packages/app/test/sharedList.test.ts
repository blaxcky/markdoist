import { afterEach, describe, expect, it, vi } from "vitest";
import { clockAtLocal, inboxView, allOpenView, listProgress, listsView, search, sharedListsView } from "@markdoist/core";
import {
  createKeyMaker,
  createShareTransport,
  MemoryAdapter,
  MemoryKeyValueStore,
  parseEvent,
  readShareItems,
  Repository,
  setPath,
  SHARE_MAX_ITEMS,
  SharedLists,
  sideCollections,
  type ShareEvent,
  type SharePaths,
  type ShareResult,
  type ShareTransport,
} from "../src";

const TZ = "Europe/Berlin";
const ID = "482915730264";
const LINK = `https://blaxcky.github.io/share-list/#${ID}`;

/** Nachbau der Datenbank samt der Regeln, auf die es ankommt. */
class FakeWeb implements ShareTransport {
  trees = new Map<string, unknown>();
  streams = new Map<string, Set<(e: ShareEvent) => void>>();
  offline = false;
  calls = 0;
  /** hält Schreibvorgänge an, bis der Test sie freigibt */
  gate: Promise<void> | null = null;

  constructor(items: Record<string, unknown> = { "-A": { text: "Milch", done: false }, "-B": { text: "Äpfel", done: false, section: "Obst" } }) {
    this.trees.set(ID, { title: "Wocheneinkauf", createdAt: 1, items });
  }
  async get(id: string): Promise<ShareResult> {
    this.calls++;
    return this.offline ? { status: "offline" } : { status: "ok", value: this.trees.get(id) ?? null };
  }
  async patch(id: string, paths: SharePaths): Promise<ShareResult> {
    this.calls++;
    await this.gate;
    if (this.offline) return { status: "offline" };
    const tree = this.trees.get(id) as { items?: Record<string, unknown> } | undefined;
    if (!tree) return { status: "denied" };
    for (const p of Object.keys(paths)) {
      const s = p.split("/");
      if (s.length > 2 && !tree.items?.[s[1]!]) return { status: "denied" };
    }
    this.partner(paths, id);
    return { status: "ok", value: paths };
  }
  /** Änderung im Web, z. B. durch den Partner */
  partner(paths: SharePaths, id = ID) {
    let t = this.trees.get(id);
    for (const [p, v] of Object.entries(paths)) t = setPath(t, p.split("/"), v);
    this.trees.set(id, t);
    for (const fn of this.streams.get(id) ?? []) fn({ type: "patch", path: "/", data: paths });
  }
  stream(id: string, fn: (e: ShareEvent) => void) {
    if (this.offline) {
      const t = setTimeout(() => fn({ type: "closed" }), 0);
      return () => clearTimeout(t);
    }
    const set = this.streams.get(id) ?? new Set();
    this.streams.set(id, set);
    set.add(fn);
    queueMicrotask(() => set.has(fn) && fn({ type: "put", path: "/", data: this.trees.get(id) ?? null }));
    return () => void set.delete(fn);
  }
  drop() {
    this.offline = true;
    const all = [...this.streams.values()].flatMap((s) => [...s]);
    this.streams.clear();
    for (const fn of all) fn({ type: "closed" });
  }
  items() {
    return readShareItems(this.trees.get(ID));
  }
}

let seed = 0;
const random = (b: Uint8Array) => {
  for (let i = 0; i < b.length; i++) b[i] = (seed++ * 7 + i) % 256;
};
const open: { close(): void }[] = [];
async function setup(web = new FakeWeb(), adapter = new MemoryAdapter(), kv = new MemoryKeyValueStore()) {
  const repo = new Repository({ adapter, kv, folder: "test", clock: () => clockAtLocal("2026-12-30T10:00", TZ), random });
  const shared = new SharedLists({ repo, kv, transport: web, random });
  open.push(shared);
  const errors: string[] = [];
  shared.onError = (m) => errors.push(m);
  await repo.open();
  return { repo, shared, web, adapter, kv, errors };
}
const settle = (ms = 20) => new Promise((r) => setTimeout(r, ms));
const file = (a: MemoryAdapter, name = "Wocheneinkauf.md") => a.tasks.get(name)!.text;
const until = (fn: () => void) => vi.waitFor(fn, { timeout: 4000, interval: 20 });

afterEach(() => {
  for (const o of open.splice(0)) o.close();
});

describe("Geteilte Listen (4.15)", () => {
  it("Link einfügen legt eine Datei mit Titel, Link und Einträgen an", async () => {
    const { repo, shared, adapter } = await setup();
    const o = await shared.add(`Schau mal: ${LINK} 🛒`);
    expect(o.status).toBe("ok");
    const text = file(adapter);
    expect(text).toContain("title: Wocheneinkauf\nkind: shared-list\n");
    expect(text).toContain(LINK);
    expect(text).toContain("inbox: false");
    expect(text.endsWith("---\n- [ ] Milch\n\n## Obst\n\n- [ ] Äpfel\n")).toBe(true);
    const idx = repo.getState().index;
    const v = sharedListsView(idx)[0]!;
    expect(v.task.fields.shareId).toBe(ID);
    expect(listProgress(v)).toEqual({ done: 0, total: 2, open: 2 });
    // Nur im eigenen Bereich und in der Suche, nicht unter Aufgaben oder Listen.
    expect([...inboxView(idx, TZ), ...allOpenView(idx, TZ), ...listsView(idx)]).toEqual([]);
    expect(search(idx, "Äpfel")).toHaveLength(1);
    expect(sideCollections(idx).shared).toEqual({ total: 1, summary: "1", kids: [{ ref: v.task.ref, title: "Wocheneinkauf", meta: "2" }] });
  });

  it("falscher Link, fehlende Liste, kein Netz und doppelter Link", async () => {
    const { shared, web, adapter } = await setup();
    expect((await shared.add("https://example.org/#482915730264")).status).toBe("blocked");
    expect((await shared.add("111111111111")).status).toBe("error");
    web.offline = true;
    expect((await shared.add(LINK)).status).toBe("error");
    expect(adapter.tasks.size).toBe(0);
    web.offline = false;
    const first = await shared.add(LINK);
    const again = await shared.add(ID);
    expect(again.status === "ok" && first.status === "ok" && again.ref === first.ref).toBe(true);
    expect(adapter.tasks.size).toBe(1);
  });

  it("Abhaken, Eintragen, Ändern und Umbenennen landen im Web und in der Datei", async () => {
    const { shared, web, adapter } = await setup();
    await shared.add(LINK);
    const before = file(adapter);
    const list = shared.list(ID);
    list.open();
    await until(() => expect(list.getState().online).toBe(true));
    list.setDone("-A", true);
    expect(list.getState().items[0]!.done).toBe(true); // sofort sichtbar
    list.add(["Brot", "  ", "2\nEier"]);
    list.setText("-B", "Birnen");
    list.setTitle("Samstag");
    await until(() => expect(list.getState().pending).toBe(0));
    expect(web.items().map((i) => [i.text, i.done, i.section])).toEqual([
      ["Milch", true, undefined],
      ["Birnen", false, "Obst"],
      ["Brot", false, undefined],
      ["2 Eier", false, undefined],
    ]);
    await until(() => expect(file(adapter).endsWith("---\n- [x] Milch\n- [ ] Brot\n- [ ] 2 Eier\n\n## Obst\n\n- [ ] Birnen\n")).toBe(true));
    expect(file(adapter)).toContain("title: Samstag\n");
    const modified = (t: string) => /dateModified: .*/.exec(t)![0];
    expect(modified(file(adapter))).toBe(modified(before));
  });

  it("Änderungen des Partners erscheinen live; der Verlauf bleibt davon frei", async () => {
    const { repo, shared, web, adapter } = await setup();
    await shared.add(LINK);
    const undo = repo.getState().undo.length;
    const list = shared.list(ID);
    list.open();
    await until(() => expect(list.getState().online).toBe(true));
    web.partner({ "items/-A/done": true, "items/-C": { text: "Käse", done: false } });
    expect(list.getState().items.map((i) => [i.text, i.done])).toEqual([["Milch", true], ["Äpfel", false], ["Käse", false]]);
    await until(() => expect(file(adapter)).toContain("- [ ] Käse\n"));
    expect(repo.getState().undo.length).toBe(undo);
  });

  it("löscht mit Rückgängig an der alten Stelle", async () => {
    const { shared, web } = await setup();
    await shared.add(LINK);
    const list = shared.list(ID);
    list.setDone("-A", true);
    const o = list.removeDone();
    await until(() => expect(web.items().map((i) => i.text)).toEqual(["Äpfel"]));
    if (o.status !== "ok") throw new Error();
    o.undo!();
    await until(() => expect(web.items().map((i) => [i.text, i.done])).toEqual([["Milch", true], ["Äpfel", false]]));
    expect(list.setText("-A", "  ").status).toBe("ok"); // geleerter Text löscht
    expect(list.getState().items.map((i) => i.text)).toEqual(["Äpfel"]);
  });

  it("ohne Netz: Änderungen überstehen einen Neustart und werden nachgeholt", async () => {
    const first = await setup();
    await first.shared.add(LINK);
    first.web.offline = true;
    const list = first.shared.list(ID);
    list.open();
    list.setDone("-A", true);
    list.add(["Brot"]);
    await settle();
    expect(list.getState()).toMatchObject({ online: false, pending: 2, loaded: true });
    expect(first.web.items()).toHaveLength(2);
    expect(file(first.adapter)).toContain("- [ ] Milch"); // die Datei zeigt nur Bestätigtes
    first.shared.close();
    first.repo.close();

    // Neustart, noch immer ohne Netz: letzter Stand samt eigener Änderungen
    const second = await setup(first.web, first.adapter, first.kv);
    const again = second.shared.list(ID);
    await again.ready;
    expect(again.getState().items.map((i) => [i.text, i.done])).toEqual([["Milch", true], ["Äpfel", false], ["Brot", false]]);
    first.web.offline = false;
    first.web.partner({ "items/-B/done": true });
    await second.shared.refreshAll();
    expect(first.web.items().map((i) => [i.text, i.done])).toEqual([["Milch", true], ["Äpfel", true], ["Brot", false]]);
    expect(again.getState().pending).toBe(0);
    await until(() => expect(file(first.adapter)).toContain("- [x] Milch\n- [ ] Brot\n\n## Obst\n\n- [x] Äpfel\n"));
  });

  it("Verbindung reißt ab: verbindet neu und sendet Offenes", async () => {
    const { shared, web } = await setup();
    await shared.add(LINK);
    const list = shared.list(ID);
    list.open();
    await until(() => expect(list.getState().online).toBe(true));
    web.drop();
    expect(list.getState().online).toBe(false);
    list.setDone("-B", true);
    await settle();
    web.offline = false;
    await until(() => expect(list.getState()).toMatchObject({ online: true, pending: 0 }));
    expect(web.items()[1]!.done).toBe(true);
  });

  it("Haken an einem vom Partner gelöschten Eintrag fällt still weg", async () => {
    const { shared, web, errors } = await setup();
    await shared.add(LINK);
    const list = shared.list(ID);
    web.offline = true;
    list.setDone("-A", true);
    await settle();
    web.offline = false;
    web.partner({ "items/-A": null });
    list.open();
    await until(() => expect(list.getState()).toMatchObject({ online: true, pending: 0 }));
    expect(list.getState().items.map((i) => i.text)).toEqual(["Äpfel"]);
    expect(errors).toEqual([]);
  });

  it("eine jüngere Änderung aus dem Strom gewinnt gegen die eigene Bestätigung", async () => {
    const { shared, web } = await setup();
    await shared.add(LINK);
    const list = shared.list(ID);
    list.open();
    await until(() => expect(list.getState().online).toBe(true));
    // Die Antwort auf den eigenen Haken kommt erst, nachdem der Partner ihn wieder entfernt hat.
    const patch = web.patch.bind(web);
    web.patch = async (id, paths) => {
      const r = await patch(id, paths);
      web.partner({ "items/-A/done": false });
      return r;
    };
    list.setDone("-A", true);
    await until(() => expect(list.getState().pending).toBe(0));
    expect(list.getState().items[0]!.done).toBe(false);
  });

  it("Liste im Web gelöscht: Meldung, Datei bleibt", async () => {
    const { shared, web, adapter } = await setup();
    await shared.add(LINK);
    const before = file(adapter);
    web.trees.delete(ID);
    const list = shared.list(ID);
    list.open();
    await until(() => expect(list.getState().missing).toBe(true));
    await settle(700);
    expect(file(adapter)).toBe(before);
  });

  it("gleicher Stand ergibt auf zwei Geräten dieselbe Datei und schreibt nicht erneut", async () => {
    const a = await setup();
    await a.shared.add(LINK);
    const copy = new MemoryAdapter();
    copy.external("Wocheneinkauf.md", file(a.adapter));
    const b = await setup(a.web, copy);
    a.web.partner({ "items/-C": { text: "Käse", done: true } });
    await Promise.all([a.shared.refreshAll(), b.shared.refreshAll()]);
    await until(() => expect(file(a.adapter)).toContain("Käse"));
    await until(() => expect(file(copy)).toBe(file(a.adapter)));
    const write = vi.spyOn(copy, "write");
    await b.shared.refreshAll();
    await settle(700);
    expect(write).not.toHaveBeenCalled();
  });

  it("ohne geteilte Liste geht nichts ins Netz; im Hintergrund keine Verbindung", async () => {
    const { shared, web } = await setup();
    await shared.refreshAll();
    expect(web.calls).toBe(0);
    await shared.add(LINK);
    const list = shared.list(ID);
    const close = list.open();
    await until(() => expect(web.streams.get(ID)!.size).toBe(1));
    shared.setActive(false);
    expect(web.streams.get(ID)!.size).toBe(0);
    shared.setActive(true);
    await until(() => expect(web.streams.get(ID)!.size).toBe(1));
    close();
    expect(web.streams.get(ID)!.size).toBe(0);
  });

  it("Obergrenze der Einträge", async () => {
    const items = Object.fromEntries(Array.from({ length: SHARE_MAX_ITEMS - 1 }, (_, i) => [`-${String(i).padStart(4, "0")}`, { text: `E${i}`, done: false }]));
    const { shared } = await setup(new FakeWeb(items));
    await shared.add(LINK);
    const list = shared.list(ID);
    expect(list.add(["a", "b"]).status).toBe("blocked");
    expect(list.add(["a"]).status).toBe("ok");
    expect(list.getState().items.at(-1)!.text).toBe("a");
  });
});

describe("Verbindung zur Datenbank (4.15)", () => {
  it("Schlüssel wachsen auch im selben Moment und bei zurückgestellter Uhr", () => {
    let now = 1_798_633_189_731;
    const next = createKeyMaker(() => now, (b) => b.fill(63));
    const keys = [next(), next(), next()];
    now -= 5000;
    keys.push(next());
    now += 60_000;
    keys.push(next());
    expect(keys.every((k) => k.length === 20)).toBe(true);
    expect([...keys].sort((a, b) => (a < b ? -1 : 1))).toEqual(keys);
    expect(new Set(keys).size).toBe(5);
  });

  it("liest Ereignisse", () => {
    expect(parseEvent('event: put\ndata: {"path":"/","data":null}')).toEqual({ type: "put", path: "/", data: null });
    expect(parseEvent("event: keep-alive\ndata: null")).toBeNull();
    expect(parseEvent("event: cancel\ndata: null")).toBe("end");
    expect(parseEvent("event: put\ndata: kaputt")).toBeNull();
  });

  it("setzt Ereignisse zusammen, auch mitten im Umlaut geteilt, und schließt bei Stille", async () => {
    const bytes = new TextEncoder().encode('event: put\ndata: {"path":"/","data":{"title":"Äpfel"}}\n\nevent: keep-alive\ndata: null\n\n');
    const cut = bytes.indexOf(0xc3) + 1;
    const chunks = [bytes.slice(0, cut), bytes.slice(cut)];
    const events: ShareEvent[] = [];
    const t = createShareTransport({
      idleMs: 30,
      fetch: async (_url, init) => ({
        ok: true,
        status: 200,
        json: async () => null,
        body: { getReader: () => ({ read: () => (chunks.length ? Promise.resolve({ done: false, value: chunks.shift()! }) : new Promise((_, no) => init.signal!.addEventListener("abort", () => no(new Error("abort"))))) }) },
      }),
    });
    t.stream(ID, (e) => events.push(e));
    await until(() => expect(events).toEqual([{ type: "put", path: "/", data: { title: "Äpfel" } }, { type: "closed" }]));
  });

  it("ordnet Fehler zu und nimmt nur Listennummern", async () => {
    const urls: string[] = [];
    let status = 401;
    const t = createShareTransport({
      base: "http://127.0.0.1:9000?ns=demo",
      fetch: async (url) => {
        urls.push(url);
        if (!status) throw new Error("weg");
        return { ok: false, status, json: async () => null, body: null };
      },
    });
    expect((await t.patch(ID, {})).status).toBe("denied");
    status = 503;
    expect((await t.patch(ID, {})).status).toBe("offline");
    status = 0;
    expect((await t.get(ID)).status).toBe("offline");
    expect(urls[0]).toBe(`http://127.0.0.1:9000/lists/${ID}.json?ns=demo`);
    await expect(t.get("../x")).rejects.toThrow();
  });
});
