// Einheitliche Bewegung (4.5): drei Zeiten und zwei Kurven für alles, dieselben Werte wie in styles.css.
// Zustände wechseln nie erst mit dem Ende einer Animation, sondern über Zeitgeber: In einem verborgenen
// Fenster laufen Animationen nicht, die Oberfläche muss trotzdem weiterkommen.
import { useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { reducedMotion } from "./completion";

export const FAST_MS = 100;
export const BASE_MS = 160;
export const SLOW_MS = 240;
export const EASE_OUT = "cubic-bezier(0.2, 0, 0, 1)";
export const EASE_MOVE = "cubic-bezier(0.77, 0, 0.175, 1)";

/** Ausblendendes Abbild: nur Bild, für Tastatur, Screenreader und Tests nicht vorhanden. */
function makeGhost(el: HTMLElement): HTMLElement {
  const g = el.cloneNode(true) as HTMLElement;
  const from = el.querySelectorAll<HTMLElement>("input, textarea, select");
  g.querySelectorAll<HTMLElement>("input, textarea, select").forEach((n, i) => {
    (n as HTMLInputElement).value = (from[i] as HTMLInputElement).value;
  });
  for (const n of [g, ...g.querySelectorAll<HTMLElement>("*")])
    for (const a of ["id", "name", "role", "data-testid", "aria-modal", "aria-label", "popover"]) n.removeAttribute(a);
  g.setAttribute("aria-hidden", "true");
  g.inert = true;
  g.classList.add("ghost");
  return g;
}

/**
 * Weiches Schließen: React nimmt das Element sofort weg, ein unbedienbares Abbild blendet kurz aus.
 * Schließen ist damit schneller als Öffnen, und nichts wartet auf eine Animation.
 */
export function useExitGhost(ref: RefObject<HTMLElement | null>, kind: "menu" | "dialog") {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    return () => {
      if (reducedMotion()) return;
      const g = makeGhost(el);
      if (kind === "menu") {
        const r = el.getBoundingClientRect();
        Object.assign(g.style, { position: "fixed", left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
      }
      // Erst nach dem Umbau entscheiden: Bleibt das Element im Dokument (StrictMode), gibt es nichts auszublenden.
      queueMicrotask(() => {
        if (el.isConnected) return;
        document.body.append(g);
        g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: FAST_MS, easing: "ease-out", fill: "forwards" });
        const box = kind === "dialog" ? g.firstElementChild : null;
        box?.animate([{ transform: "none" }, { transform: "translateY(6px) scale(0.99)" }], { duration: FAST_MS, easing: "ease-out", fill: "forwards" });
        setTimeout(() => g.remove(), FAST_MS);
      });
    };
  }, [ref, kind]);
}

/** Abgedunkelter Hintergrund eines Dialogs samt Öffnen und Schließen. Der Dialog ist das erste Kind. */
export function ModalBack({ onClose, className, children }: { onClose(): void; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useExitGhost(ref, "dialog");
  return (
    <div
      ref={ref}
      className={`modal-back${className ? ` ${className}` : ""}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {children}
    </div>
  );
}

/** Blendet den Inhalt kurz über, sobald sich der Ort ändert; beim ersten Anzeigen nicht. */
export function useFadeOnChange(ref: RefObject<HTMLElement | null>, key: string) {
  const last = useRef(key);
  useLayoutEffect(() => {
    if (last.current === key) return;
    last.current = key;
    if (!reducedMotion()) ref.current?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: BASE_MS, easing: "ease-out" });
  }, [ref, key]);
}

/**
 * Neue Zeilen (Erfassen, Rückgängig, Änderung von außen) schieben sich in die stehende Liste.
 * Zeilen tragen `data-row`. Ein anderer Ort oder Filter (`key`) baut die Liste neu auf und animiert nichts;
 * mehr als drei neue Zeilen auf einmal ebenso.
 */
export function useRowEnter(list: RefObject<HTMLElement | null>, key: string, rows: unknown, ready: boolean) {
  const prev = useRef<{ key: string; ids: Set<string> } | null>(null);
  useLayoutEffect(() => {
    const el = list.current;
    if (!el || !ready) {
      prev.current = null;
      return;
    }
    const all = [...el.querySelectorAll<HTMLElement>("[data-row]")];
    const before = prev.current;
    prev.current = { key, ids: new Set(all.map((n) => n.dataset.row!)) };
    if (!before || before.key !== key || reducedMotion()) return;
    const added = all.filter((n) => !before.ids.has(n.dataset.row!));
    if (added.length > 3) return;
    for (const n of added) {
      const h = n.offsetHeight;
      n.style.overflow = "hidden";
      n.animate(
        [
          { height: "0px", paddingTop: "0px", paddingBottom: "0px", opacity: 0 },
          { height: `${h}px`, opacity: 1 },
        ],
        { duration: SLOW_MS, easing: EASE_OUT },
      );
      setTimeout(() => (n.style.overflow = ""), SLOW_MS);
    }
  }, [list, key, rows, ready]);
}

let lastMark: { rect: DOMRect; at: number } | null = null;

/** Markierung der aktiven Ansicht: sitzt im aktiven Eintrag und gleitet vom vorigen dorthin. */
export function SlideMark() {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = ref.current!;
    const from = lastMark;
    lastMark = null;
    // Nur ein Wechsel im selben Schritt gleitet; nach einer Pause (z. B. Suche) erscheint sie einfach.
    if (from && performance.now() - from.at < 50 && !reducedMotion()) {
      const to = el.getBoundingClientRect();
      el.animate(
        [
          { transform: `translate(${from.rect.left - to.left}px, ${from.rect.top - to.top}px)`, width: `${from.rect.width}px`, height: `${from.rect.height}px` },
          { transform: "none", width: `${to.width}px`, height: `${to.height}px` },
        ],
        { duration: BASE_MS, easing: EASE_OUT },
      );
    }
    return () => {
      lastMark = { rect: el.getBoundingClientRect(), at: performance.now() };
    };
  }, []);
  return <span ref={ref} className="nav-mark" aria-hidden="true" />;
}

/** Klappt Inhalt weich auf und zu; zugeklappt ist er nicht im Dokument. */
export function Collapse({ open, className, children }: { open: boolean; className?: string; children: ReactNode }) {
  const [mounted, setMounted] = useState(open);
  if (open && !mounted) setMounted(true);
  const ref = useRef<HTMLDivElement>(null);
  const was = useRef(open);
  useLayoutEffect(() => {
    if (was.current === open) return;
    was.current = open;
    const el = ref.current;
    if (!el) return;
    const ms = reducedMotion() ? 0 : BASE_MS;
    const full = { height: `${el.offsetHeight}px`, opacity: 1 };
    const none = { height: "0px", opacity: 0 };
    el.style.overflow = "clip";
    const a = el.animate(open ? [none, full] : [full, none], { duration: ms, easing: EASE_OUT, fill: open ? "none" : "forwards" });
    const t = setTimeout(() => (open ? (el.style.overflow = "") : setMounted(false)), ms);
    return () => {
      clearTimeout(t);
      a.cancel();
    };
  }, [open]);
  if (!mounted) return null;
  return (
    <div ref={ref} className={`collapse${className ? ` ${className}` : ""}`} inert={!open}>
      {children}
    </div>
  );
}
