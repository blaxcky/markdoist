// Listen (4.6): einfache Abhaklisten ohne Termine. Übersicht und geöffnete Liste.
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject, type ReactNode } from "react";
import { checklistErrorText, COMPLETE_COLLAPSE_MS, DictationError, insertChecklistItems, PROVIDER_LABEL, T, T_CHECKLIST, textModels, type CompletionPhase, type Outcome, type Repository } from "@markdoist/app";
import { findCheckboxes, listProgress, listsView, type Checkbox, type Index, type ListOptions, type TaskAction, type TaskView } from "@markdoist/core";
import { Menu, MenuItem } from "./Menu";
import { OPEN_DICTATION_SETTINGS } from "./DictateButton";
import { bridge, checklistVia } from "../bridge";
import { useDialog } from "../dialog";
import { reducedMotion, useCompletionFlow } from "../completion";
import { IconChevronDown, IconClose, IconDots, IconGrip, IconList, IconPencil, IconPlus, IconPlusCircle, IconShared, IconTrash, IconUndo } from "./Icons";
import { ModalBack } from "../motion";

interface Props {
  repo: Repository;
  idx: Index;
  /** Sortierung und Filter der Übersicht */
  opts: ListOptions;
  /** aktiver Filter als entfernbarer Chip neben der Anzahl (4.3) */
  activeFilter?: ReactNode;
  /** geöffnete Liste oder null für die Übersicht */
  openRef: string | null;
  onOpen(ref: string | null): void;
  onOutcome(o: Outcome, label?: string): void;
  onEditMarkdown(ref: string): void;
  /** Eingabefeld für eine neue Liste öffnen („+“ in der Seitenleiste) */
  startAdding?: boolean;
  onStartedAdding?(): void;
}

export function Lists({ repo, idx, opts, activeFilter, openRef, onOpen, onOutcome, onEditMarkdown, startAdding, onStartedAdding }: Props) {
  // Eine geöffnete Liste bleibt offen, auch wenn der Filter sie inzwischen ausblendet.
  const open = openRef ? listsView(idx).find((v) => v.task.ref === openRef) : undefined;
  if (open) return <ListDetail key={open.task.ref} repo={repo} view={open} onBack={() => onOpen(null)} onOutcome={onOutcome} onEditMarkdown={onEditMarkdown} />;
  return <ListOverview repo={repo} lists={listsView(idx, opts)} filter={opts.filter} activeFilter={activeFilter} onOpen={onOpen} onOutcome={onOutcome} startAdding={startAdding} onStartedAdding={onStartedAdding} />;
}

function ListOverview({
  repo,
  lists,
  filter,
  activeFilter,
  onOpen,
  onOutcome,
  startAdding,
  onStartedAdding,
}: {
  repo: Repository;
  lists: TaskView[];
  filter: ListOptions["filter"];
  activeFilter?: ReactNode;
  onOpen(ref: string): void;
  onOutcome(o: Outcome, label?: string): void;
  startAdding?: boolean;
  onStartedAdding?(): void;
}) {
  const [adding, setAdding] = useState(false);
  useEffect(() => {
    if (!startAdding) return;
    setAdding(true);
    onStartedAdding?.();
  }, [startAdding, onStartedAdding]);
  const [title, setTitle] = useState("");
  const create = () => {
    const t = title.trim();
    if (!t) return setAdding(false);
    setTitle("");
    setAdding(false);
    // Die Liste öffnet sofort; geschrieben wird im Hintergrund (4.4).
    void repo.create({ title: t, kind: "list" }, onOpen).then((o) => {
      if (o.status !== "ok") onOutcome(o);
    });
  };
  return (
    <>
      <h1 className="page-title">{T.views.lists}</h1>
      <div className="page-count">
        <IconList size={16} />
        {lists.length === 1 ? "1 Liste" : `${lists.length} Listen`}
        {activeFilter}
      </div>
      <div className="list" data-testid="lists">
        {lists.map((v) => (
          <ListRow key={v.task.ref} view={v} onOpen={() => onOpen(v.task.ref)} />
        ))}
        {!lists.length && !adding && (
          <div className="empty" data-testid="lists-empty">
            {filter === "open" ? T.empty.listsOpen : filter === "none-open" ? T.empty.listsNoneOpen : T.empty.lists}
          </div>
        )}
        {adding ? (
          <form
            className="item-add"
            onSubmit={(e) => {
              e.preventDefault();
              create();
            }}
          >
            <span className="plus">
              <IconPlus size={18} />
            </span>
            <input
              autoFocus
              value={title}
              placeholder={T.lists.titlePlaceholder}
              onChange={(e) => setTitle(e.target.value)}
              onBlur={() => !title.trim() && setAdding(false)}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  setTitle("");
                  setAdding(false);
                }
              }}
              aria-label={T.lists.titlePlaceholder}
              data-testid="new-list-title"
            />
          </form>
        ) : (
          <button className="add-inline" onClick={() => setAdding(true)} data-testid="new-list">
            <span className="plus">
              <IconPlus size={18} />
            </span>
            {T.lists.newList}
          </button>
        )}
      </div>
    </>
  );
}

