// Aufklappmenü: schließt bei Klick daneben und mit Escape, ohne das Escape an andere Dialoge weiterzugeben.
// Es liegt in der obersten Ebene (Popover), damit es auch ein niedriger Detaildialog nicht abschneidet,
// und wächst aus der Ecke seines Knopfs.
import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { useExitGhost } from "../motion";

const GAP = 4;
const EDGE = 8;

/** Unter den Knopf, bei Platzmangel darüber; immer im Fenster. */
function place(el: HTMLElement, align: "left" | "right") {
  const a = el.parentElement!.getBoundingClientRect();
  el.style.maxHeight = "";
  const { offsetWidth: w, offsetHeight: h } = el;
  const below = window.innerHeight - a.bottom - GAP - EDGE;
  const above = a.top - GAP - EDGE;
  const up = h > below && above > below;
  const room = Math.max(up ? above : below, 120);
  const left = align === "right" ? a.right - w : a.left;
  el.style.left = `${Math.max(EDGE, Math.min(left, window.innerWidth - w - EDGE))}px`;
  el.style.top = `${up ? a.top - GAP - Math.min(h, room) : a.bottom + GAP}px`;
  if (h > room) el.style.maxHeight = `${room}px`;
  el.style.transformOrigin = `${align} ${up ? "bottom" : "top"}`;
}

interface Props {
  onClose(): void;
  /** Ausrichtung relativ zum umgebenden, positionierten Element */
  align?: "left" | "right";
  className?: string;
  label: string;
  children: ReactNode;
  testId?: string;
}

export function Menu({ onClose, align = "right", className, label, children, testId }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  useLayoutEffect(() => {
    const el = ref.current!;
    el.showPopover();
    const update = () => place(el, align);
    update();
    const onScroll = (e: Event) => {
      if (!el.contains(e.target as Node)) update();
    };
    const ro = new ResizeObserver(update);
    ro.observe(el);
    window.addEventListener("resize", update);
    document.addEventListener("scroll", onScroll, true);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", update);
      document.removeEventListener("scroll", onScroll, true);
    };
  }, [align]);
  useExitGhost(ref, "menu");
  useEffect(() => {
    ref.current?.querySelector<HTMLElement>("button:not(:disabled), select, input")?.focus();
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node) && !(e.target as HTMLElement).closest("[data-menu-anchor]")) close.current();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        e.preventDefault();
        close.current();
        return;
      }
      // Eigene Tastaturbedienung (R9): Pfeile, Pos1 und Ende wandern zwischen den Einträgen.
      if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) return;
      // In Eingabefeldern im Menü (Datum, Auswahl) gehören die Pfeiltasten dem Feld.
      if ((e.target as HTMLElement).closest("input, select, textarea")) return;
      const items = [...(ref.current?.querySelectorAll<HTMLElement>('[role="menuitem"]:not(:disabled)') ?? [])];
      if (!items.length) return;
      e.stopPropagation();
      e.preventDefault();
      const i = items.indexOf(document.activeElement as HTMLElement);
      const n = items.length;
      const next = e.key === "ArrowDown" ? items[(i + 1) % n] : e.key === "ArrowUp" ? items[(i - 1 + n) % n] : e.key === "Home" ? items[0] : items[n - 1];
      next?.focus();
    };
    document.addEventListener("pointerdown", onDown, true);
    window.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("pointerdown", onDown, true);
      window.removeEventListener("keydown", onKey, true);
    };
  }, []);
  return (
    <div ref={ref} popover="manual" className={`menu${className ? ` ${className}` : ""}`} role="menu" aria-label={label} data-testid={testId} onClick={(e) => e.stopPropagation()}>
      {children}
    </div>
  );
}

export function MenuItem({
  icon,
  children,
  onClick,
  danger,
  disabled,
  testId,
  hint,
  sub,
}: {
  icon?: ReactNode;
  children: ReactNode;
  onClick(): void;
  danger?: boolean;
  disabled?: boolean;
  testId?: string;
  hint?: ReactNode;
  /** Erklärzeile unter der Beschriftung */
  sub?: ReactNode;
}) {
  return (
    <button role="menuitem" className={`menu-item${danger ? " danger" : ""}`} onClick={onClick} disabled={disabled} data-testid={testId}>
      {icon && <span className="menu-icon">{icon}</span>}
      <span className="menu-label">
        {children}
        {sub && <span className="menu-sub">{sub}</span>}
      </span>
      {hint && <span className="menu-hint">{hint}</span>}
    </button>
  );
}
