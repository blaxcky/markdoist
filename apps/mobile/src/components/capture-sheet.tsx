// Eingabeblatt der Erfassung (4.1): Blatt über der Liste, Titelzeile, darunter Chips und Plus-Knopf über der Tastatur.
// Gemeinsam für neue Aufgaben, neue Listen und Listeneinträge (4.6); läuft als kopfloses transparentModal.
// Mit `heading` gegliedert (Programmier-Eintrag, 4.10): Kopfzeile, gerahmtes Feld, abgetrennte Aktionsleiste.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AppState, Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import Animated, { Easing, SlideInDown, interpolate, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "../theme";
import { PlusIcon } from "./icons";

interface Props {
  value: string;
  onChangeText(text: string): void;
  /** Hinterlegte Stelle im Text, z. B. der erkannte Termin (4.14); null = gerade keine. Nur setzen, wenn das Feld sie braucht. */
  highlight?: { at: number; length: number } | null;
  placeholder: string;
  onSubmit(): void;
  /** Senden möglich (Text vorhanden, kein Schreiben im Gang) */
  ready: boolean;
  /** Bleibt nach dem Senden offen (Listeneinträge): Das Feld behält den Fokus. */
  keepOpen?: boolean;
  /** Zusatzfelder unter der Titelzeile (Beschreibung) */
  extra?: ReactNode;
  /** Chips links neben dem Senden-Knopf */
  chips?: ReactNode;
  accessibilityLabel?: string;
  /** Freier Text mit Absätzen (Programmier-Eintrag, 4.10): Enter bricht um, gesendet wird nur mit dem Knopf. */
  paragraphs?: boolean;
  submitLabel: string;
  testID: { input: string; submit: string };
  /**
   * Gegliedertes Blatt (Programmier-Eintrag, 4.10): Kopfzeile mit Überschrift und Liste, gerahmtes Feld mit
   * Hinweis darunter, abgetrennte Aktionsleiste mit beschriftetem Senden-Knopf.
   */
  heading?: { title: string; context?: string; hint?: string };
  /** Ersetzt Hinweis und Aktionsleiste (ohne `heading`: die Chipzeile), solange etwas anderes läuft (Aufnahme). */
  panel?: ReactNode;
}

