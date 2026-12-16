// Listenzeile mit Wischgesten (4.5): nach rechts erledigt, nach links Aktionen (Frist zuerst).
// Die Zeile folgt dem Finger 1:1; unter der Schwelle liegt dahinter Grau, darüber Grün mit Haken bzw.
// Orange mit Kalender. Ausgelöst wird im Moment des Loslassens; die Zeile federt dabei zurück.
// Gestaltung nach Vorlage: weiße Karte, runder Haken in Prioritätsfarbe, Datum mit Kalendersymbol in Farbstufe.
import { Text, View } from "react-native";
import { GestureDetector, Pressable as GesturePressable, usePanGesture } from "react-native-gesture-handler";
import { useCallback, useEffect, useRef } from "react";
import Animated, { Easing, cancelAnimation, interpolateColor, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { COMPLETE_FADE_MS, T, type CompletionPhase } from "@markdoist/app";
import { inInbox, type Temporal, type TaskView } from "@markdoist/core";
import { dueLabel, scheduledText, toneColor } from "../format";
import { prioColor, useTheme } from "../theme";
import { CalendarIcon, CheckCircleIcon, Glyph, InboxIcon } from "./icons";
import { CheckCircle } from "./check-circle";

interface Props {
  view: TaskView;
  today: Temporal.PlainDate;
  tz: string;
  /** Lage in der Kartengruppe: abgerundete Ecken oben/unten */
  first?: boolean;
  last?: boolean;
  /** „Eingang“ rechts anzeigen (nicht in der Eingangsansicht selbst) */
  showInbox?: boolean;
  /** Abhak-Ablauf: Zielzustand zeigen bzw. ausblenden */
  phase?: CompletionPhase;
  onLeft?(): void;
  onOpen(): void;
  onToggle(): void;
  onActions(): void;
}

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);
// Wischen erst nach deutlicher Seitwärtsbewegung; wer zuerst senkrecht zieht, scrollt die Liste.
const SWIPE_ACTIVE_X: [number, number] = [-20, 20];
const SWIPE_FAIL_Y: [number, number] = [-10, 10];
// Ab hier färbt sich der Streifen und das Loslassen löst aus (aus der Vorlage ausgemessen, dp).
const SWIPE_THRESHOLD = 56;
// Ab diesem Anteil der Zeilenbreite folgt die Zeile nur noch gedämpft.
const SWIPE_RUBBER_FROM = 0.6;
// Dämpfungsgrad ≈ 0,7: Die Zeile schwingt beim Zurückfedern nur wenige dp über.
const SWIPE_SPRING = { stiffness: 260, damping: 23, mass: 1 };
const ICON = 22;

