// Schnellerfassung (4.1): nur Titel nötig, Notiz optional; landet ohne Termin im Eingang.
// Termine im Titel („heute“, „jeden Tag“) werden erkannt und stehen als abwählbarer Chip in der Fußzeile (4.14).
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { appendDictation, appendTitle, findQuickDate, keepIgnored, T, type CaptureDraft, type DictationErrorKind } from "@markdoist/app";
import { todayOf } from "@markdoist/core";
import { DictateButton } from "./DictateButton";
import { IconCalendar, IconClose, IconInbox, IconRepeat } from "./Icons";
import { dateLabel } from "../format";
import { clock } from "../repo";
import { ModalBack } from "../motion";

interface Props {
  /** Startwerte, wenn eine Erfassung im Hintergrund scheiterte (7.6) */
  initial?: CaptureDraft | null;
  onCancel(): void;
  onCapture(draft: CaptureDraft, edit: boolean): void;
  /** Fehler beim Diktieren als Hinweis (4.13) */
  onDictationError(kind: DictationErrorKind): void;
}

export function Capture({ initial, onCancel, onCapture, onDictationError }: Props) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [note, setNote] = useState(initial?.note ?? "");
  const [ignored, setIgnored] = useState<string[]>(initial?.ignored ?? []);
  useEffect(() => setIgnored((cur) => keepIgnored(cur, title)), [title]);
  const c = clock();
  const today = todayOf(c);
  const quick = findQuickDate(title, today, ignored);
  const quickText = quick && (quick.due ? dateLabel({ kind: "date", date: quick.due, raw: "" }, today, c.timeZone).text : (quick.seriesText ?? T.capture.series));
  const input = useRef<HTMLTextAreaElement>(null);
  const marks = useRef<HTMLDivElement>(null);
  useEffect(() => input.current?.focus(), []);
  // Sehr lange Titel scrollen im Feld; die Pille läuft mit.
  const syncMarks = () => {
    if (marks.current && input.current) marks.current.scrollTop = input.current.scrollTop;
  };
  useLayoutEffect(syncMarks);
  // Je ein Mikrofon für Titel (roh) und Beschreibung (bereinigt), 4.13; solange eines läuft, ist das andere ausgeblendet.
  const [dictBusy, setDictBusy] = useState<"title" | "note" | null>(null);
  const busyFor = (target: "title" | "note") => (busy: boolean) => setDictBusy((x) => (busy ? target : x === target ? null : x));
  const submit = (edit: boolean) => {
    if (title.trim()) onCapture({ title, note, ignored }, edit);
  };
  return (
    <ModalBack onClose={onCancel}>
      <div
        className="modal quick-add"
        role="dialog"
        aria-label={T.actions.capture}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          if (e.key === "Escape") onCancel();
          if (e.key === "Enter" && (e.ctrlKey || e.target === input.current)) {
            e.preventDefault();
            submit(e.shiftKey);
          }
        }}
        data-testid="capture"
      >
        <div className="qa-body">
          {/* Mehrzeilig, damit lange Titel umbrechen; Enter erfasst, eingefügte Zeilenumbrüche werden zu Leerzeichen. */}
          <div className="qa-row">
            <div className="qa-titlebox">
              {/* Gleicher Text unsichtbar hinter dem Feld: hinterlegt den erkannten Termin als Pille (4.14). */}
              {quick && (
                <div ref={marks} className="qa-title qa-marks" aria-hidden="true">
                  {title.slice(0, quick.at)}
                  <mark data-testid="capture-mark">{quick.phrase}</mark>
                  {title.slice(quick.at + quick.phrase.length)}
                </div>
              )}
              <textarea
                ref={input}
                className="qa-title"
                rows={1}
                placeholder="Was ist zu tun?"
                value={title}
                onChange={(e) => setTitle(e.target.value.replace(/[ \t]*[\r\n]+[ \t]*/g, " "))}
                onScroll={syncMarks}
                data-testid="capture-title"
                aria-label="Titel"
              />
            </div>
            {dictBusy !== "note" && (
              <DictateButton
                testId="capture-dictate-title"
                label={T.dictation.recordTitle}
                ctx={() => ({ kind: "task", target: "title" })}
                onResult={(r) => setTitle((cur) => appendTitle(cur, r.text))}
                onBusy={busyFor("title")}
                onError={onDictationError}
              />
            )}
          </div>
          <div className="qa-row">
            <textarea className="qa-desc" placeholder="Beschreibung" rows={1} value={note} onChange={(e) => setNote(e.target.value)} data-testid="capture-note" aria-label="Notiz" />
            {dictBusy !== "title" && (
              <DictateButton
                testId="capture-dictate-note"
                ctx={() => ({ kind: "task", title })}
                onResult={(r) => setNote((cur) => appendDictation(cur, r.text))}
                onBusy={busyFor("note")}
                onError={onDictationError}
              />
            )}
          </div>
        </div>
        <div className="qa-foot">
          {quick ? (
            <span className="qa-chip qa-date" title={T.capture.recognized(quick.phrase)} data-testid="capture-date">
              {quick.series ? <IconRepeat size={18} /> : <IconCalendar size={18} />} {quickText}
              <button
                type="button"
                className="qa-date-x"
                aria-label={T.capture.dismiss(quick.phrase)}
                title={T.capture.dismiss(quick.phrase)}
                onClick={() => {
                  setIgnored([...ignored, quick.phrase.toLowerCase()]);
                  input.current?.focus();
                }}
                data-testid="capture-date-dismiss"
              >
                <IconClose size={14} />
              </button>
            </span>
          ) : (
            <span className="qa-chip" title="Ohne Termin landen neue Aufgaben im Eingang">
              <IconInbox size={18} /> {T.views.inbox}
            </span>
          )}
          <button type="button" className="qa-alt" disabled={!title.trim()} onClick={() => submit(true)} title="Erfassen und gleich bearbeiten" data-testid="capture-edit">
            Mit Details <kbd>Shift</kbd> <kbd>Enter</kbd>
          </button>
          <button className="btn primary" disabled={!title.trim()} onClick={() => submit(false)} title="Hinzufügen (Enter)" data-testid="capture-submit">
            Hinzufügen
          </button>
        </div>
      </div>
    </ModalBack>
  );
}
