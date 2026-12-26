import { describe, expect, it } from "vitest";
import { clockAtLocal, readSeries, Temporal } from "@markdoist/core";
import { captureTask, findQuickDate, keepIgnored, MemoryAdapter, MemoryKeyValueStore, Repository } from "../src";

// Montag, 12.10.2026
const today = Temporal.PlainDate.from("2026-10-12");
const due = (title: string, day = today) => {
  const q = findQuickDate(title, day);
  return q ? [q.title, q.due?.toString() ?? q.series!.rule] : null;
};

describe("Termine im Titel erkennen (4.14)", () => {
  it.each([
    ["heute Müll rausbringen", "Müll rausbringen", "2026-10-12"],
    ["Müll rausbringen heute", "Müll rausbringen", "2026-10-12"],
    ["Müll HEUTE rausbringen", "Müll rausbringen", "2026-10-12"],
    ["Heute: Müll rausbringen", "Müll rausbringen", "2026-10-12"],
    ["Müll rausbringen, heute!", "Müll rausbringen!", "2026-10-12"],
    ["  heute   Müll  ", "Müll", "2026-10-12"],
    ["Morgen einkaufen", "einkaufen", "2026-10-13"],
    ["Übermorgen einkaufen", "einkaufen", "2026-10-14"],
    ["Steuer bis Freitag abgeben", "Steuer abgeben", "2026-10-16"],
    ["Zahnarzt am Montag", "Zahnarzt", "2026-10-19"],
    ["nächsten Dienstag Zahnarzt", "Zahnarzt", "2026-10-13"],
    ["in 3 Tagen anrufen", "anrufen", "2026-10-15"],
    ["Anrufen in zwei Wochen", "Anrufen", "2026-10-26"],
    ["Reifen in einem Monat wechseln", "Reifen wechseln", "2026-11-12"],
    // Die Tageszeit ginge sonst verloren.
    ["heute Abend kochen", "heute Abend kochen", "2026-10-12"],
    ["Freitagabend Kino", "Freitagabend Kino", "2026-10-16"],
  ])("%s", (input, title, date) => expect(due(input)).toEqual([title, date]));

  it.each([
    ["jeden Tag Tabletten nehmen", "Tabletten nehmen", "FREQ=DAILY"],
    ["Tabletten täglich nehmen", "Tabletten nehmen", "FREQ=DAILY"],
    ["Jeden Abend lüften", "Jeden Abend lüften", "FREQ=DAILY"],
    ["Mails werktags sichten", "Mails sichten", "FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR"],
    ["jede Woche putzen", "putzen", "FREQ=WEEKLY;BYDAY=MO"],
    ["jeden Mittwoch und Freitag Sport", "Sport", "FREQ=WEEKLY;BYDAY=WE,FR"],
    ["mittwochs Sport", "Sport", "FREQ=WEEKLY;BYDAY=WE"],
    ["alle 2 Wochen am Donnerstag putzen", "putzen", "FREQ=WEEKLY;INTERVAL=2;BYDAY=TH"],
    ["Blumen gießen alle drei Tage", "Blumen gießen", "FREQ=DAILY;INTERVAL=3"],
    ["Miete jeden Monat am 1. zahlen", "Miete zahlen", "FREQ=MONTHLY;BYMONTHDAY=1"],
    ["jährlich Heizung warten", "Heizung warten", "FREQ=YEARLY;BYMONTH=10;BYMONTHDAY=12"],
  ])("%s", (input, title, rule) => expect(due(input)).toEqual([title, rule]));

  it.each([
    "heute",
    "heute-journal ansehen",
    "Buch „Heute“ kaufen",
    "Bericht (heute) senden",
    "Frau Sonntag anrufen",
    "heutige Post öffnen",
    "Guten Morgen sagen",
    "Am Morgen lüften",
    "Protokoll vom Montag lesen",
    "Montag und Dienstag frei nehmen",
    "Montag bis Freitag Vertretung",
    "Montag, 14.12. Zahnarzt",
    "Von heute auf morgen umziehen",
    "Bericht vom letzten Freitag",
    "jeden ersten Montag im Monat Treffen",
    "in 0 Tagen",
    "Steuer: Belege sammeln?",
  ])("kein Treffer: %s", (input) => expect(due(input)).toBeNull());

  it("ein Wochentag meint nie den laufenden Tag; am Monatsende fällt kein Monat aus", () => {
    expect(due("Sonntag backen", Temporal.PlainDate.from("2026-10-18"))![1]).toBe("2026-10-25");
    expect(due("jeden Monat sichern", Temporal.PlainDate.from("2026-10-31"))![1]).toBe("FREQ=MONTHLY;BYMONTHDAY=-1");
  });

  it("nennt die Stelle im Titel, ohne den Leerraum davor", () => {
    for (const title of ["heute Müll", "Müll  heute", "Müll bis Freitag weg", "Übung jeden Tag"]) {
      const q = findQuickDate(title, today)!;
      expect(title.slice(q.at, q.at + q.phrase.length)).toBe(q.phrase);
      expect(q.phrase).toBe(q.phrase.trim());
    }
  });

  it("abgewählt bleibt der Text im Titel; nach dem Löschen gilt die Erkennung wieder", () => {
    const draft = { title: "Heute Show sehen", note: "", ignored: ["heute"] };
    expect(captureTask(draft, today)).toEqual({ title: "Heute Show sehen", note: "" });
    expect(keepIgnored(["heute"], "Heut")).toEqual([]);
    expect(findQuickDate("heute jeden Tag üben", today, ["jeden tag"])?.phrase).toBe("heute");
  });
});

