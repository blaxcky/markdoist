// Termine im Titel der Erfassung erkennen (4.14): „heute“, „bis Freitag“, „in 3 Tagen“ setzen die Frist,
// „jeden Tag“, „alle 2 Wochen“, „jeden Montag“ legen eine Serie an. Rein regelbasiert, ohne Netz.
import { describeRule, parseRule, type NewTaskInput, type SeriesSpec, type Temporal, type Weekday } from "@markdoist/core";
import { defaultForm, specFromForm, type RuleForm, type SimpleFreq } from "./ruleForm";

/** Eingabe der Erfassung, wie getippt; `ignored` sind abgewählte Fundstellen (klein geschrieben). */
export interface CaptureDraft {
  title: string;
  note: string;
  ignored: string[];
}

export interface QuickDate {
  /** erkannter Text, wie er im Titel steht */
  phrase: string;
  /** Position von `phrase` im Titel, für die Hervorhebung im Eingabefeld */
  at: number;
  /** Titel ohne den erkannten Text */
  title: string;
  /** Frist; bei einer Serie null, sie ergibt sich aus der Regel */
  due: Temporal.PlainDate | null;
  series: SeriesSpec | null;
  /** Beschreibung der Serie, z. B. „täglich“ */
  seriesText: string | null;
}

const WEEKDAYS: Record<string, Weekday> = { montag: "MO", dienstag: "TU", mittwoch: "WE", donnerstag: "TH", freitag: "FR", samstag: "SA", sonnabend: "SA", sonntag: "SU" };
const ORDER: Weekday[] = ["MO", "TU", "WE", "TH", "FR", "SA", "SU"];
const NUMBERS: Record<string, number> = { ein: 1, eine: 1, einem: 1, einer: 1, zwei: 2, drei: 3, vier: 4, fünf: 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10, elf: 11, zwölf: 12 };

// Wortgrenzen über Leerraum und Satzzeichen: \b kennt keine Umlaute, und „heute-journal“ oder ein Wort in
// Anführungszeichen oder Klammern soll kein Treffer sein.
const START = "(?:^|\\s)";
const END = "(?=$|[\\s,;:.!?])";
const WD = Object.keys(WEEKDAYS).join("|");
const PART = "(?:früh|morgen|vormittag|mittag|nachmittag|abend|nacht)";
const NUM = `(\\d{1,3}|${Object.keys(NUMBERS).join("|")})`;
const WD_LIST = `((?:${WD})s?(?:(?:\\s*,\\s*|\\s+und\\s+)(?:${WD})s?)*)`;
/** Tageszeit hinter dem Tag: Sie bleibt samt Tag im Titel, sonst ginge „Abend“ verloren. */
const WITH_PART = `(\\s*${PART})?`;

interface Hit {
  due?: Temporal.PlainDate;
  form?: RuleForm;
}
/** Muster, Auswertung und, falls vorhanden, Nummer der Gruppe mit der Tageszeit. */
type Matcher = [RegExp, (m: RegExpExecArray, today: Temporal.PlainDate) => Hit | null, number?];
// Gruppe 1 ist die ganze Fundstelle. Keine benannten Gruppen: Hermes (Android) liefert bei matchAll kein `groups`.
const rx = (body: string) => new RegExp(`${START}(${body})${END}`, "gi");

const num = (s: string): number => NUMBERS[s.toLowerCase()] ?? parseInt(s, 10);
const unitOf = (s: string) => ({ t: "days", w: "weeks", m: "months", j: "years" })[s[0]!.toLowerCase()] as "days" | "weeks" | "months" | "years";
const FREQ: Record<ReturnType<typeof unitOf>, SimpleFreq> = { days: "daily", weeks: "weekly", months: "monthly", years: "yearly" };

/** Regel wie im Wiederholungseditor; am Monatsende gilt der letzte Tag, damit kein Monat ausfällt. */
const form = (today: Temporal.PlainDate, freq: SimpleFreq, patch: Partial<RuleForm> = {}): Hit => ({ form: { ...defaultForm(today), freq, monthEnd: "last", ...patch } });