/** Zeile einer Liste (auch einer geteilten, 4.15) in Übersicht und Suche */
export function ListRow({ view, onOpen, selected }: { view: TaskView; onOpen(): void; selected?: boolean }) {
  const { done, total } = listProgress(view);
  const complete = total > 0 && done === total;
  return (
    <div className={`row list-row${selected ? " selected" : ""}`} onClick={onOpen} data-testid="list-row" data-title={view.task.fields.title} role="option" aria-selected={!!selected}>
      <span className="list-icon">
        {view.task.fields.isSharedList ? <IconShared size={20} /> : <IconList size={20} />}
      </span>
      <div className="main">
        <div className="title">{view.task.fields.title}</div>
      </div>
      {total > 0 && <span className={`list-progress${complete ? " complete" : ""}`}>{T.lists.progress(done, total)}</span>}
    </div>
  );
}

function ListDetail({ repo, view, onBack, onOutcome, onEditMarkdown }: { repo: Repository; view: TaskView; onBack(): void; onOutcome(o: Outcome, label?: string): void; onEditMarkdown(ref: string): void }) {
  const ref = view.task.ref;
  const f = view.task.fields;
  const ro = view.readOnly;
  const live = useMemo(() => findCheckboxes(view.task.body), [view.task.body]);
  // Abhaken wie bei Aufgaben: Haken sofort, Liste steht während der Haltezeit, danach gleitet der Eintrag.
  const completion = useCompletionFlow({ repo, notify: onOutcome, live, refs: live.map(itemKey), key: ref });
  const items = completion.shown;
  const open = items.filter((c) => !c.checked);
  const checked = items.filter((c) => c.checked);
  const listRef = useRef<HTMLDivElement>(null);
  useFlip(listRef, completion.frozen);
  const [menu, setMenu] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [pasting, setPasting] = useState(false);
  const [title, setTitle] = useState(f.title);
  const [text, setText] = useState("");
  const [collapsed, setCollapsed] = useState(false);
  const [dragLine, setDragLine] = useState<number | null>(null);
  const [dropBefore, setDropBefore] = useState<number | "end" | null>(null);
  const addRef = useRef<HTMLInputElement>(null);
  useEffect(() => setTitle(f.title), [f.title]);

  /** Schreibt eine Aktion; Erfolgsmeldung nur mit Text (Abhaken und Tippen sollen nicht melden). */
  const act = (action: TaskAction, label?: string) =>
    repo.perform(ref, action, label ?? T.lists.editItem).then((o) => {
      if (o.status !== "ok" || label) onOutcome(o, label);
      return o;
    });

  const add = () => {
    const t = text.trim();
    if (!t) return;
    setText("");
    void act({ type: "addItem", text: t }).then((o) => o.status !== "ok" && setText((cur) => cur || t));
  };

  // Weiterer Inhalt außer Einträgen (Notizen, Überschriften): bleibt erhalten, ist hier aber nicht sichtbar.
  const itemLines = new Set(items.flatMap((c) => Array.from({ length: c.end - c.line }, (_, i) => c.line + i)));
  const otherContent = view.task.body.split("\n").some((l, i) => !itemLines.has(i) && l.trim() !== "");

  const drop = (target: Checkbox | null) => {
    const from = items.find((c) => c.line === dragLine);
    setDragLine(null);
    setDropBefore(null);
    if (!from || (target && target.line === from.line)) return;
    void act({ type: "moveItem", line: from.line, before: target ? target.line : null, expect: from.text, expectBefore: target?.text });
  };

  const row = (c: Checkbox) => (
    <ItemRow
      key={itemKey(c)}
      flip={itemKey(c)}
      item={c}
      phase={completion.phase(itemKey(c))}
      readOnly={ro}
      draggable={!ro && !c.checked && c.depth === 0}
      dragging={dragLine === c.line}
      dropHere={dropBefore === c.line}
      onToggle={() => completion.startAction(itemKey(c), T.lists.editItem, () => repo.perform(ref, { type: "toggleCheckbox", line: c.line, expect: c.text }, T.lists.editItem))}
      onEdit={(t) => void act({ type: "editItem", line: c.line, text: t, expect: c.text })}
      onRemove={() => void act({ type: "removeItem", line: c.line, expect: c.text }, "Eintrag gelöscht")}
      onDragStart={() => setDragLine(c.line)}
      onDragOver={() => dragLine !== null && c.depth === 0 && !c.checked && setDropBefore(c.line)}
      onDrop={() => drop(c)}
      onDragEnd={() => (setDragLine(null), setDropBefore(null))}
    />
  );

  return (
    <>
      <div className="list-head">
        <button className="back-btn" onClick={onBack} data-testid="lists-back">
          <IconChevronDown size={16} className="back-chevron" />
          {T.views.lists}
        </button>
      </div>
      <div className="list-title-row">
        {renaming ? (
          <input
            className="page-title list-title-input"
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={() => {
              setRenaming(false);
              if (title.trim() && title.trim() !== f.title) void act({ type: "setTitle", title }, "Umbenannt");
              else setTitle(f.title);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") (e.target as HTMLInputElement).blur();
              if (e.key === "Escape") {
                setTitle(f.title);
                setRenaming(false);
              }
            }}
            aria-label={T.fields.title}
            data-testid="list-title-input"
          />
        ) : (
          <h1 className="page-title" onDoubleClick={() => !ro && setRenaming(true)} data-testid="list-title">
            {f.title}
          </h1>
        )}
        <span className="menu-anchor">
          <button className="icon-btn" onClick={() => setMenu((m) => !m)} data-menu-anchor title="Listenaktionen" aria-label="Listenaktionen" data-testid="list-menu">
            <IconDots size={24} />
          </button>
          {menu && (
            <Menu label="Listenaktionen" onClose={() => setMenu(false)}>
              <MenuItem icon={<IconPencil size={20} />} disabled={ro} onClick={() => (setMenu(false), setRenaming(true))}>
                {T.lists.rename}
              </MenuItem>
              <MenuItem icon={<IconTrash size={20} />} disabled={ro || !checked.length} testId="remove-checked" onClick={() => (setMenu(false), void act({ type: "removeCheckedItems" }, `${T.lists.removeChecked}: ${checked.length}`))}>
                {T.lists.removeChecked}
              </MenuItem>
              <MenuItem icon={<IconUndo size={20} />} disabled={ro || !checked.length} testId="reset-items" onClick={() => (setMenu(false), void act({ type: "resetItems" }, T.lists.resetAll))}>
                {T.lists.resetAll}
              </MenuItem>
              <MenuItem icon={<IconList size={20} />} onClick={() => (setMenu(false), onEditMarkdown(ref))}>
                {T.lists.editMarkdown}
              </MenuItem>
              <MenuItem icon={<IconPlusCircle size={20} />} disabled={ro} testId="paste-checklist" onClick={() => (setMenu(false), setPasting(true))}>
                {T_CHECKLIST.menu}
              </MenuItem>
              <div className="menu-sep" />
              <MenuItem
                icon={<IconTrash size={20} />}
                danger
                disabled={ro}
                testId="delete-list"
                onClick={() => {
                  setMenu(false);
                  onBack();
                  void repo.moveToTrash(ref).then((o) => onOutcome(o, "Liste gelöscht"));
                }}
              >
                {T.lists.deleteList}
              </MenuItem>
            </Menu>
          )}
        </span>
      </div>
      <div className="page-count">
        <IconList size={16} />
        {items.length ? `${checked.length} von ${items.length} abgehakt` : T.lists.emptyList}
      </div>
      {view.diagnostics
        .filter((d) => d.severity !== "info")
        .map((d, i) => (
          <div key={i} className={`banner${d.severity === "error" ? " error" : ""}`}>
            {d.message}
          </div>
        ))}
      <div className="list checklist" ref={listRef} data-testid="checklist">
        {open.map(row)}
        {!ro && (
          <form
            className={`item-add${dropBefore === "end" ? " drop-here" : ""}`}
            data-flip="add"
            onSubmit={(e) => {
              e.preventDefault();
              add();
            }}
            onDragOver={(e) => {
              if (dragLine === null) return;
              e.preventDefault();
              setDropBefore("end");
            }}
            onDrop={(e) => {
              e.preventDefault();
              drop(null);
            }}
          >
            <span className="plus">
              <IconPlus size={18} />
            </span>
            <input ref={addRef} autoFocus value={text} placeholder={T.lists.addItem} onChange={(e) => setText(e.target.value)} aria-label={T.lists.addItem} data-testid="add-item" />
          </form>
        )}
        {checked.length > 0 && (
          <div className="group checked-group">
            <button className="section checked-toggle" data-flip="checked-toggle" onClick={() => setCollapsed((c) => !c)} aria-expanded={!collapsed} data-testid="checked-toggle">
              {collapsed ? <IconChevronDown size={16} className="chevron-closed" /> : <IconChevronDown size={16} />}
              <span>{T.lists.checked}</span>
              <span className="section-count">{checked.length}</span>
            </button>
            {!collapsed && checked.map(row)}
          </div>
        )}
        {otherContent && <div className="list-note">{T.lists.otherContent}</div>}
      </div>
      {pasting && <PasteChecklist insert={(texts) => insertChecklistItems(repo, ref, texts)} listTitle={f.title} onClose={() => setPasting(false)} onOutcome={onOutcome} />}
    </>
  );
}

