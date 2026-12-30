// Kleiner Ersatz für die Datenbank der geteilten Listen (4.15), nur für E2E-Tests.
// Kann, was die App nutzt: Liste lesen, Pfade ändern (PATCH), Änderungen als Ereignisstrom verfolgen.
// Eigenständig: node tools/share-server.mjs [port]  →  legt die Liste 482915730264 an.
import console from "node:console";
import { createServer } from "node:http";
import process from "node:process";

export const SAMPLE_ID = "482915730264";
const sample = () => ({
  title: "Wocheneinkauf",
  createdAt: 1,
  items: { "-A": { text: "Milch", done: false }, "-B": { text: "Äpfel", done: false, section: "Obst" }, "-C": { text: "Brot", done: false } },
});

function set(tree, [head, ...rest], value) {
  if (head === undefined) return value;
  const out = { ...(tree ?? {}) };
  const next = set(out[head], rest, value);
  if (next === null || (typeof next === "object" && !Object.keys(next).length)) delete out[head];
  else out[head] = next;
  return out;
}

export function startShareServer(port = 0, host = "127.0.0.1") {
  const lists = new Map([[SAMPLE_ID, sample()]]);
  const streams = new Map();
  const patch = (id, paths) => {
    const tree = lists.get(id);
    // Wie die Regeln der Datenbank: Haken und Text nur an vorhandenen Einträgen.
    if (!tree || Object.keys(paths).some((p) => p.split("/").length > 2 && !tree.items?.[p.split("/")[1]])) return false;
    lists.set(id, Object.entries(paths).reduce((t, [p, v]) => set(t, p.split("/"), v), tree));
    for (const res of streams.get(id) ?? []) res.write(`event: patch\ndata: ${JSON.stringify({ path: "/", data: paths })}\n\n`);
    return true;
  };
  const server = createServer(async (req, res) => {
    const id = /^\/lists\/(\d{12})\.json/.exec(req.url)?.[1];
    const json = (status, body) => res.writeHead(status, { "Content-Type": "application/json" }).end(JSON.stringify(body));
    if (!id) return json(401, { error: "Permission denied" });
    if (req.method === "PATCH") {
      let body = "";
      for await (const c of req) body += c;
      const paths = JSON.parse(body);
      return patch(id, paths) ? json(200, paths) : json(401, { error: "Permission denied" });
    }
    if (req.headers.accept !== "text/event-stream") return json(200, lists.get(id) ?? null);
    res.writeHead(200, { "Content-Type": "text/event-stream" });
    res.write(`event: put\ndata: ${JSON.stringify({ path: "/", data: lists.get(id) ?? null })}\n\n`);
    if (!streams.has(id)) streams.set(id, new Set());
    streams.get(id).add(res);
    res.on("close", () => streams.get(id).delete(res));
  });
  return new Promise((resolve) =>
    server.listen(port, host, () =>
      resolve({
        port: server.address().port,
        url: `http://${host}:${server.address().port}`,
        /** Änderung eines anderen, z. B. des Partners */
        patch: (paths, id = SAMPLE_ID) => patch(id, paths),
        items: (id = SAMPLE_ID) => Object.entries(lists.get(id)?.items ?? {}).sort(([a], [b]) => (a < b ? -1 : 1)).map(([, i]) => `${i.done ? "x" : " "} ${i.text}`),
        title: (id = SAMPLE_ID) => lists.get(id)?.title,
        close: () => (server.closeAllConnections(), new Promise((r) => server.close(r))),
      }),
    ),
  );
}

// Direkt gestartet (nicht aus einem Test geladen)
if (/share-server\.mjs$/.test(process.argv[1] ?? "")) {
  void startShareServer(Number(process.argv[2] ?? 9077), "0.0.0.0").then((s) => console.log(`Ersatzserver für geteilte Listen auf Port ${s.port}, Liste ${SAMPLE_ID}`));
}
