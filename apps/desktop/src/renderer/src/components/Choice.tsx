// Auswahl zum Antippen (4.3): Umschalter für wenige feste Werte, Chips für Filter und längere Listen.
import { IconClose } from "./Icons";

type Options<V extends string> = readonly (readonly [V, string])[];

/** Genau einer von wenigen Werten, nebeneinander */
export function Segments<V extends string>({ label, value, options, onChange, testId }: { label: string; value: V; options: Options<V>; onChange(v: V): void; testId?: string }) {
  return (
    <div className="segments" role="group" aria-label={label} data-testid={testId}>
      {options.map(([v, l]) => (
        <button key={v} type="button" aria-pressed={v === value} onClick={() => onChange(v)} data-testid={testId && `${testId}-${v}`}>
          {l}
        </button>
      ))}
    </div>
  );
}

/** Chips unter einer Überschrift; `onToggle` entscheidet, ob einer oder mehrere gelten. */
export function Chips<V extends string>({ label, value, options, onToggle, testId }: { label: string; value: readonly V[]; options: Options<V>; onToggle(v: V): void; testId?: string }) {
  return (
    <div className="chips" role="group" aria-label={label} data-testid={testId}>
      <div className="chips-label">{label}</div>
      {options.map(([v, l]) => (
        <button key={v} type="button" className="pill" aria-pressed={value.includes(v)} onClick={() => onToggle(v)} data-testid={testId && `${testId}-${v}`}>
          {l}
        </button>
      ))}
    </div>
  );
}

export interface ActiveFilter {
  key: string;
  text: string;
  onRemove(): void;
}

/** Aktive Filter über der Liste; ein Klick entfernt den Filter. */
export function ActiveFilters({ items }: { items: ActiveFilter[] }) {
  return items.map((f) => (
    <button key={f.key} type="button" className="pill active-filter" onClick={f.onRemove} aria-label={`Filter „${f.text}“ entfernen`} title="Filter entfernen" data-testid={`active-filter-${f.key}`}>
      {f.text}
      <IconClose size={16} />
    </button>
  ));
}
