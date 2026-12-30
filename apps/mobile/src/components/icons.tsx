// Liniensymbole im Stil der Vorlage, aus Views gezeichnet (kein SVG, kein neuer nativer Build nötig).
import { Text, View } from "react-native";

type P = { color: string; size?: number };

const stroke = (size: number) => Math.max(1.4, Math.round(size / 11));

/** Kalenderblatt; mit `day` als Tageszahl, mit `filled` als gefüllte Fläche (aktive „Heute“-Schaltfläche). */
export function CalendarIcon({ color, size = 14, day, filled, fillText = "#fff" }: P & { day?: number; filled?: boolean; fillText?: string }) {
  const b = stroke(size);
  return (
    <View
      style={{
        width: size,
        height: size,
        borderWidth: b,
        borderTopWidth: Math.max(b * 2, size * 0.22),
        borderColor: color,
        borderRadius: size * 0.2,
        backgroundColor: filled ? color : "transparent",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {day !== undefined ? (
        <Text style={{ color: filled ? fillText : color, fontSize: size * 0.48, lineHeight: size * 0.56, fontWeight: "700", includeFontPadding: false }}>{day}</Text>
      ) : (
        <View style={{ position: "absolute", bottom: size * 0.12, right: size * 0.14, width: size * 0.26, height: b, backgroundColor: color }} />
      )}
    </View>
  );
}

/** Ablagefach (Eingang). */
export function InboxIcon({ color, size = 14, filled }: P & { filled?: boolean }) {
  const b = stroke(size);
  const top = size * 0.42;
  return (
    <View style={{ width: size, height: size * 0.9, borderWidth: b, borderColor: color, borderRadius: size * 0.2, overflow: "hidden" }}>
      {filled && <View style={{ position: "absolute", left: 0, right: 0, top, bottom: 0, backgroundColor: color }} />}
      <View style={{ position: "absolute", left: 0, width: size * 0.28, top, height: b, backgroundColor: color }} />
      <View style={{ position: "absolute", right: 0, width: size * 0.28, top, height: b, backgroundColor: color }} />
      <View
        style={{
          position: "absolute",
          left: size * 0.24,
          right: size * 0.24,
          top,
          height: size * 0.22,
          borderWidth: b,
          borderTopWidth: 0,
          borderColor: color,
          borderBottomLeftRadius: size * 0.12,
          borderBottomRightRadius: size * 0.12,
          backgroundColor: filled ? color : "transparent",
        }}
      />
    </View>
  );
}

/** Kalender mit Punkteraster (Alle offenen). */
export function GridIcon({ color, size = 14 }: P) {
  const b = stroke(size);
  const dot = Math.max(2, size * 0.13);
  return (
    <View style={{ width: size, height: size, borderWidth: b, borderTopWidth: Math.max(b * 2, size * 0.2), borderColor: color, borderRadius: size * 0.2, padding: size * 0.1, flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", alignContent: "space-around" }}>
      {Array.from({ length: 6 }, (_, i) => (
        <View key={i} style={{ width: dot, height: dot, borderRadius: 1, backgroundColor: color, marginHorizontal: size * 0.02 }} />
      ))}
    </View>
  );
}

/** Vier Kacheln (Alle); das Kalendergitter gehört zu „Geplant“. */
export function TilesIcon({ color, size = 14 }: P) {
  const b = stroke(size);
  const tile = size * 0.42;
  return (
    <View style={{ width: size, height: size, flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", alignContent: "space-between" }}>
      {Array.from({ length: 4 }, (_, i) => (
        <View key={i} style={{ width: tile, height: tile, borderWidth: b, borderColor: color, borderRadius: size * 0.08 }} />
      ))}
    </View>
  );
}

/** Kreis mit Haken (Erledigt). */
export function CheckCircleIcon({ color, size = 14 }: P) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, borderWidth: stroke(size), borderColor: color, alignItems: "center", justifyContent: "center" }}>
      <Text style={{ color, fontSize: size * 0.62, lineHeight: size * 0.72, fontWeight: "700", includeFontPadding: false }}>✓</Text>
    </View>
  );
}

/** Drei waagerechte Striche. */
export function MenuIcon({ color, size = 18 }: P) {
  const b = stroke(size);
  return (
    <View style={{ width: size, height: size * 0.72, justifyContent: "space-between" }}>
      {[0, 1, 2].map((i) => (
        <View key={i} style={{ height: b, borderRadius: b, backgroundColor: color }} />
      ))}
    </View>
  );
}

/** Drei senkrechte Punkte (⋮). */
export function DotsIcon({ color, size = 18 }: P) {
  const d = Math.max(3, size * 0.2);
  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "space-between", paddingVertical: size * 0.04 }}>
      {[0, 1, 2].map((i) => (
        <View key={i} style={{ width: d, height: d, borderRadius: d / 2, backgroundColor: color }} />
      ))}
    </View>
  );
}

