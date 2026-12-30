// Verbindung zur Datenbank der geteilten Listen (4.15): Firebase Realtime Database über HTTP.
// Lesen, mehrere Pfade in einem Schritt schreiben und Änderungen als Ereignisstrom (SSE) verfolgen.

export const SHARE_DATABASE = "https://share-list-b8764-default-rtdb.europe-west1.firebasedatabase.app";

/** Geänderte Pfade innerhalb einer Liste, z. B. `items/<Schlüssel>/done`; null löscht. */
export type SharePaths = Record<string, unknown>;

/** offline: später erneut versuchen · denied: Die Datenbank lehnt genau diese Änderung ab */
export type ShareResult = { status: "ok"; value: unknown } | { status: "offline" } | { status: "denied" };

export type ShareEvent = { type: "put" | "patch"; path: string; data: unknown } | { type: "closed" };

export interface ShareTransport {
  get(id: string): Promise<ShareResult>;
  patch(id: string, paths: SharePaths): Promise<ShareResult>;
  /** Meldet erst den ganzen Stand (`put` auf `/`), dann jede Änderung. Nach `closed` kommt nichts mehr. */
  stream(id: string, onEvent: (e: ShareEvent) => void): () => void;
}

interface StreamResponse {
  ok: boolean;
  status: number;
  json(): Promise<unknown>;
  body: { getReader(): { read(): Promise<{ done: boolean; value?: Uint8Array }> } } | null;
}
export type ShareFetch = (url: string, init: { method?: string; headers?: Record<string, string>; body?: string; signal?: AbortSignal }) => Promise<StreamResponse>;

export interface ShareTransportOptions {
  fetch: ShareFetch;
  /** Adresse der Datenbank; eine Query (`?ns=…` des Firebase-Emulators) bleibt erhalten */
  base?: string;
  requestMs?: number;
  /** So lange darf der Strom schweigen; die Datenbank meldet sich sonst alle 30 s. */
  idleMs?: number;
}

export function createShareTransport({ fetch, base = SHARE_DATABASE, requestMs = 15_000, idleMs = 50_000 }: ShareTransportOptions): ShareTransport {
  const [origin, query] = base.split("?");
  const url = (id: string) => {
    // Nur Nummern der Webseite: So lässt sich über die Brücke am Desktop nichts anderes ansprechen.
    if (!/^\d{12}$/.test(id)) throw new Error("Ungültige Listennummer");
    return `${origin!.replace(/\/$/, "")}/lists/${id}.json${query ? `?${query}` : ""}`;
  };

  const request = async (id: string, init: { method?: string; body?: string }): Promise<ShareResult> => {
    const target = url(id);
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), requestMs);
    try {
      const res = await fetch(target, { ...init, headers: { "Content-Type": "application/json" }, signal: ctrl.signal });
      if (res.ok) return { status: "ok", value: await res.json() };
      return res.status >= 500 || res.status === 408 || res.status === 429 ? { status: "offline" } : { status: "denied" };
    } catch {
      return { status: "offline" };
    } finally {
      clearTimeout(timer);
    }
  };

  return {
    get: (id) => request(id, {}),
    patch: (id, paths) => request(id, { method: "PATCH", body: JSON.stringify(paths) }),
    stream(id, onEvent) {
      const target = url(id);
      const ctrl = new AbortController();
      let open = true;
      let idle: ReturnType<typeof setTimeout>;
      const close = () => {
        if (!open) return;
        open = false;
        clearTimeout(idle);
        ctrl.abort();
        onEvent({ type: "closed" });
      };
      const alive = () => {
        clearTimeout(idle);
        idle = setTimeout(close, idleMs);
      };
      alive();
      void (async () => {
        try {
          const res = await fetch(target, { headers: { Accept: "text/event-stream" }, signal: ctrl.signal });
          if (!res.ok || !res.body) return;
          const reader = res.body.getReader();
          const decoder = new TextDecoder();
          let buffer = "";
          for (;;) {
            const { done, value } = await reader.read();
            if (done || !open) return;
            alive();
            buffer += decoder.decode(value, { stream: true });
            const blocks = buffer.split(/\r?\n\r?\n/);
            buffer = blocks.pop()!;
            for (const b of blocks) {
              const e = parseEvent(b);
              if (e === "end") return;
              if (e && open) onEvent(e);
            }
          }
        } catch {
          // abgebrochen oder Netz weg: unten schließen, der Aufrufer verbindet neu
        } finally {
          close();
        }
      })();
      return () => {
        open = false;
        clearTimeout(idle);
        ctrl.abort();
      };
    },
  };
}

/** Ein SSE-Block; „end“ bei `cancel`/`auth_revoked`, null bei `keep-alive` und Unbekanntem. */
export function parseEvent(block: string): Exclude<ShareEvent, { type: "closed" }> | "end" | null {
  let type = "";
  const data: string[] = [];
  for (const line of block.split(/\r?\n/)) {
    if (line.startsWith("event:")) type = line.slice(6).trim();
    else if (line.startsWith("data:")) data.push(line.slice(5).trim());
  }
  if (type === "cancel" || type === "auth_revoked") return "end";
  if (type !== "put" && type !== "patch") return null;
  try {
    const v = JSON.parse(data.join("\n")) as { path?: unknown; data?: unknown };
    return typeof v?.path === "string" ? { type, path: v.path, data: v.data ?? null } : null;
  } catch {
    return null;
  }
}