export function CaptureSheet({ value, onChangeText, highlight, placeholder, onSubmit, ready, keepOpen, extra, chips, accessibilityLabel, paragraphs, submitLabel, testID, heading, panel }: Props) {
  const c = useTheme();
  const nav = useNavigation();
  // Ohne Tastatur Abstand zur Gestenleiste halten (randlose Darstellung).
  const insets = useSafeAreaInsets();
  const [keyboard, setKeyboard] = useState(true);
  // Schon geschlossen (Tipp daneben, Senden, Bearbeiten): Die danach verschwindende Tastatur schließt nicht ein zweites Mal.
  const closing = useRef(false);
  const close = () => {
    if (closing.current || !nav.isFocused()) return;
    closing.current = true;
    nav.goBack();
  };
  useEffect(() => {
    // Erscheint die Tastatur nicht (Hardware-Tastatur, Feld ohne Fokus), braucht das Blatt den Abstand zur Leiste,
    // sonst liegt der Senden-Knopf unter der Navigationsleiste.
    const fallback = setTimeout(() => {
      if (!Keyboard.isVisible()) setKeyboard(false);
    }, 700);
    const show = Keyboard.addListener("keyboardDidShow", () => setKeyboard(true));
    const hide = Keyboard.addListener("keyboardDidHide", () => {
      setKeyboard(false);
      // Android verbraucht Zurück bei offener Tastatur selbst und schließt nur sie. Ein Schritt soll das ganze Blatt schließen.
      // Das Feld behält dabei den Fokus; verschwindet die Tastatur, weil ein Feld wegfällt (Beschreibung aus), bleibt das Blatt.
      if (Platform.OS === "android" && AppState.currentState === "active" && TextInput.State.currentlyFocusedInput()) close();
    });
    return () => {
      clearTimeout(fallback);
      show.remove();
      hide.remove();
    };
  }, []);
  // Wird Senden möglich, dreht sich das Plus zügig eine Vierteldrehung und der Knopf wird voll; bremst weich ab, ohne Nachschwingen.
  const armed = useSharedValue(ready ? 1 : 0);
  useEffect(() => {
    armed.value = withTiming(ready ? 1 : 0, { duration: 180, easing: Easing.out(Easing.cubic) });
  }, [ready, armed]);
  const buttonStyle = useAnimatedStyle(() => ({ opacity: interpolate(armed.value, [0, 1], [0.45, 1]) }));
  const plusStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${armed.value * 90}deg` }] }));
  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: c.backdrop }}>
      <Pressable style={{ flex: 1 }} onPress={close} accessibilityLabel="Schließen" testID="sheet-close" />
      <Animated.View entering={SlideInDown.duration(200)} style={{ backgroundColor: c.surface, borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingTop: 8, paddingBottom: 12 + (keyboard ? 0 : insets.bottom) }}>
        <View style={{ alignSelf: "center", width: 36, height: 4, borderRadius: 2, backgroundColor: c.outline, marginBottom: 4 }} />
        {heading ? (
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, paddingHorizontal: 18, paddingTop: 8, paddingBottom: 12 }}>
            <Text accessibilityRole="header" style={{ color: c.fg, fontSize: 17, fontWeight: "600" }}>
              {heading.title}
            </Text>
            {heading.context ? (
              <Text numberOfLines={1} style={{ flexShrink: 1, color: c.muted, fontSize: 13, backgroundColor: c.badge, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, overflow: "hidden" }} testID="sheet-context">
                {heading.context}
              </Text>
            ) : null}
          </View>
        ) : null}
        <View style={heading ? { paddingHorizontal: 12 } : undefined}>
        <TextInput
          autoFocus
          placeholder={placeholder}
          placeholderTextColor={c.muted}
          // Mit Hervorhebung kommt der Text als Kinder statt als `value`, nur so sind Teile davon gestaltbar.
          value={highlight === undefined ? value : undefined}
          // Mehrzeilig, damit lange Titel umbrechen und ganz sichtbar bleiben. Enter sendet weiterhin;
          // eingefügte Zeilenumbrüche werden zu Leerzeichen, der Titel bleibt eine Zeile.
          multiline
          onChangeText={(text) => onChangeText(paragraphs ? text : text.replace(/[ \t]*[\r\n]+[ \t]*/g, " "))}
          onSubmitEditing={paragraphs ? undefined : onSubmit}
          returnKeyType={paragraphs ? "default" : keepOpen ? "next" : "done"}
          submitBehavior={paragraphs ? "newline" : "submit"}
          cursorColor={c.primary}
          selectionColor={`${c.primary}55`}
          style={
            heading
              ? { color: c.fg, fontSize: 17, lineHeight: 24, paddingHorizontal: 14, paddingVertical: 12, minHeight: (panel ? 2 : 3) * 24 + 24, maxHeight: 8 * 24 + 24, textAlignVertical: "top", borderWidth: 1, borderColor: c.outline, borderRadius: 14, backgroundColor: c.field }
              : paragraphs
                ? { color: c.fg, fontSize: 17, lineHeight: 24, paddingHorizontal: 18, paddingVertical: 10, minHeight: 3 * 24 + 20, maxHeight: 8 * 24 + 20, textAlignVertical: "top" }
                : { color: c.fg, fontSize: 20, lineHeight: 26, paddingHorizontal: 18, paddingVertical: 10, maxHeight: 5 * 26 + 20, textAlignVertical: "top" }
          }
          testID={testID.input}
          accessibilityLabel={accessibilityLabel ?? (heading ? placeholder : undefined)}
        >
          {highlight === undefined ? undefined : (
            <Text>
              {highlight ? value.slice(0, highlight.at) : value}
              {highlight ? <Text style={{ backgroundColor: `${c.toneToday}38` }}>{value.slice(highlight.at, highlight.at + highlight.length)}</Text> : null}
              {highlight ? value.slice(highlight.at + highlight.length) : null}
            </Text>
          )}
        </TextInput>
        {heading?.hint && !panel ? <Text style={{ color: c.muted, fontSize: 13, marginTop: 8, marginHorizontal: 4 }}>{heading.hint}</Text> : null}
        </View>
        {extra}
        {heading && panel ? (
          <View style={{ marginTop: 12, marginHorizontal: 12 }}>{panel}</View>
        ) : heading ? (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12, marginTop: 12, paddingTop: 10, paddingHorizontal: 12, borderTopWidth: 1, borderTopColor: c.outline }}>
            <View style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 8 }}>{chips}</View>
            <Pressable
              onPress={onSubmit}
              disabled={!ready}
              testID={testID.submit}
              accessibilityLabel={submitLabel}
              accessibilityRole="button"
              accessibilityState={{ disabled: !ready }}
              style={{ flexDirection: "row", alignItems: "center", gap: 8, height: 44, paddingLeft: 14, paddingRight: 18, borderRadius: 12, backgroundColor: ready ? c.primaryStrong : c.surfaceHigh }}
            >
              <Animated.View style={plusStyle}>
                <PlusIcon color={ready ? c.onPrimary : c.muted} size={16} weight={2.4} />
              </Animated.View>
              <Text style={{ color: ready ? c.onPrimary : c.muted, fontSize: 15, fontWeight: "600" }}>{submitLabel}</Text>
            </Pressable>
          </View>
        ) : panel ? (
          <View style={{ marginTop: 6, marginHorizontal: 12 }}>{panel}</View>
        ) : (
        <View style={{ flexDirection: "row", alignItems: "center", paddingLeft: 12, paddingRight: 10, paddingTop: 6, gap: 8 }}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="always" contentContainerStyle={{ gap: 8, paddingRight: 8 }} style={{ flex: 1 }}>
            {chips}
          </ScrollView>
          <Animated.View style={buttonStyle}>
            <Pressable
              onPress={onSubmit}
              disabled={!ready}
              testID={testID.submit}
              accessibilityLabel={submitLabel}
              accessibilityRole="button"
              accessibilityState={{ disabled: !ready }}
              style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: c.primary, alignItems: "center", justifyContent: "center" }}
            >
              <Animated.View style={plusStyle}>
                <PlusIcon color={c.onPrimary} size={18} weight={2.4} />
              </Animated.View>
            </Pressable>
          </Animated.View>
        </View>
        )}
      </Animated.View>
    </KeyboardAvoidingView>
  );
}