/** Drei waagrechte Punkte (⋯), Reiter „Mehr“. */
export function MoreIcon({ color, size = 18 }: P) {
  const d = Math.max(3, size * 0.2);
  return (
    <View style={{ width: size, height: size, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: size * 0.04 }}>
      {[0, 1, 2].map((i) => (
        <View key={i} style={{ width: d, height: d, borderRadius: d / 2, backgroundColor: color }} />
      ))}
    </View>
  );
}

/** Mülltonne (Müllabfuhr, 4.7): Deckel und Korpus. */
export function BinIcon({ color, size = 18 }: P) {
  const b = stroke(size);
  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "flex-end", paddingBottom: size * 0.04 }}>
      <View style={{ width: size * 0.3, height: b, backgroundColor: color, marginBottom: size * 0.04 }} />
      <View style={{ width: size * 0.84, height: b, borderRadius: b, backgroundColor: color }} />
      <View style={{ width: size * 0.64, height: size * 0.62, borderWidth: b, borderTopWidth: 0, borderColor: color, borderBottomLeftRadius: size * 0.1, borderBottomRightRadius: size * 0.1 }} />
    </View>
  );
}

/** Ordner: Reiter oben links, darunter der Körper. */
export function FolderIcon({ color, size = 18 }: P) {
  const b = stroke(size);
  return (
    <View style={{ width: size, height: size, justifyContent: "center" }}>
      <View style={{ width: size * 0.4, height: size * 0.16, marginLeft: size * 0.06, borderWidth: b, borderBottomWidth: 0, borderColor: color, borderTopLeftRadius: size * 0.08, borderTopRightRadius: size * 0.08 }} />
      <View style={{ width: size * 0.9, height: size * 0.6, marginLeft: size * 0.05, borderWidth: b, borderColor: color, borderRadius: size * 0.1, borderTopLeftRadius: 0 }} />
    </View>
  );
}

/** Papierkorb: Eimer mit Deckel und zwei Rillen, anders als die Mülltonne der Müllabfuhr. */
export function TrashIcon({ color, size = 18 }: P) {
  const b = stroke(size);
  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "flex-end", paddingBottom: size * 0.04 }}>
      <View style={{ width: size * 0.3, height: size * 0.1, borderWidth: b, borderBottomWidth: 0, borderColor: color, borderTopLeftRadius: b, borderTopRightRadius: b }} />
      <View style={{ width: size * 0.84, height: b, borderRadius: b, backgroundColor: color }} />
      <View style={{ width: size * 0.64, height: size * 0.62, borderWidth: b, borderTopWidth: 0, borderColor: color, borderBottomLeftRadius: size * 0.1, borderBottomRightRadius: size * 0.1, flexDirection: "row", justifyContent: "center", gap: size * 0.12, paddingTop: size * 0.1 }}>
        <View style={{ width: b, height: size * 0.36, backgroundColor: color }} />
        <View style={{ width: b, height: size * 0.36, backgroundColor: color }} />
      </View>
    </View>
  );
}

/** Blatt mit Zeilen (Anzeige: Filter und Sortierung); `dot` markiert aktive Einstellungen. */
export function ViewOptionsIcon({ color, size = 20, dot }: P & { dot?: string }) {
  const b = stroke(size);
  return (
    <View style={{ width: size, height: size }}>
      <View style={{ position: "absolute", left: size * 0.08, right: size * 0.14, top: size * 0.12, bottom: size * 0.06, borderWidth: b, borderColor: color, borderRadius: size * 0.14, paddingHorizontal: size * 0.14, justifyContent: "space-evenly" }}>
        {[0.5, 0.5, 0.35].map((w, i) => (
          <View key={i} style={{ height: b, width: size * w, backgroundColor: color }} />
        ))}
      </View>
      {dot && <View style={{ position: "absolute", right: 0, top: 0, width: size * 0.34, height: size * 0.34, borderRadius: size, backgroundColor: dot }} />}
    </View>
  );
}