/**
 * „Checkliste einfügen“ (4.11): Text einfügen, die KI zerlegt ihn in Einträge, die als ein Schreibvorgang
 * angehängt werden. Bei einem Fehler bleibt der Text im Feld; „Abbrechen“ verwirft eine laufende Anfrage.
 */
export function PasteChecklist({ insert, listTitle, onClose, onOutcome }: { insert(items: string[]): Promise<Outcome>; listTitle: string; onClose(): void; onOutcome(o: Outcome, label?: string): void }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Hinweis nennt den gewählten Text-Anbieter (4.12).
  const [hint, setHint] = useState(T_CHECKLIST.hint);
  useEffect(() => {
    let alive = true;
    void bridge()
      .dictation.status()
      .then((st) => {
        const p = textModels(st.settings).provider;
        if (alive) setHint(p === "openai" ? T_CHECKLIST.hint : T_CHECKLIST.hintFor(PROVIDER_LABEL[p]));
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);
  // Laufende Anfrage; nach „Abbrechen“ oder Schließen wird ihr Ergebnis verworfen.
  const run = useRef(0);
  const cancel = () => {
    run.current++;
    onClose();
  };
  const dialog = useDialog<HTMLDivElement>(cancel);
  const submit = async () => {
    if (busy || !text.trim()) return;
    const id = ++run.current;
    setBusy(true);
    setError(null);
    try {
      const items = await checklistVia(text, listTitle);
      if (run.current !== id) return;
      const o = await insert(items);
      if (o.status === "ok") {
        onOutcome({ ...o, message: T_CHECKLIST.inserted(items.length) });
        onClose();
      } else if (o.status !== "noop" && run.current === id) {
        setBusy(false);
        setError(o.message);
      }
    } catch (e) {
      if (run.current !== id) return;
      setBusy(false);
      setError(checklistErrorText(e));
      if (e instanceof DictationError && e.kind === "nokey") window.dispatchEvent(new CustomEvent(OPEN_DICTATION_SETTINGS));
    }
  };
  return (
    <ModalBack onClose={cancel}>
      <div ref={dialog} className="modal paste-checklist" role="dialog" aria-modal="true" aria-label={T_CHECKLIST.title} onClick={(e) => e.stopPropagation()} data-testid="paste-checklist-dialog">
        <h2>{T_CHECKLIST.title}</h2>
        <textarea
          rows={8}
          value={text}
          readOnly={busy}
          placeholder={T_CHECKLIST.placeholder}
          aria-label={T_CHECKLIST.placeholder}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
              e.preventDefault();
              void submit();
            }
          }}
          data-testid="paste-checklist-text"
        />
        <p className={`hint${error ? " error" : ""}`} role={error ? "alert" : undefined} data-testid="paste-checklist-status">
          {busy ? T_CHECKLIST.busy : (error ?? hint)}
        </p>
        <div className="buttons">
          <button className="btn" onClick={cancel} data-testid="paste-checklist-cancel">
            {T_CHECKLIST.cancel}
          </button>
          <button className="btn primary" disabled={busy || !text.trim()} onClick={() => void submit()} data-testid="paste-checklist-submit">
            {T_CHECKLIST.submit}
          </button>
        </div>
      </div>
    </ModalBack>
  );
}

