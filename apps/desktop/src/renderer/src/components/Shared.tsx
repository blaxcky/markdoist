// Geteilte Listen (4.15): Listen von der Webseite share-list, live eingebunden. Übersicht und geöffnete Liste.
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { T, T_CHECKLIST, type Outcome, type Repository, type SharedList, type SharedLists } from "@markdoist/app";
import { groupShareItems, sharedListsView, shareUrl, type Index, type ShareItem, type TaskView } from "@markdoist/core";
import { bridge } from "../bridge";
import { useCompletionFlow } from "../completion";
import { IconChevronDown, IconCopy, IconDots, IconPencil, IconPlus, IconPlusCircle, IconShared, IconTrash } from "./Icons";
import { ItemRow, ListRow, PasteChecklist, useFlip } from "./Lists";
import { Menu, MenuItem } from "./Menu";

interface Props {
  repo: Repository;
  shared: SharedLists;
  idx: Index;
  openRef: string | null;
  onOpen(ref: string | null): void;
  onOutcome(o: Outcome, label?: string): void;
  /** Eingabefeld für einen Link öffnen („+“ in der Seitenleiste) */
  startAdding: boolean;
  onStartedAdding(): void;
}

export function Shared({ repo, shared, idx, openRef, onOpen, onOutcome, startAdding, onStartedAdding }: Props) {
  const lists = sharedListsView(idx);
  const open = openRef ? lists.find((v) => v.task.ref === openRef) : undefined;
  if (!open) return <Overview shared={shared} lists={lists} onOpen={onOpen} onOutcome={onOutcome} startAdding={startAdding} onStartedAdding={onStartedAdding} />;
  const id = open.task.fields.shareId;
  const remove = () => {
    onOpen(null);
    void repo.moveToTrash(open.task.ref).then((o) => onOutcome(o.status === "ok" ? { ...o, message: T.shared.removedList } : o));
  };
  return (
    <>
      <div className="list-head">
        <button className="back-btn" onClick={() => onOpen(null)} data-testid="shared-back">
          <IconChevronDown size={16} className="back-chevron" />
          {T.views.shared}
        </button>
      </div>
      <Detail key={open.task.ref} repo={repo} title={open.task.fields.title} list={id ? shared.list(id) : null} onRemove={remove} onOutcome={onOutcome} />
    </>
  );
}

function Overview({ shared, lists, onOpen, onOutcome, startAdding, onStartedAdding }: { shared: SharedLists; lists: TaskView[]; onOpen(ref: string): void } & Pick<Props, "onOutcome" | "startAdding" | "onStartedAdding">) {
  const [adding, setAdding] = useState(false);
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!startAdding) return;
    setAdding(true);
    onStartedAdding();
  }, [startAdding, onStartedAdding]);
  const add = () => {
    if (busy) return;
    if (!link.trim()) return setAdding(false);
    setBusy(true);
    void shared.add(link).then((o) => {
      setBusy(false);
      onOutcome(o);
      // Bei einem Fehler bleibt der Link im Feld.
      if (o.status !== "ok") return;
      setLink("");
      setAdding(false);
      if (o.ref) onOpen(o.ref);
    });
  };
  return (
    <>
      <h1 className="page-title">{T.views.shared}</h1>
      <div className="page-count">
        <IconShared size={16} />
        {lists.length === 1 ? "1 Liste" : `${lists.length} Listen`}
      </div>
      <div className="list" data-testid="shared-lists">
        {lists.map((v) => (
          <ListRow key={v.task.ref} view={v} onOpen={() => onOpen(v.task.ref)} />
        ))}
        {!lists.length && !adding && <div className="empty">{T.empty.shared}</div>}
        {adding ? (
          <form
            className="item-add"
            onSubmit={(e) => {
              e.preventDefault();
              add();
            }}
          >
            <span className="plus">
              <IconPlus size={18} />
            </span>
            <input
              autoFocus
              value={link}
              readOnly={busy}
              placeholder={T.shared.linkPlaceholder}
              onChange={(e) => setLink(e.target.value)}
              onBlur={() => !link.trim() && setAdding(false)}
              onKeyDown={(e) => {
                if (e.key !== "Escape") return;
                setLink("");
                setAdding(false);
              }}
              aria-label={T.shared.linkPlaceholder}
              data-testid="shared-link"
            />
            {busy && <span className="list-progress">{T.shared.checking}</span>}
          </form>
        ) : (
          <button className="add-inline" onClick={() => setAdding(true)} data-testid="shared-add">
            <span className="plus">
              <IconPlus size={18} />
            </span>
            {T.shared.add}
          </button>
        )}
      </div>
    </>
  );
}

const NO_LIST = { title: "", items: [] as ShareItem[], loaded: false, online: false, missing: false, pending: 0 };