export function SearchIcon({ color, size = 18 }: P) {
  const b = stroke(size);
  return (
    <View style={{ width: size, height: size }}>
      <View style={{ width: size * 0.72, height: size * 0.72, borderRadius: size, borderWidth: b, borderColor: color }} />
      <View style={{ position: "absolute", width: size * 0.36, height: b * 1.2, backgroundColor: color, right: -size * 0.02, bottom: size * 0.12, transform: [{ rotate: "45deg" }] }} />
    </View>
  );
}

export function FlagIcon({ color, size = 14 }: P) {
  const b = stroke(size);
  return (
    <View style={{ width: size, height: size }}>
      <View style={{ position: "absolute", left: size * 0.1, top: 0, bottom: 0, width: b, backgroundColor: color }} />
      <View style={{ position: "absolute", left: size * 0.1, top: size * 0.06, width: size * 0.75, height: size * 0.5, borderWidth: b, borderColor: color, borderTopRightRadius: 2, borderBottomRightRadius: 2 }} />
    </View>
  );
}

export function ClockIcon({ color, size = 14 }: P) {
  const b = stroke(size);
  return (
    <View style={{ width: size, height: size, borderRadius: size, borderWidth: b, borderColor: color }}>
      <View style={{ position: "absolute", left: size / 2 - b, top: size * 0.18, width: b, height: size * 0.34, backgroundColor: color }} />
      <View style={{ position: "absolute", left: size / 2 - b, top: size / 2 - b, width: size * 0.26, height: b, backgroundColor: color }} />
    </View>
  );
}

/** Zeilen unterschiedlicher Länge (Beschreibung). */
export function LinesIcon({ color, size = 14 }: P) {
  const b = stroke(size);
  return (
    <View style={{ width: size, height: size * 0.8, justifyContent: "space-between" }}>
      {[1, 1, 1, 0.6].map((w, i) => (
        <View key={i} style={{ height: b, width: size * w, backgroundColor: color }} />
      ))}
    </View>
  );
}

export function PlusIcon({ color, size = 16, weight }: P & { weight?: number }) {
  const b = weight ?? stroke(size);
  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      <View style={{ position: "absolute", width: size, height: b, borderRadius: b, backgroundColor: color }} />
      <View style={{ position: "absolute", width: b, height: size, borderRadius: b, backgroundColor: color }} />
    </View>
  );
}

/** Kleine Textsymbole, die als Glyphe gut genug aussehen. */
export function Glyph({ children, color, size = 14, bold }: P & { children: string; bold?: boolean }) {
  return <Text style={{ color, fontSize: size, lineHeight: size * 1.15, fontWeight: bold ? "700" : "400", includeFontPadding: false }}>{children}</Text>;
}

/** Haken ohne Kreis (erledigtes Vorkommen). */
export function CheckIcon({ color, size = 14, weight }: P & { weight?: number }) {
  const b = weight ?? Math.max(2, size / 7);
  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      <View style={{ width: size * 0.62, height: size * 0.34, borderLeftWidth: b, borderBottomWidth: b, borderColor: color, transform: [{ translateY: -size * 0.08 }, { rotate: "-45deg" }] }} />
    </View>
  );
}

/** Winkelpfeil; Standard nach rechts (weiter), `dir` dreht ihn. */
export function ChevronIcon({ color, size = 14, dir = "right" }: P & { dir?: "right" | "down" | "left" }) {
  const b = stroke(size) + 0.4;
  const rot = { right: "-45deg", down: "45deg", left: "135deg" }[dir];
  const shift = { right: { translateX: -size * 0.1 }, down: { translateY: -size * 0.1 }, left: { translateX: size * 0.1 } }[dir];
  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      <View style={{ width: size * 0.5, height: size * 0.5, borderRightWidth: b, borderBottomWidth: b, borderColor: color, transform: [shift, { rotate: rot }] }} />
    </View>
  );
}

/** Dreieck mit Strich (überspringen). */
export function SkipIcon({ color, size = 14 }: P) {
  const b = stroke(size) + 0.4;
  const h = size * 0.7;
  return (
    <View style={{ width: size, height: size, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: size * 0.06 }}>
      <View style={{ width: 0, height: 0, borderTopWidth: h / 2, borderBottomWidth: h / 2, borderLeftWidth: size * 0.55, borderTopColor: "transparent", borderBottomColor: "transparent", borderLeftColor: color }} />
      <View style={{ width: b, height: h, borderRadius: b, backgroundColor: color }} />
    </View>
  );
}

