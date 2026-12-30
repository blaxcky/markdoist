// Geteilte Listen (4.15): Übersicht und Eingabeblatt für den Link. Ziehen gleicht alle mit dem Web ab.
import { useMemo, useState } from "react";
import { ActivityIndicator, Pressable, RefreshControl, Text, View } from "react-native";
import { FlashList } from "@shopify/flash-list";
import { useNavigation } from "@react-navigation/native";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { T } from "@markdoist/app";
import { sharedListsView } from "@markdoist/core";
import { CaptureSheet } from "../components/capture-sheet";
import { ListHeader } from "../components/list-header";
import { ListRow } from "../components/list-row";
import { PlusIcon } from "../components/icons";
import { useRepo, useRepoState } from "../repo";
import { useNotify, useSnackbarInset } from "../notify";
import { useShared } from "../shared";
import { useTheme } from "../theme";
import type { RootStack } from "../navigation";

export function SharedListsScreen() {
  const repo = useRepo();
  const shared = useShared();
  const state = useRepoState();
  const c = useTheme();
  const nav = useNavigation<NativeStackNavigationProp<RootStack>>();
  const [pulling, setPulling] = useState(false);
  useSnackbarInset(useBottomTabBarHeight() + 20 + 56 + 12);
  const lists = useMemo(() => sharedListsView(state.index), [state.index]);
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <ListHeader title={T.views.shared} subtitle={lists.length ? (lists.length === 1 ? "1 Liste" : `${lists.length} Listen`) : undefined} filter={false} />
      <FlashList
        data={lists}
        keyExtractor={(v) => v.task.ref}
        contentContainerStyle={{ paddingTop: 4, paddingBottom: 120 }}
        refreshControl={
          <RefreshControl
            refreshing={pulling}
            onRefresh={() => {
              setPulling(true);
              void Promise.all([repo.scan({ full: true }), shared.refreshAll()]).finally(() => setPulling(false));
            }}
            colors={[c.primary]}
            progressBackgroundColor={c.surface}
          />
        }
        ListEmptyComponent={
          state.loading ? null : (
            <Text style={{ color: c.muted, textAlign: "center", padding: 40 }} testID="empty">
              {T.empty.shared}
            </Text>
          )
        }
        renderItem={({ item, index }) => <ListRow view={item} first={index === 0} last={index === lists.length - 1} onOpen={() => nav.navigate("SharedList", { ref: item.task.ref })} />}
      />
      <Pressable
        onPress={() => nav.navigate("SharedLink")}
        testID="fab-add-shared"
        accessibilityLabel={T.shared.add}
        android_ripple={{ color: "rgba(255,255,255,0.25)", borderless: false }}
        style={{ position: "absolute", right: 16, bottom: 20, width: 56, height: 56, borderRadius: 16, backgroundColor: c.primary, alignItems: "center", justifyContent: "center", boxShadow: "0 3px 10px rgba(0,0,0,0.28)", overflow: "hidden" }}
      >
        <PlusIcon color={c.onPrimary} size={20} weight={2.4} />
      </Pressable>
    </View>
  );
}

export function SharedLinkScreen() {
  const shared = useShared();
  const notify = useNotify();
  const c = useTheme();
  const nav = useNavigation<NativeStackNavigationProp<RootStack>>();
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const add = () => {
    if (busy || !link.trim()) return;
    setBusy(true);
    setError(null);
    void shared.add(link).then((o) => {
      setBusy(false);
      // Bei einem Fehler bleibt der Link im Feld.
      if (o.status !== "ok") return setError(o.status === "noop" ? null : o.message);
      if (o.message) notify(o);
      // Inzwischen geschlossen: Die Liste ist eingefügt, öffnet sich aber nicht mehr.
      if (o.ref && nav.isFocused()) nav.replace("SharedList", { ref: o.ref });
    });
  };
  const status =
    busy || error ? (
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 18, paddingVertical: 8 }}>
        {busy && <ActivityIndicator color={c.primary} size="small" />}
        <Text style={{ flex: 1, color: error ? c.danger : c.muted, fontSize: 13 }} testID="shared-link-status" accessibilityLiveRegion="polite">
          {error ?? T.shared.checking}
        </Text>
      </View>
    ) : undefined;
  return (
    <CaptureSheet
      value={link}
      onChangeText={(t) => {
        setLink(t);
        setError(null);
      }}
      placeholder={T.shared.linkPlaceholder}
      onSubmit={add}
      ready={!busy && !!link.trim()}
      keepOpen
      extra={status}
      submitLabel={T.shared.add}
      testID={{ input: "shared-link", submit: "shared-link-add" }}
    />
  );
}