function Detail({ repo, title, list, onRemove, onOutcome }: { repo: Repository; title: string; list: SharedList | null; onRemove(): void; onOutcome(o: Outcome, label?: string): void }) {
  const s = useSyncExternalStore(
    (fn) => list?.subscribe(fn) ?? (() => {}),
    () => list?.getState() ?? NO_LIST,
  );
  // Live verbunden, solange die Liste offen ist.
  useEffect(() => list?.open(), [list]);
  const [menu, setMenu] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [pasting, setPasting] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [text, setText] = useState("");
  const name = s.title || title;
  const [draft, setDraft] = useState(name);
  const ready = !!list && s.loaded && !s.missing;

  const completion = useCompletionFlow({ repo, notify: onOutcome, live: s.items, refs: s.items.map((i) => i.key), key: list?.id ?? "" });
  const open = completion.shown.filter((i) => !i.done);
  const done = completion.shown.filter((i) => i.done);
  const listRef = useRef<HTMLDivElement>(null);
  useFlip(listRef, completion.frozen);

  /** Still bei Erfolg, außer die Änderung bringt eine Meldung mit (Löschen mit Rückgängig). */
  const report = (o: Outcome) => {
    if (o.status !== "ok" || o.message) onOutcome(o);
  };
  const row = (i: ShareItem) => (
    <ItemRow
      key={i.key}
      flip={i.key}
      item={{ text: i.text, checked: i.done, depth: 0 }}
      phase={completion.phase(i.key)}
      readOnly={!ready}
      draggable={false}
      onToggle={() => completion.startAction(i.key, T.lists.editItem, () => Promise.resolve(list!.setDone(i.key, !i.done)))}
      onEdit={(t) => report(list!.setText(i.key, t))}
      onRemove={() => report(list!.remove([i.key]))}
    />
  );
  const act = (fn: () => void) => () => {
    setMenu(false);
    fn();
  };

  let note: ReactNode = null;
  if (!list) note = T.shared.badFile;
  else if (s.missing) note = T.shared.missing;
  else if (!s.loaded) note = T.shared.connecting;

  return (
    <>
      <div className="list-title-row">
        {renaming ? (
          <input
            className="page-title list-title-input"
            autoFocus
            value={draft}
            maxLength={80}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={() => {
              setRenaming(false);
              if (draft.trim() && draft.trim() !== name) report(list!.setTitle(draft));
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") (e.target as HTMLInputElement).blur();
              if (e.key === "Escape") setRenaming(false);
            }}
            aria-label={T.fields.title}
            data-testid="shared-title-input"
          />
        ) : (
          <h1 className="page-title" onDoubleClick={() => ready && (setDraft(name), setRenaming(true))} data-testid="shared-title">
            {name}
          </h1>
        )}
        <span className="menu-anchor">
          <button className="icon-btn" onClick={() => setMenu((m) => !m)} data-menu-anchor title="Listenaktionen" aria-label="Listenaktionen" data-testid="shared-menu">
            <IconDots size={24} />
          </button>
          {menu && (
            <Menu label="Listenaktionen" onClose={() => setMenu(false)}>
              <MenuItem icon={<IconCopy size={20} />} disabled={!list} testId="shared-copy" onClick={act(() => void bridge().copyText(shareUrl(list!.id)).then(() => onOutcome({ status: "ok", message: T.shared.linkCopied })))}>
                {T.shared.copyLink}
              </MenuItem>
              <MenuItem icon={<IconShared size={20} />} disabled={!list} testId="shared-web" onClick={act(() => void bridge().openExternal(shareUrl(list!.id)))}>
                {T.shared.openWeb}
              </MenuItem>
              <div className="menu-sep" />
              <MenuItem icon={<IconPencil size={20} />} disabled={!ready} testId="shared-rename" onClick={act(() => (setDraft(name), setRenaming(true)))}>
                {T.lists.rename}
              </MenuItem>
              <MenuItem icon={<IconPlusCircle size={20} />} disabled={!ready} testId="paste-checklist" onClick={act(() => setPasting(true))}>
                {T_CHECKLIST.menu}
              </MenuItem>
              <MenuItem icon={<IconTrash size={20} />} disabled={!ready || !done.length} testId="remove-checked" onClick={act(() => report(list!.removeDone()))}>
                {T.lists.removeChecked}
              </MenuItem>
              <div className="menu-sep" />
              <MenuItem icon={<IconTrash size={20} />} danger testId="shared-remove" onClick={act(onRemove)}>
                {T.shared.remove}
              </MenuItem>
            </Menu>
          )}
        </span>
      </div>
      <div className="page-count">
        <IconShared size={16} />
        {s.items.length ? `${s.items.filter((i) => i.done).length} von ${s.items.length} abgehakt` : s.loaded ? T.lists.emptyList : ""}
        {ready && (
          <span className={`live-state${s.online ? "" : " off"}`} data-testid="shared-state">
            {s.online ? T.shared.live : s.pending ? T.shared.pending(s.pending) : T.shared.offline}
          </span>
        )}
      </div>
      {note && (
        <div className="empty" data-testid="shared-note">
          {note}
        </div>
      )}
      {ready && (
        <div className="list checklist" ref={listRef} data-testid="checklist">
          {groupShareItems(open).map((g) => (
            <div key={g.section} className={g.section ? "share-section" : undefined}>
              {g.section && (
                <div className="section" data-flip={`section:${g.section}`}>
                  <span>{g.section}</span>
                </div>
              )}
              {g.items.map(row)}
            </div>
          ))}
          <form
            className="item-add"
            data-flip="add"
            onSubmit={(e) => {
              e.preventDefault();
              const o = list!.add([text]);
              report(o);
              if (o.status === "ok") setText("");
            }}
          >
            <span className="plus">
              <IconPlus size={18} />
            </span>
            <input autoFocus value={text} placeholder={T.lists.addItem} onChange={(e) => setText(e.target.value)} aria-label={T.lists.addItem} data-testid="add-item" />
          </form>
          {done.length > 0 && (
            <div className="group checked-group">
              <button className="section checked-toggle" data-flip="checked-toggle" onClick={() => setCollapsed((c) => !c)} aria-expanded={!collapsed} data-testid="checked-toggle">
                <IconChevronDown size={16} className={collapsed ? "chevron-closed" : undefined} />
                <span>{T.lists.checked}</span>
                <span className="section-count">{done.length}</span>
              </button>
              {!collapsed && done.map(row)}
            </div>
          )}
        </div>
      )}
      {pasting && <PasteChecklist insert={(texts) => Promise.resolve(list!.add(texts))} listTitle={name} onClose={() => setPasting(false)} onOutcome={onOutcome} />}
    </>
  );
}