export function TaskRow({ view, today, tz, first = true, last = true, showInbox = true, phase, onLeft, onOpen, onToggle, onActions }: Props) {
  const c = useTheme();
  const f = view.task.fields;
  const done = f.status === "done";
  // Während des Ablaufs zeigt der Haken den Zielzustand (gesetzt bzw. beim Wiederöffnen entfernt).
  const checked = done !== (phase !== undefined);
  const reduced = useReducedMotion();
  const fade = useSharedValue(1);
  const leftRef = useRef(onLeft);
  useEffect(() => {
    leftRef.current = onLeft;
  });
  const left = useCallback(() => leftRef.current?.(), []);
  // Aktionen über Refs: Die Worklets der Geste rufen so immer die aktuelle Aufgabe auf.
  const actRef = useRef({ onToggle, onActions, readOnly: view.readOnly });
  useEffect(() => {
    actRef.current = { onToggle, onActions, readOnly: view.readOnly };
  });
  const fire = useCallback((dir: number) => {
    const a = actRef.current;
    if (a.readOnly) return;
    // Nach rechts = erledigen, nach links = Aktionen (4.5).
    if (dir > 0) a.onToggle();
    else a.onActions();
  }, []);
  const tx = useSharedValue(0);
  const armed = useSharedValue(0);
  const armedP = useSharedValue(0);
  const width = useSharedValue(0);
  // Zustand hängt am phase-Prop, nicht an der Zeile: FlashList verwendet Zeilen wieder.
  useEffect(() => {
    if (phase === "leaving") {
      // Die Rückfeder kann hier noch wenige dp überschwingen: bündig stellen, sonst bliebe beim
      // Ausblenden ein Spalt neben der Zeile. Der Sprung geht im Ausblenden unter.
      cancelAnimation(tx);
      tx.set(0);
      fade.set(
        withTiming(0, { duration: reduced ? 0 : COMPLETE_FADE_MS, easing: EASE_OUT }, (finished) => {
          if (finished) scheduleOnRN(left);
        }),
      );
    } else fade.set(1);
  }, [phase, view.task.ref, reduced, fade, left, tx]);
  // FlashList verwendet Zeilen wieder: Eine laufende Feder gehört zur alten Aufgabe.
  useEffect(() => {
    cancelAnimation(tx);
    cancelAnimation(armedP);
    tx.set(0);
    armed.set(0);
    armedP.set(0);
  }, [view.task.ref, tx, armed, armedP]);
  const fadeStyle = useAnimatedStyle(() => ({ opacity: fade.get() }));
  const pan = usePanGesture({
    enabled: !phase && !view.readOnly,
    activeOffsetX: SWIPE_ACTIVE_X,
    failOffsetY: SWIPE_FAIL_Y,
    onUpdate: (e) => {
      "worklet";
      const t = e.translationX;
      const limit = width.get() * SWIPE_RUBBER_FROM;
      const a = Math.abs(t);
      const x = limit > 0 && a > limit ? Math.sign(t) * (limit + (a - limit) * 0.35) : t;
      tx.set(x);
      const next = Math.abs(x) >= SWIPE_THRESHOLD ? 1 : 0;
      if (next !== armed.get()) {
        armed.set(next);
        armedP.set(withTiming(next, { duration: 90 }));
      }
    },
    onDeactivate: (e) => {
      "worklet";
      const dir = armed.get() && !e.canceled ? Math.sign(tx.get()) : 0;
      // Sofort auslösen: Der Haken ploppt, während die Zeile zurückfedert. Auf das Ende der Feder
      // zu warten kostete ≈ 0,8 s, weil sie unsichtbar im Sub-Pixel-Bereich ausschwingt.
      if (dir) scheduleOnRN(fire, dir);
      // Beim Zurückfedern ist der Streifen wieder grau, auch das Überschwingen auf der Gegenseite.
      armed.set(0);
      armedP.set(withTiming(0, { duration: 90 }));
      tx.set(reduced ? 0 : withSpring(0, { ...SWIPE_SPRING, velocity: e.velocityX }));
    },
  });
  // Ohne Versatz und beim Ausblenden ist die Farbschicht unsichtbar: Sie schien sonst durch die blasser werdende Zeile.
  // Solange der Haken nur gezeigt wird („checked“), bleibt sie stehen, die Zeile federt ja noch zurück.
  const hidden = phase === "leaving";
  const bgStyle = useAnimatedStyle(() => {
    const x = tx.get();
    return {
      opacity: hidden || x === 0 ? 0 : 1,
      backgroundColor: interpolateColor(armedP.get(), [0, 1], [c.swipeIdle, x > 0 ? c.swipeDone : c.swipeSchedule]),
    };
  });
  const doneIconStyle = useAnimatedStyle(() => ({ opacity: tx.get() > 0 ? 1 : 0, transform: [{ scale: 0.85 + 0.15 * armedP.get() }] }));
  const schedIconStyle = useAnimatedStyle(() => ({ opacity: tx.get() < 0 ? 1 : 0, transform: [{ scale: 0.85 + 0.15 * armedP.get() }] }));
  const rowStyle = useAnimatedStyle(() => ({ transform: [{ translateX: tx.get() }] }));
  const warn = view.diagnostics.some((d) => d.severity !== "info");
  const ring = prioColor(c, f.priority);
  // Die Frist trägt Farbe und „bis“. Das Planungsdatum steht nur ohne Frist grau als „ab …“ da;
  // mit Frist ist es in der Zeile überflüssig und steht im Detail (4.2).
  const due = view.due ? dueLabel(view.due, today, tz, view.overdue) : null;
  const sch = view.scheduled && !due ? scheduledText(view.scheduled, today, tz) : null;
  const meta = !!(due || sch || view.series || warn || f.status === "in-progress" || (showInbox && inInbox(view) && !done));
  const radius = { borderTopLeftRadius: first ? 12 : 0, borderTopRightRadius: first ? 12 : 0, borderBottomLeftRadius: last ? 12 : 0, borderBottomRightRadius: last ? 12 : 0 };
  return (
    <Animated.View pointerEvents={phase === "leaving" ? "none" : "auto"} style={[{ marginHorizontal: 8, marginBottom: last ? 0 : 2, overflow: "hidden", ...radius }, fadeStyle]}>
      <GestureDetector gesture={pan}>
        <Animated.View onLayout={(e) => width.set(e.nativeEvent.layout.width)}>
          <Animated.View pointerEvents="none" style={[{ position: "absolute", top: 0, bottom: 0, left: 0, right: 0, justifyContent: "center" }, bgStyle]}>
            <Animated.View style={[{ position: "absolute", left: 20 }, doneIconStyle]}>
              <CheckCircleIcon color={c.onSwipeDone} size={ICON} />
            </Animated.View>
            <Animated.View style={[{ position: "absolute", right: 20 }, schedIconStyle]}>
              <CalendarIcon color={c.onSwipeSchedule} size={ICON} />
            </Animated.View>
          </Animated.View>
          {/* Haken und Zeile liegen nebeneinander statt ineinander: verschachtelt lösten
              beide aus, ein Tipp auf den Haken öffnete zusätzlich das Detail. */}
          <Animated.View style={[{ flexDirection: "row", backgroundColor: c.surface }, rowStyle]}>
            <GesturePressable
              onPress={view.readOnly ? undefined : onToggle}
              accessibilityRole="checkbox"
              accessibilityState={{ checked }}
              accessibilityLabel={done ? T.actions.reopen : T.actions.complete}
              testID={`check-${f.title}`}
              style={{ paddingLeft: 16, paddingRight: 14, paddingVertical: 12 }}
            >
              <CheckCircle checked={checked} phase={phase} ring={ring} strong={f.priority !== "none"} id={view.task.ref} />
            </GesturePressable>
            <GesturePressable
              onPress={onOpen}
              onLongPress={onActions}
              delayLongPress={600}
              android_ripple={{ color: c.surfaceHigh }}
              style={{ flex: 1, gap: 4, paddingRight: 14, paddingVertical: 12 }}
              testID={`row-${f.title}`}
              accessibilityLabel={`${f.title}${view.overdue ? `, ${T.badges.overdue}` : ""}`}
              accessibilityActions={[
                { name: "toggle", label: done ? T.actions.reopen : T.actions.complete },
                { name: "actions", label: "Aktionen" },
              ]}
              onAccessibilityAction={(e) => {
                if (view.readOnly) return;
                if (e.nativeEvent.actionName === "toggle") onToggle();
                else if (e.nativeEvent.actionName === "actions") onActions();
              }}
            >
              <Text numberOfLines={4} style={{ color: done ? c.muted : c.fg, fontSize: 16, lineHeight: 22, textDecorationLine: done ? "line-through" : "none" }}>
                {f.title}
              </Text>
              {meta && (
                <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                  <View style={{ flex: 1, flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 10, rowGap: 2 }}>
                    {due && (
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
                        <CalendarIcon color={toneColor(c, due.tone)} size={12} />
                        <Text style={{ color: toneColor(c, due.tone), fontSize: 13 }}>{due.text}</Text>
                        {view.series && <Glyph color={toneColor(c, due.tone)} size={13}>↻</Glyph>}
                      </View>
                    )}
                    {sch && (
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
                        <Text style={{ color: c.muted, fontSize: 13 }}>{sch}</Text>
                        {view.series && <Glyph color={c.muted} size={13}>↻</Glyph>}
                      </View>
                    )}
                    {view.series && !due && !sch && <Glyph color={c.muted} size={13}>↻</Glyph>}
                    {f.status === "in-progress" && <Text style={{ color: c.p3, fontSize: 13 }}>{T.status["in-progress"]}</Text>}
                    {warn && <Text style={{ color: c.warn, fontSize: 13 }}>⚠ {T.badges.warning}</Text>}
                  </View>
                  {showInbox && inInbox(view) && !done && (
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
                      <Text style={{ color: c.muted, fontSize: 13 }}>{T.badges.inbox}</Text>
                      <InboxIcon color={c.muted} size={12} />
                    </View>
                  )}
                </View>
              )}
            </GesturePressable>
          </Animated.View>
        </Animated.View>
      </GestureDetector>
    </Animated.View>
  );
}