function weekly(today: Temporal.PlainDate, list: string, interval = 1): Hit {
  const weekdays = ORDER.filter((d) => list.toLowerCase().split(/\s*,\s*|\s+und\s+/).some((w) => WEEKDAYS[w.replace(/s$/, "")] === d));
  // Start am nächsten passenden Tag, damit „alle 2 Wochen am Dienstag“ nicht erst in der übernächsten Woche beginnt.
  let start = today;
  while (!weekdays.includes(ORDER[start.dayOfWeek - 1]!)) start = start.add({ days: 1 });
  return form(today, "weekly", { weekdays, interval, startDate: start.toString() });
}

function every(today: Temporal.PlainDate, interval: number, unit: ReturnType<typeof unitOf>, days?: string, monthDay?: string): Hit | null {
  if (interval < 1) return null;
  if (days) return unit === "weeks" ? weekly(today, days, interval) : null;
  if (!monthDay) return form(today, FREQ[unit], { interval });
  const day = parseInt(monthDay, 10);
  if (unit !== "months" || day < 1 || day > 31) return null;
  const start = today.day > day ? today.with({ day: 1 }).add({ months: 1 }) : today;
  return form(today, "monthly", { interval, monthDay: day, startDate: start.toString() });
}

const ON = `(?:(?:\\s+am)?\\s+${WD_LIST}|\\s+am\\s+(\\d{1,2})\\.)?`;
const SERIES: Matcher[] = [
  [rx(`jede[nrs]?\\s+(?:tag|(${PART}))`), (_, t) => form(t, "daily"), 2],
  [rx("täglich"), (_, t) => form(t, "daily")],
  [rx("(?:an\\s+)?jede[nm]\\s+werktag|werktags"), (_, t) => form(t, "weekdays")],
  [rx(`(?:an\\s+)?jede[nm]\\s+${WD_LIST}${WITH_PART}`), (m, t) => weekly(t, m[2]!), 3],
  [rx(`((?:${WD})s(?:(?:\\s*,\\s*|\\s+und\\s+)(?:${WD})s)*)`), (m, t) => weekly(t, m[2]!)],
  [rx(`jede[nrs]?\\s+(woche|monat|jahr)${ON}`), (m, t) => every(t, 1, unitOf(m[2]!), m[3], m[4])],
  [rx(`(wöchentlich|monatlich|jährlich)${ON}`), (m, t) => every(t, 1, unitOf(m[2]!), m[3], m[4])],
  [rx(`alle\\s+${NUM}\\s+(tage|wochen|monate|jahre)${ON}`), (m, t) => every(t, num(m[2]!), unitOf(m[3]!), m[4], m[5])],
];
const DATES: Matcher[] = [
  [rx(`(?:bis\\s+)?(heute|morgen|übermorgen)${WITH_PART}`), (m, t) => ({ due: t.add({ days: { heute: 0, morgen: 1, übermorgen: 2 }[m[2]!.toLowerCase()]! }) }), 3],
  // Der genannte Wochentag liegt immer in der Zukunft; für den laufenden Tag gibt es „heute“.
  [
    rx(`(?:bis\\s+(?:zum\\s+)?|am\\s+)?(?:(?:nächste|kommende|diese)[nm]\\s+)?(${WD})${WITH_PART}`),
    (m, t) => ({ due: t.add({ days: (ORDER.indexOf(WEEKDAYS[m[2]!.toLowerCase()]!) + 1 - t.dayOfWeek + 7) % 7 || 7 }) }),
    3,
  ],
  [
    rx(`in\\s+${NUM}\\s+(tag(?:en)?|wochen?|monat(?:en)?)`),
    (m, t) => {
      const n = num(m[2]!);
      return n < 1 ? null : { due: t.add({ [unitOf(m[3]!)]: n }) };
    },
  ],
];

