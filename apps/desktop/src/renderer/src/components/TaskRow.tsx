import { useEffect, useRef, useState } from "react";
import type { TaskView } from "@markdoist/core";
import { COMPLETE_COLLAPSE_MS, COMPLETE_FADE_MS, T, type CompletionPhase } from "@markdoist/app";
import { reducedMotion } from "../completion";
import { EASE_MOVE } from "../motion";
import { inInbox, Temporal } from "@markdoist/core";
import { dueLabel, scheduledText } from "../format";
import { IconCalendar, IconComment, IconDots, IconInbox, IconPencil, IconRepeat, IconTrash, IconWarning, IconDone } from "./Icons";
import { Menu, MenuItem } from "./Menu";

interface Props {
  view: TaskView;
  selected: boolean;
  /** gerade erfasst: leuchtet kurz auf */
  fresh?: boolean;
  /** ruhige Zeile (4.5, Einstellung): Angaben rechts, Aktionen in der Zeile */
  quiet?: boolean;
  /** Ansicht „Heute“: Die ruhige Zeile lässt dort das Wort „Heute“ weg */
  inToday?: boolean;
  today: Temporal.PlainDate;
  tz: string;
  /** Abhak-Ablauf: Zielzustand zeigen bzw. ausblenden und einklappen */
  phase?: CompletionPhase;
  onLeft?(): void;
  onSelect(): void;
  onToggle(): void;
  /** Detail öffnen und ein Feld fokussieren */
  onEdit(field?: "due" | "note"): void;
  onFile(): void;
  onDelete(): void;
}

