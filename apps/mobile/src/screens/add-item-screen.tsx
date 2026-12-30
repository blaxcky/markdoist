// Einträge einer Liste anfügen (4.6): Eingabeblatt der Erfassung ohne Chips. Bleibt nach jedem Eintrag offen;
// Zurück oder ein Tipp neben das Blatt schließt es. Mit `shared` geht der Eintrag in eine geteilte Liste (4.15). Mit `dev` legt es Einträge einer Programmier-Liste an (4.10):
// nur Text mit Absätzen, dazu ein Mikrofon, das sofort aufnimmt; Titel und Art schlägt danach die KI vor.
import { useRef, useState } from "react";
import { useNavigation, useRoute, type RouteProp } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { createDevItemFromText, dictationErrorText, suggestDevTitle, T, type Outcome } from "@markdoist/app";
import { devIndex } from "@markdoist/core";
import { CaptureSheet } from "../components/capture-sheet";
import { DictatePanel, DictatePill, dictatePanelActive } from "../components/dictate-panel";
import { useDictation } from "../dictation/use-dictation";
import { suggestTitleAuto } from "../dictation/title";
import { useRepo, useRepoState } from "../repo";
import { useNotify } from "../notify";
import { useShared } from "../shared";
import type { RootStack } from "../navigation";

export function AddItemScreen() {
  const { ref, dev, shared } = useRoute<RouteProp<RootStack, "AddItem">>().params;
  const nav = useNavigation<NativeStackNavigationProp<RootStack>>();
  const repo = useRepo();
  const state = useRepoState();
  const notify = useNotify();
  const [text, setTextState] = useState("");
  // Aktueller Text auch als Ref: Enter im mehrzeiligen Feld kann das Absenden zweimal auslösen, bevor neu
  // gezeichnet wird. Der zweite Aufruf findet dann ein leeres Feld und legt keinen doppelten Eintrag an.
  const textRef = useRef("");
  const setText = (next: string | ((cur: string) => string)) => {
    textRef.current = typeof next === "function" ? next(textRef.current) : next;
    setTextState(textRef.current);
  };
  const sharedLists = useShared();
  const shareId = shared ? state.index.tasks.find((v) => v.task.ref === ref)?.task.fields.shareId : null;
  const list = dev ? devIndex(state.index).lists.find((v) => v.task.ref === ref) : undefined;

  /** Programmier-Eintrag aus Text; `label` meldet den Erfolg (Diktat), sonst nur Fehlschläge. */
  const addDev = (t: string, label?: string): Promise<Outcome> => {
    if (!list) return Promise.resolve({ status: "error", message: "Liste nicht gefunden" });
    return createDevItemFromText(repo, list, t).then((o) => {
      if (o.status === "ok") {
        if (label) notify({ status: "ok", message: label });
        if (o.ref) void suggestDevTitle(repo, o.ref, suggestTitleAuto);
      }
      return o;
    });
  };

  const dictation = useDictation({
    enabled: !!list && !list.readOnly,
    ctx: () => ({ list: list?.task.fields.title }),
    // Diktiert: Der Eintrag entsteht ohne weiteren Tipp (4.10).
    onResult: (r) => void addDev(r.text, !r.cleaned && r.cleanupError ? `${T.dev.created} · ${T.dictation.notCleaned}` : T.dev.created).then((o) => o.status !== "ok" && notify(o, T.dev.addItem)),
    onError: (kind, detail, canRetry) => {
      // Wiederholbare Fehler zeigt die Aufnahmekarte selbst; ein Toast läge unten über ihren Knöpfen.
      if (!canRetry) notify({ status: "error", message: dictationErrorText(kind, detail) });
      if (kind === "nokey" || kind === "nomodel") nav.navigate("Dictation");
    },
  });

  const add = () => {
    const raw = textRef.current;
    const t = dev ? raw.replace(/\s+$/, "") : raw.trim();
    if (!t.trim()) return;
    setText("");
    // Gemeldet wird nur ein Fehlschlag; dann kommt der Text zurück ins Feld.
    const run: Promise<Outcome> = dev ? addDev(t) : shareId ? Promise.resolve(sharedLists.list(shareId).add([t])) : repo.perform(ref, { type: "addItem", text: t }, T.lists.addItem);
    void run.then((o) => {
      if (o.status === "ok") return;
      notify(o, T.lists.addItem);
      setText((cur) => cur || t);
    });
  };
  const canDictate = !!(dev && list && !list.readOnly);
  return (
    <CaptureSheet
      value={text}
      onChangeText={setText}
      placeholder={dev ? T.dev.composeShort : T.lists.addItem}
      onSubmit={add}
      ready={!!text.trim()}
      keepOpen
      paragraphs={dev}
      heading={dev ? { title: T.dev.composeTitle, context: list?.task.fields.title, hint: T.dev.composeAuto } : undefined}
      chips={canDictate ? <DictatePill onStart={() => void dictation.start()} /> : undefined}
      panel={
        canDictate && dictatePanelActive(dictation.state) ? (
          <DictatePanel state={dictation.state} onStop={() => void dictation.stop()} onCancel={() => void dictation.cancel()} onRetry={() => void dictation.retry()} />
        ) : undefined
      }
      submitLabel={dev ? T.dev.file : T.lists.addItem}
      testID={{ input: "add-item", submit: "add-item-send" }}
    />
  );
}