const DAY_WORD = `(?:heute|morgen|übermorgen|${WD})`;
/** „von heute auf morgen“, „am Morgen“, „Protokoll vom Montag“, „Frau Sonntag“, „Montag bis Freitag“, „Montag, 14.12.“: kein eindeutiger Termin. */
const BLOCKED_BEFORE = new RegExp(
  `(?:^|\\s)(?:(?:von|vom|zum|auf|für|seit|ab|nach|vor|über|wie|und|oder|gegen|zwischen|guten|am|der|den|dem|das|die|ein|einen|jede[nrms]?|bis|tag|täglich|werktags|frau|herrn?|familie|\\d+\\.|(?:erste|zweite|dritte|vierte|letzte)[nrms]?)|${DAY_WORD}\\s*[,/–-]?)$`,
  "i",
);
const BLOCKED_AFTER = new RegExp(`^\\s*(?:(?:und|oder|bis|auf)${END}|[,/–-]?\\s*${DAY_WORD}${END}|,?\\s*(?:den\\s+)?\\d{1,2}\\.\\d)`, "i");

/** Titel ohne die Fundstelle; Satzzeichen, die nur sie abgetrennt haben, fallen mit weg. */
function without(before: string, after: string): string {
  let a = after.trim();
  const b = before.trimEnd();
  if (!b || /[,;:–-]$/.test(b)) a = a.replace(/^[\s,;:–-]+/, "");
  if (!a || /^[.!?]/.test(a)) return b.replace(/[\s,;:–-]+$/, "") + a;
  return !b || /^[,;:]/.test(a) ? b + a : `${b} ${a}`;
}

/** Erster erkannter Termin im Titel; Wiederholungen gehen einzelnen Tagen vor. Bleibt kein Titel übrig, gilt nichts. */
export function findQuickDate(title: string, today: Temporal.PlainDate, ignored: readonly string[] = []): QuickDate | null {
  for (const group of [SERIES, DATES]) {
    const found = group
      .flatMap(([re, build, part]) => [...title.matchAll(re)].map((m) => ({ m, build, keep: !!part && !!m[part], phrase: m[1]!, at: m.index + m[0].length - m[1]!.length })))
      .sort((a, b) => a.at - b.at || b.phrase.length - a.phrase.length);
    for (const { m, build, keep, phrase, at } of found) {
      if (ignored.includes(phrase.toLowerCase())) continue;
      const before = title.slice(0, at);
      const after = title.slice(at + phrase.length);
      if (BLOCKED_BEFORE.test(before.trimEnd()) || BLOCKED_AFTER.test(after)) continue;
      const hit = build(m as RegExpExecArray, today);
      if (!hit) continue;
      const rest = keep ? title.trim() : without(before, after);
      if (!/[\p{L}\p{N}]/u.test(rest)) continue;
      const series = hit.form ? specFromForm(hit.form) : null;
      const rule = series ? parseRule(series.rule) : null;
      return { phrase, at, title: rest, due: hit.due ?? null, series, seriesText: rule?.status === "ok" ? describeRule(rule.rule) : null };
    }
  }
  return null;
}

/** Abgewählte Fundstellen gelten, solange ihr Text im Titel steht; neu getippt werden sie wieder erkannt. */
export function keepIgnored(ignored: string[], title: string): string[] {
  const t = title.toLowerCase();
  return ignored.every((p) => t.includes(p)) ? ignored : ignored.filter((p) => t.includes(p));
}

/** Was die Erfassung anlegt: Titel ohne den erkannten Termin, dazu Frist oder Serie. */
export function captureTask(draft: CaptureDraft, today: Temporal.PlainDate): NewTaskInput {
  const q = findQuickDate(draft.title, today, draft.ignored);
  if (!q) return { title: draft.title.trim(), note: draft.note };
  return { title: q.title, note: draft.note, ...(q.series ? { series: q.series } : { due: q.due!.toString() }) };
}