export function ItemRow({
  item,
  flip,
  phase,
  readOnly,
  draggable,
  dragging = false,
  dropHere = false,
  onToggle,
  onEdit,
  onRemove,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
}: {
  item: Pick<Checkbox, "text" | "checked" | "depth">;
  /** fester Schlüssel der Zeile für das Gleiten nach dem Abhaken */
  flip: string;
  phase?: CompletionPhase;
  readOnly: boolean;
  draggable: boolean;
  dragging?: boolean;
  dropHere?: boolean;
  onToggle(): void;
  onEdit(text: string): void;
  onRemove(): void;
  onDragStart?(): void;
  onDragOver?(): void;
  onDrop?(): void;
  onDragEnd?(): void;
}) {
  const [editing, setEditing] = useState(false);
  // Während des Ablaufs zeigt der Haken den Zielzustand.
  const checked = item.checked !== (phase !== undefined);
  const [text, setText] = useState(item.text);
  useEffect(() => setText(item.text), [item.text]);
  const save = () => {
    setEditing(false);
    const t = text.trim();
    if (!t) onRemove();
    else if (t !== item.text) onEdit(t);
  };
  return (
    <div
      className={`row item-row${item.checked ? " done" : ""}${dragging ? " dragging" : ""}${dropHere ? " drop-here" : ""}`}
      style={item.depth ? { paddingLeft: item.depth * 28 } : undefined}
      draggable={draggable && !editing}
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", item.text);
        onDragStart?.();
      }}
      onDragOver={(e) => {
        e.preventDefault();
        onDragOver?.();
      }}
      onDrop={(e) => {
        e.preventDefault();
        onDrop?.();
      }}
      onDragEnd={onDragEnd}
      data-testid="item-row"
      data-text={item.text}
      data-flip={flip}
    >
      {draggable && (
        <span className="grip" title={T.lists.dragHandle} aria-hidden="true">
          <IconGrip size={18} />
        </span>
      )}
      <button className={`check prio-none${checked ? " checked" : ""}${phase ? " animate" : ""}`} role="checkbox" aria-checked={checked} aria-label={item.text} onClick={onToggle} disabled={readOnly} data-testid="item-check">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M7.5 12.3l3 3 6-6.3" />
        </svg>
      </button>
      <div className="main">
        {editing ? (
          <input
            className="item-input"
            autoFocus
            value={text}
            onChange={(e) => setText(e.target.value)}
            onBlur={save}
            onKeyDown={(e) => {
              if (e.key === "Enter") (e.target as HTMLInputElement).blur();
              if (e.key === "Escape") {
                setText(item.text);
                setEditing(false);
              }
            }}
            aria-label={T.lists.editItem}
            data-testid="item-input"
          />
        ) : (
          <div className="title" onClick={() => !readOnly && setEditing(true)}>
            {item.text}
          </div>
        )}
      </div>
      {!readOnly && !editing && (
        <div className="row-actions">
          <button className="icon-btn" title={T.lists.deleteItem} aria-label={T.lists.deleteItem} onClick={onRemove} tabIndex={-1} data-testid="item-remove">
            <IconClose size={20} />
          </button>
        </div>
      )}
    </div>
  );
}