export function TaskRow({ view, selected, fresh, quiet, inToday, today, tz, phase, onLeft, onSelect, onToggle, onEdit, onFile, onDelete }: Props) {
  const f = view.task.fields;
  const done = f.status === "done";
  // Während des Ablaufs zeigt der Haken den Zielzustand (gesetzt bzw. beim Wiederöffnen entfernt).
  const checked = done !== (phase !== undefined);
  const rowRef = useRef<HTMLDivElement>(null);
  const leftRef = useRef(onLeft);
  leftRef.current = onLeft;
  useEffect(() => {
    const el = rowRef.current;
    if (phase !== "leaving" || !el) return;
    // Erst ausblenden, dann Höhe einklappen: Die Zeilen darunter rücken weich nach.
    const quick = reducedMotion();
    const opt = (ms: number, easing = "ease-out") => ({ duration: quick ? 0 : ms, fill: "forwards" as const, easing });
    const cs = getComputedStyle(el);
    const fade = el.animate([{ opacity: 1 }, { opacity: 0 }], opt(COMPLETE_FADE_MS));
    let collapse: Animation | undefined;
    void fade.finished
      .then(() => {
        collapse = el.animate(
          [
            { height: `${el.offsetHeight}px`, paddingTop: cs.paddingTop, paddingBottom: cs.paddingBottom, borderBottomWidth: cs.borderBottomWidth },
            { height: "0px", paddingTop: "0px", paddingBottom: "0px", borderBottomWidth: "0px" },
          ],
          opt(COMPLETE_COLLAPSE_MS, EASE_MOVE),
        );
        return collapse.finished;
      })
      .then(() => leftRef.current?.())
      .catch(() => {});
    return () => {
      fade.cancel();
      collapse?.cancel();
    };
  }, [phase]);
  const warn = view.diagnostics.some((d) => d.severity !== "info");
  const [menu, setMenu] = useState(false);
  // Die Frist trägt Farbe und „bis“. Das Planungsdatum steht nur ohne Frist grau als „ab …“ da;
  // mit Frist ist es in der Zeile überflüssig und steht im Detail (4.2).
  const due = view.due ? dueLabel(view.due, today, tz, view.overdue) : null;
  const sch = view.scheduled && !due ? scheduledText(view.scheduled, today, tz) : null;
  // „Heute“ → nichts, „Heute 14:00“ → „14:00“, „ab heute 14:00“ → „ab 14:00“
  const short = (text: string) => (quiet && inToday ? text.replace(/^(?:Heute ?|ab heute$|(ab )heute )/, "$1") : text);
  const dueText = due && short(due.text);
  const schText = sch && short(sch);
  const ro = view.readOnly;
  return (
    <div
      ref={rowRef}
      className={`row${quiet ? " quiet" : ""}${selected ? " selected" : ""}${done ? " done" : ""}${menu ? " menu-open" : ""}${phase === "leaving" ? " leaving" : ""}${phase ? (done ? " reopening" : " completing") : ""}${fresh ? " fresh" : ""}`}
      onClick={onSelect}
      data-testid="task-row"
      data-title={f.title}
      data-row={f.id || view.task.ref}
      role="option"
      aria-selected={selected}
    >
      <button
        className={`check prio-${f.priority}${checked ? " checked" : ""}${phase ? " animate" : ""}`}
        role="checkbox"
        aria-checked={checked}
        onClick={(e) => {
          e.stopPropagation();
          onToggle();
        }}
        aria-label={done ? T.actions.reopen : T.actions.complete}
        disabled={ro}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M7.5 12.3l3 3 6-6.3" />
        </svg>
      </button>
      <div className="main">
        <div className="title">
          <span className="strike">{f.title}</span>
        </div>
        {view.task.body.trim() && <div className="desc">{firstLine(view.task.body)}</div>}
        <div className="sub">
          <div className="meta">
            {due && (dueText || view.series) && (
              <span className={`date tone-${due.tone}`} title={T.fields.due}>
                {!quiet && <IconCalendar size={12} />}
                {dueText}
                {view.series && <IconRepeat size={12} />}
              </span>
            )}
            {sch && (schText || view.series) && (
              <span className="date sched" title={T.fields.scheduled}>
                {schText}
                {view.series && <IconRepeat size={12} />}
              </span>
            )}
            {view.series && !due && !sch && (
              <span className="date tone-later">
                <IconRepeat size={12} /> {T.badges.series}
              </span>
            )}
            {warn && (
              <span className="flagged warn">
                <IconWarning size={12} /> {T.badges.warning}
              </span>
            )}
            {ro && <span className="flagged warn">{T.badges.readOnly}</span>}
          </div>
          {inInbox(view) && !done && (
            <span className="project">
              {T.badges.inbox} <IconInbox size={12} />
            </span>
          )}
        </div>
      </div>
      <div className="row-actions" onClick={(e) => e.stopPropagation()}>
        {/* In der ruhigen Zeile öffnet nur der Klick auf die Zeile das Detail. */}
        {!quiet && (
          <button className="icon-btn" title="Details öffnen" aria-label="Details öffnen" onClick={() => onEdit()} tabIndex={-1}>
            <IconPencil size={24} />
          </button>
        )}
        <button className="icon-btn" title="Frist setzen" aria-label="Frist setzen" onClick={() => onEdit("due")} disabled={ro} tabIndex={-1}>
          <IconCalendar size={quiet ? 18 : 24} />
        </button>
        <button className="icon-btn" title="Notiz öffnen" aria-label="Notiz öffnen" onClick={() => onEdit("note")} tabIndex={-1}>
          <IconComment size={quiet ? 18 : 24} />
        </button>
        <span className="menu-anchor">
          <button className="icon-btn" title="Weitere Aktionen" aria-label="Weitere Aktionen" onClick={() => setMenu((m) => !m)} data-menu-anchor tabIndex={-1}>
            <IconDots size={quiet ? 18 : 24} />
          </button>
          {menu && (
            <Menu label="Aufgabenaktionen" onClose={() => setMenu(false)}>
              <MenuItem icon={<IconDone size={20} />} disabled={ro} onClick={() => (setMenu(false), onToggle())}>
                {done ? T.actions.reopen : T.actions.complete}
              </MenuItem>
              <MenuItem icon={<IconInbox size={20} />} disabled={ro} onClick={() => (setMenu(false), onFile())}>
                {f.inbox ? T.actions.file : T.actions.toInbox}
              </MenuItem>
              <div className="menu-sep" />
              <MenuItem icon={<IconTrash size={20} />} danger disabled={ro} onClick={() => (setMenu(false), onDelete())}>
                {T.actions.delete}
              </MenuItem>
            </Menu>
          )}
        </span>
      </div>
    </div>
  );
}

function firstLine(body: string): string {
  const line = body
    .split("\n")
    .map((l) => l.trim())
    .find((l) => l.length > 0);
  return (line ?? "").replace(/^[#>*\-+\s]+(\[[ xX]\]\s*)?/, "");
}