describe("Erfassen mit erkanntem Termin", () => {
  const setup = async () => {
    const adapter = new MemoryAdapter();
    const repo = new Repository({ adapter, kv: new MemoryKeyValueStore(), folder: "f", clock: () => clockAtLocal("2026-10-12T10:00", "Europe/Berlin") });
    await repo.open();
    return { adapter, repo };
  };
  const add = async (title: string) => {
    const s = await setup();
    const r = await s.repo.create(captureTask({ title, note: "Notiz", ignored: [] }, today));
    expect(r.status).toBe("ok");
    return s;
  };

  it("„heute“ schreibt die Frist, inbox bleibt", async () => {
    const { adapter } = await add("heute Müll rausbringen");
    const text = adapter.tasks.get("Müll rausbringen.md")!.text;
    expect(text).toContain("title: Müll rausbringen\n");
    expect(text).toContain("due: 2026-10-12\n");
    expect(text).toContain("inbox: true\n");
    expect(text).not.toContain("recurrence");
  });

  it("„jeden Tag“ legt Aufgabe und aktive Serie in einem Schritt an; ein Rückgängig entfernt beides", async () => {
    const { adapter, repo } = await add("jeden Tag Tabletten nehmen");
    expect([...adapter.tasks.keys()]).toEqual(["Tabletten nehmen.md"]);
    const v = repo.getState().index.tasks[0]!;
    expect(v.task.data).toMatchObject({ due: "2026-10-12", inbox: true, recurrence: "FREQ=DAILY", recurrence_instance: "2026-10-12", recurrence_anchor: "calendar", recurrence_field: "due" });
    expect(v.task.body).toBe("Notiz\n");
    expect(readSeries(v.task)?.phase).toBe("active");
    expect(repo.getState().undo).toHaveLength(1);
    expect((await repo.undo()).status).toBe("ok");
    expect(adapter.tasks.size).toBe(0);
  });

  it("Serie an einem anderen Wochentag beginnt am nächsten passenden Tag", async () => {
    const { repo } = await add("alle 2 Wochen am Donnerstag putzen");
    expect(repo.getState().index.tasks[0]!.task.data).toMatchObject({ due: "2026-10-15", recurrence_start: "2026-10-15" });
  });

  it("eine ungültige Regel schreibt nichts", async () => {
    const { adapter, repo } = await setup();
    const r = await repo.create({ title: "X", series: { rule: "FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=30", anchor: "calendar", field: "due", start: "2026-10-12", offsetDays: null } });
    expect(r.status).toBe("blocked");
    expect(adapter.tasks.size).toBe(0);
  });
});
