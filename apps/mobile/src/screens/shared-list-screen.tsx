// Geöffnete geteilte Liste (4.15): Aussehen und Ablauf wie eine eigene Liste (4.6), Inhalt live aus dem Web.
// Einträge stehen wie auf der Webseite nach Abschnitten; die Reihenfolge lässt sich nicht ziehen.
import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { KeyboardAvoidingView, Linking, Pressable, ScrollView, Share, Text, TextInput, View } from "react-native";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";
import { useHeaderHeight } from "@react-navigation/elements";
import { useFocusEffect, useNavigation, useRoute, type RouteProp } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { COMPLETE_COLLAPSE_MS, T, T_CHECKLIST, type Outcome } from "@markdoist/app";
import { groupShareItems, shareUrl, type ShareItem } from "@markdoist/core";
import { ChevronIcon, DotsIcon, PlusIcon } from "../components/icons";
import { Menu } from "../components/menu";
import { COLLAPSE, useCompletionFlow } from "../completion";
import { useRepo, useRepoState } from "../repo";
import { useNotify, useSnackbarInset } from "../notify";
import { useShared, useSharedState } from "../shared";
import { useTheme } from "../theme";
import type { RootStack } from "../navigation";
import { ItemRow } from "./checklist-screen";

type Row = { type: "item"; key: string; item: ShareItem; first: boolean; last: boolean } | { type: "section"; key: string; title: string } | { type: "header"; key: string; count: number };

/** Offene Einträge nach Abschnitt, Kopf „Abgehakt“, abgehakte Einträge. */
function rows(items: ShareItem[], collapsed: boolean): Row[] {
  const group = (list: ShareItem[]): Row[] => list.map((item, i) => ({ type: "item", key: item.key, item, first: i === 0, last: i === list.length - 1 }));
  const done = items.filter((i) => i.done);
  return [
    ...groupShareItems(items.filter((i) => !i.done)).flatMap((g): Row[] => [...(g.section ? [{ type: "section" as const, key: `s-${g.section}`, title: g.section }] : []), ...group(g.items)]),
    ...(done.length ? [{ type: "header" as const, key: "h-checked", count: done.length }] : []),
    ...(collapsed ? [] : group(done)),
  ];
}

const FADE_IN = FadeIn.duration(COMPLETE_COLLAPSE_MS);
const FADE_OUT = FadeOut.duration(COMPLETE_COLLAPSE_MS);