/** Offener Kreis mit Pfeilspitze (Wiederholung). */
export function RepeatIcon({ color, size = 14 }: P) {
  const b = stroke(size) + 0.2;
  const head = size * 0.22;
  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      <View style={{ width: size * 0.84, height: size * 0.84, borderRadius: size, borderWidth: b, borderColor: color, borderTopColor: "transparent", transform: [{ rotate: "45deg" }] }} />
      <View
        style={{
          position: "absolute",
          top: size * 0.02,
          right: size * 0.04,
          width: 0,
          height: 0,
          borderLeftWidth: head,
          borderRightWidth: head,
          borderBottomWidth: head * 1.3,
          borderLeftColor: "transparent",
          borderRightColor: "transparent",
          borderBottomColor: color,
          transform: [{ rotate: "100deg" }],
        }}
      />
    </View>
  );
}

/** Kreis mit Quadrat (beenden). */
export function StopIcon({ color, size = 14 }: P) {
  return (
    <View style={{ width: size, height: size, borderRadius: size, borderWidth: stroke(size), borderColor: color, alignItems: "center", justifyContent: "center" }}>
      <View style={{ width: size * 0.32, height: size * 0.32, borderRadius: 1.5, backgroundColor: color }} />
    </View>
  );
}

/** Zettel mit Haken und Zeilen (Listen). */
export function ChecklistIcon({ color, size = 14 }: P) {
  const b = stroke(size);
  const box = size * 0.22;
  return (
    <View style={{ width: size, height: size, justifyContent: "space-around", paddingVertical: size * 0.04 }}>
      {[0, 1, 2].map((i) => (
        <View key={i} style={{ flexDirection: "row", alignItems: "center", gap: size * 0.12 }}>
          <View style={{ width: box, height: box, borderWidth: b, borderColor: color, borderRadius: box * 0.25 }} />
          <View style={{ flex: 1, height: b, borderRadius: b, backgroundColor: color }} />
        </View>
      ))}
    </View>
  );
}

/** Griff zum Ziehen (zwei Spalten Punkte). */
export function GripIcon({ color, size = 18 }: P) {
  const d = Math.max(3, size * 0.17);
  return (
    <View style={{ width: size * 0.6, height: size, flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", alignContent: "space-around" }}>
      {Array.from({ length: 6 }, (_, i) => (
        <View key={i} style={{ width: d, height: d, borderRadius: d / 2, backgroundColor: color }} />
      ))}
    </View>
  );
}

/** Spitze Klammern für „Programmieren“ (4.8). */
export function CodeIcon({ color, size = 14 }: P) {
  return (
    <View style={{ width: size * 1.3, height: size, alignItems: "center", justifyContent: "center" }}>
      <Glyph color={color} size={size * 0.85} bold>{"</>"}</Glyph>
    </View>
  );
}

/** Zwei Personen (geteilte Listen, 4.15): vorne ganz, dahinter angeschnitten. */
export function SharedIcon({ color, size = 18 }: P) {
  const b = stroke(size);
  const person = (left: number, w: number) => (
    <View style={{ position: "absolute", left, bottom: size * 0.1, alignItems: "center", width: w }}>
      <View style={{ width: size * 0.34, height: size * 0.34, borderRadius: size * 0.17, borderWidth: b, borderColor: color, marginBottom: size * 0.06 }} />
      <View style={{ width: w, height: size * 0.32, borderWidth: b, borderBottomWidth: 0, borderColor: color, borderTopLeftRadius: w * 0.5, borderTopRightRadius: w * 0.5 }} />
    </View>
  );
  return (
    <View style={{ width: size, height: size }}>
      {person(0, size * 0.62)}
      <View style={{ position: "absolute", left: size * 0.68, top: 0, width: size * 0.36, height: size, overflow: "hidden" }}>{person(-size * 0.26, size * 0.6)}</View>
    </View>
  );
}

/** Mikrofon (Diktieren, 4.9): Kapsel, Bügel, Fuß. */
export function MicIcon({ color, size = 16 }: P) {
  const b = stroke(size);
  return (
    <View style={{ width: size, height: size, alignItems: "center" }}>
      <View style={{ width: size * 0.4, height: size * 0.58, borderRadius: size * 0.2, borderWidth: b, borderColor: color }} />
      <View style={{ position: "absolute", top: size * 0.3, width: size * 0.68, height: size * 0.42, borderWidth: b, borderTopWidth: 0, borderColor: color, borderBottomLeftRadius: size * 0.34, borderBottomRightRadius: size * 0.34 }} />
      <View style={{ position: "absolute", top: size * 0.72, width: b, height: size * 0.18, backgroundColor: color }} />
      <View style={{ position: "absolute", top: size * 0.88, width: size * 0.4, height: b, borderRadius: b, backgroundColor: color }} />
    </View>
  );
}