/** Schlüssel eines Eintrags: Abhaken ändert nur das Zeichen in derselben Zeile, der Schlüssel bleibt. */
const itemKey = (c: Checkbox) => `${c.line}:${c.text}`;

/**
 * Nach dem Abhaken gleiten die Zeilen an ihre neue Stelle (FLIP): Lage im eingefrorenen Stand merken,
 * nach der Freigabe vom alten zum neuen Platz animieren. Sonst (Tippen, Ziehen) bewegt sich nichts.
 */
export function useFlip(list: RefObject<HTMLDivElement | null>, frozen: boolean) {
  const before = useRef(new Map<string, number>());
  const wasFrozen = useRef(false);
  useLayoutEffect(() => {
    const el = list.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top;
    const measure = () => new Map(Array.from(el.querySelectorAll<HTMLElement>("[data-flip]"), (n) => [n.dataset.flip!, n.getBoundingClientRect().top - top]));
    if (frozen) {
      before.current = measure();
      wasFrozen.current = true;
      return;
    }
    if (!wasFrozen.current) return;
    wasFrozen.current = false;
    if (reducedMotion()) return;
    for (const n of el.querySelectorAll<HTMLElement>("[data-flip]")) {
      const from = before.current.get(n.dataset.flip!);
      const dy = from === undefined ? 0 : from - (n.getBoundingClientRect().top - top);
      if (from === undefined) n.animate([{ opacity: 0 }, { opacity: 1 }], { duration: COMPLETE_COLLAPSE_MS, easing: "ease-out" });
      else if (dy) n.animate([{ transform: `translateY(${dy}px)` }, { transform: "none" }], { duration: COMPLETE_COLLAPSE_MS, easing: "cubic-bezier(0.77, 0, 0.175, 1)" });
    }
  });
}