export function SharedListScreen() {
  const { ref } = useRoute<RouteProp<RootStack, "SharedList">>().params;
  const nav = useNavigation<NativeStackNavigationProp<RootStack>>();
  const repo = useRepo();
  const state = useRepoState();
  const shared = useShared();
  const notify = useNotify();
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const view = state.index.tasks.find((v) => v.task.ref === ref && v.task.fields.isSharedList);
  const id = view?.task.fields.shareId ?? null;
  const list = useMemo(() => (id ? shared.list(id) : null), [shared, id]);
  const s = useSharedState(list);
  // Live verbunden, solange die Liste offen ist; auch unter dem Eingabeblatt.
  useEffect(() => list?.open(), [list]);
  // Abgelehnte Änderungen meldet die offene Liste.
  useFocusEffect(
    useMemo(
      () => () => {
        shared.onError = (message) => notify({ status: "error", message });
      },
      [shared, notify],
    ),
  );
  const [menu, setMenu] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [title, setTitle] = useState("");
  const [collapsed, setCollapsed] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [itemMenu, setItemMenu] = useState<ShareItem | null>(null);
  useSnackbarInset(insets.bottom + 20 + 56 + 12);

  const live = useMemo(() => rows(s.items, collapsed), [s.items, collapsed]);
  const completion = useCompletionFlow({ repo, notify, live, refs: s.items.map((i) => i.key) });
  const name = s.title || view?.task.fields.title || T.views.shared;
  const ready = !!list && s.loaded && !s.missing;
  const done = s.items.filter((i) => i.done).length;

  // Entfernt oder verschoben: zurück zur Übersicht.
  useEffect(() => {
    if (!view && !state.loading) nav.goBack();
  }, [view, state.loading, nav]);

  useLayoutEffect(() => {
    nav.setOptions({
      title: name,
      headerRight: () => (
        <Pressable onPress={() => setMenu(true)} hitSlop={8} testID="shared-menu" accessibilityLabel="Listenaktionen" style={{ width: 40, height: 40, alignItems: "center", justifyContent: "center" }}>
          <DotsIcon color={c.fg} size={18} />
        </Pressable>
      ),
    });
  }, [nav, name, c.fg]);

  if (!view) return null;

  /** Still bei Erfolg, außer die Änderung bringt eine Meldung mit (Löschen mit Rückgängig). */
  const report = (o: Outcome) => {
    if (o.status !== "ok" || o.message) notify(o);
  };
  const collapsing = completion.collapsing;
  const glide = { layout: collapsing ? COLLAPSE : undefined, entering: collapsing ? FADE_IN : undefined, exiting: collapsing ? FADE_OUT : undefined };
  const status = s.online ? T.shared.live : s.pending ? T.shared.pending(s.pending) : T.shared.offline;
  const note = !list ? T.shared.badFile : s.missing ? T.shared.missing : !s.loaded ? T.shared.connecting : null;

  return (
    <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={headerHeight} style={{ flex: 1, backgroundColor: c.bg }}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: 4, paddingBottom: insets.bottom + 20 + 56 + 24 }}>
        {renaming ? (
          <TextInput
            autoFocus
            value={title}
            maxLength={80}
            onChangeText={setTitle}
            onBlur={() => {
              setRenaming(false);
              if (title.trim() && title.trim() !== name) report(list!.setTitle(title));
            }}
            returnKeyType="done"
            style={{ marginHorizontal: 18, marginBottom: 8, color: c.fg, fontSize: 20, fontWeight: "600", borderBottomWidth: 1, borderColor: c.primary, paddingVertical: 4 }}
            testID="shared-title-input"
          />
        ) : null}
        {ready && (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 7, marginHorizontal: 18, marginBottom: 8 }}>
            <Text style={{ color: c.muted, fontSize: 13 }} testID="list-count">
              {s.items.length ? `${done} von ${s.items.length} abgehakt` : T.lists.emptyList}
            </Text>
            <View style={{ width: 7, height: 7, borderRadius: 4, marginLeft: 4, backgroundColor: s.online ? "#2e9d5b" : c.muted }} />
            <Text style={{ flex: 1, color: c.muted, fontSize: 13 }} testID="shared-state">
              {status}
            </Text>
          </View>
        )}
        {note && (
          <Text style={{ color: c.muted, textAlign: "center", padding: 40 }} testID="shared-note">
            {note}
          </Text>
        )}
        {ready &&
          completion.shown.map((r) =>
            r.type === "item" ? (
              <ItemRow
                key={r.key}
                id={r.key}
                item={{ text: r.item.text, checked: r.item.done, depth: 0 }}
                first={r.first}
                last={r.last}
                readOnly={false}
                draggable={false}
                editing={editing === r.key}
                phase={completion.phase(r.key)}
                collapsing={collapsing}
                onToggle={() => completion.startAction(r.key, T.lists.editItem, () => Promise.resolve(list!.setDone(r.key, !r.item.done)))}
                onStartEdit={() => setEditing(r.key)}
                onMenu={() => setItemMenu(r.item)}
                onEndEdit={(t) => {
                  setEditing(null);
                  if (t.trim() !== r.item.text) report(list!.setText(r.key, t));
                }}
              />
            ) : r.type === "section" ? (
              <Animated.View key={r.key} {...glide}>
                <Text style={{ color: c.fg, fontWeight: "600", fontSize: 15, paddingHorizontal: 18, paddingTop: 18, paddingBottom: 8 }}>{r.title}</Text>
              </Animated.View>
            ) : (
              <Animated.View key={r.key} {...glide}>
                <Pressable
                  onPress={() => setCollapsed((x) => !x)}
                  testID="checked-toggle"
                  accessibilityRole="button"
                  accessibilityState={{ expanded: !collapsed }}
                  style={{ flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 18, paddingTop: 20, paddingBottom: 10 }}
                >
                  <ChevronIcon color={c.muted} size={12} dir={collapsed ? "right" : "down"} />
                  <Text style={{ color: c.fg, fontWeight: "600", fontSize: 15 }}>
                    {T.lists.checked} <Text style={{ color: c.muted, fontWeight: "400", fontVariant: ["tabular-nums"] }}>{r.count}</Text>
                  </Text>
                </Pressable>
              </Animated.View>
            ),
          )}
      </ScrollView>
      {ready && (
        <Pressable
          onPress={() => nav.navigate("AddItem", { ref, shared: true })}
          testID="fab-add-item"
          accessibilityLabel={T.lists.addItem}
          android_ripple={{ color: "rgba(255,255,255,0.25)", borderless: false }}
          style={{ position: "absolute", right: 16, bottom: insets.bottom + 20, width: 56, height: 56, borderRadius: 16, backgroundColor: c.primary, alignItems: "center", justifyContent: "center", boxShadow: "0 3px 10px rgba(0,0,0,0.28)", overflow: "hidden" }}
        >
          <PlusIcon color={c.onPrimary} size={20} weight={2.4} />
        </Pressable>
      )}
      <Menu
        open={!!itemMenu}
        onClose={() => setItemMenu(null)}
        title={itemMenu?.text}
        items={[
          { label: T.lists.editItem, onPress: () => itemMenu && setEditing(itemMenu.key) },
          { label: T.lists.deleteItem, danger: true, testID: "delete-item", onPress: () => itemMenu && report(list!.remove([itemMenu.key])) },
        ]}
      />
      <Menu
        open={menu}
        onClose={() => setMenu(false)}
        title={name}
        items={[
          { label: T.shared.shareLink, disabled: !id, testID: "shared-share", onPress: () => void Share.share({ message: shareUrl(id!) }).catch(() => undefined) },
          { label: T.shared.openWeb, disabled: !id, testID: "shared-web", onPress: () => void Linking.openURL(shareUrl(id!)).catch(() => undefined) },
          "divider",
          { label: T.lists.rename, disabled: !ready, testID: "shared-rename", onPress: () => (setTitle(name), setRenaming(true)) },
          { label: T_CHECKLIST.menu, disabled: !ready, testID: "paste-checklist", onPress: () => nav.navigate("PasteChecklist", { ref }) },
          { label: T.lists.removeChecked, disabled: !ready || !done, testID: "remove-checked", onPress: () => report(list!.removeDone()) },
          "divider",
          {
            label: T.shared.remove,
            danger: true,
            testID: "shared-remove",
            // Zurück zur Übersicht führt der Effekt oben, sobald die Datei aus dem Index fehlt.
            onPress: () => void repo.moveToTrash(ref).then((o) => notify(o.status === "ok" ? { ...o, message: T.shared.removedList } : o)),
          },
        ]}
      />
    </KeyboardAvoidingView>
  );
}
