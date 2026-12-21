// Checklisten im Editor (4.4): „- [ ]“ steht als anklickbares Kästchen da, der Text bleibt normal bearbeitbar.
// Der Quelltext ist unverändert; nur die Darstellung ersetzt Aufzählungszeichen und Klammern.
import { findCheckboxes } from "@markdoist/core";
import { EditorState, RangeSetBuilder } from "@codemirror/state";
import { Decoration, EditorView, ViewPlugin, WidgetType, type DecorationSet, type ViewUpdate } from "@codemirror/view";

class CheckWidget extends WidgetType {
  constructor(
    readonly checked: boolean,
    readonly text: string,
    readonly disabled: boolean,
    readonly onCheck: () => void,
  ) {
    super();
  }
  override eq(o: CheckWidget) {
    return o.checked === this.checked && o.text === this.text && o.disabled === this.disabled;
  }
  override toDOM(view: EditorView) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = `cm-check${this.checked ? " checked" : ""}`;
    b.disabled = this.disabled;
    b.setAttribute("role", "checkbox");
    b.setAttribute("aria-checked", String(this.checked));
    b.setAttribute("aria-label", this.text);
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.5 12.3l3 3 6-6.3" /></svg>';
    // Der Fokus bleibt, wo er ist: Abhaken soll den Editor nicht in den Schreibmodus versetzen.
    b.addEventListener("mousedown", (e) => e.preventDefault());
    b.addEventListener("click", (e) => {
      e.preventDefault();
      const line = view.state.doc.lineAt(view.posAtDOM(b));
      const at = line.text.search(/\[[ xX]\]/);
      if (at < 0) return;
      const from = line.from + at + 1;
      view.dispatch({ changes: { from, to: from + 1, insert: this.checked ? " " : "x" } });
      this.onCheck();
    });
    return b;
  }
  override ignoreEvent() {
    return true;
  }
}

const doneLine = Decoration.line({ class: "cm-done" });

function build(state: EditorState, onCheck: () => void): DecorationSet {
  const out = new RangeSetBuilder<Decoration>();
  const disabled = state.readOnly;
  for (const c of findCheckboxes(state.doc.toString())) {
    const line = state.doc.line(c.line + 1);
    const open = c.col - 1; // „[“
    const indent = line.text.length - line.text.trimStart().length;
    // Nur eine reine Aufzählung davor ersetzen; in Zitaten u. Ä. bleibt der Quelltext stehen.
    if (!/^(?:[-*+]|\d+[.)])[ \t]+$/.test(line.text.slice(indent, open))) continue;
    const end = Math.min(open + 4, line.text.length);
    if (c.checked) out.add(line.from, line.from, doneLine);
    out.add(line.from + indent, line.from + end, Decoration.replace({ widget: new CheckWidget(c.checked, c.text, disabled, onCheck) }));
  }
  return out.finish();
}

export function checkboxes(onCheck: () => void) {
  const plugin = ViewPlugin.fromClass(
    class {
      decorations: DecorationSet;
      constructor(view: EditorView) {
        this.decorations = build(view.state, onCheck);
      }
      update(u: ViewUpdate) {
        if (u.docChanged) this.decorations = build(u.state, onCheck);
      }
    },
    {
      decorations: (p) => p.decorations,
      // Pfeiltasten und Löschen behandeln das Kästchen als ein Zeichen.
      provide: (p) => EditorView.atomicRanges.of((view) => view.plugin(p)?.decorations ?? Decoration.none),
    },
  );
  return plugin;
}
