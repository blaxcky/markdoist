// Geteilte Listen (4.15): Link der Liste im Web (github.com/blaxcky/share-list) und ihr Abbild als Markdown.

export const SHARE_PAGE = "https://blaxcky.github.io/share-list/";

/**
 * Nummer der Liste aus einem Link, auch wenn er in einem Nachrichtentext steht; die zwölfstellige Nummer
 * allein gilt ebenfalls. null, wenn nichts davon passt.
 */
export function parseShareLink(text: string): string | null {
  const m = /share-list\/?(?:index\.html)?(?:\?[^\s#]*)?#\/?(\d{12})(?!\d)/i.exec(text) ?? /^\s*#?(\d{12})\s*$/.exec(text);
  return m ? m[1]! : null;
}

export const shareUrl = (id: string) => `${SHARE_PAGE}#${id}`;

/** Eintrag einer geteilten Liste; `key` ist sein Schlüssel im Web und bestimmt die Reihenfolge. */
export interface ShareItem {
  key: string;
  text: string;
  done: boolean;
  section?: string;
}

/** Nach Abschnitt gruppiert, in der Reihenfolge des ersten Auftretens; ohne Abschnitt zuerst (wie auf der Webseite). */
export function groupShareItems<T extends { section?: string }>(items: readonly T[]): { section: string; items: T[] }[] {
  const groups = new Map<string, T[]>([["", []]]);
  for (const i of items) {
    const g = groups.get(i.section ?? "");
    if (g) g.push(i);
    else groups.set(i.section ?? "", [i]);
  }
  return [...groups].filter(([, l]) => l.length).map(([section, l]) => ({ section, items: l }));
}

/**
 * Body der Markdown-Datei. Er hängt nur vom Stand im Web ab: Zwei Geräte mit demselben Stand schreiben
 * dieselben Bytes, die Ordner-Synchronisierung sieht dann keinen Konflikt.
 */
export function shareBody(items: readonly ShareItem[]): string {
  const parts = groupShareItems(items).map((g) => {
    const list = g.items.map((i) => `- [${i.done ? "x" : " "}] ${i.text}\n`).join("");
    return g.section ? `## ${g.section}\n\n${list}` : list;
  });
  return parts.join("\n");
}
