// Geteilte Listen (4.15): Anbindung an Netz, Speicher und React.
import { createContext, use, useSyncExternalStore } from "react";
import { getRandomValues } from "expo-crypto";
import { createShareTransport, SharedLists, type Repository, type SharedList, type SharedListState, type ShareFetch } from "@markdoist/app";
import { kv } from "./repo";

/** `fetch` kommt von Expo und liefert den Ereignisstrom stückweise. Die Adresse ist nur für E2E-Builds änderbar. */
export function createShared(repo: Repository): SharedLists {
  return new SharedLists({
    repo,
    kv,
    transport: createShareTransport({ fetch: fetch as unknown as ShareFetch, base: process.env.EXPO_PUBLIC_SHARE_BASE_URL || undefined }),
    random: (b) => {
      getRandomValues(b);
    },
  });
}

export const SharedContext = createContext<SharedLists | null>(null);

export function useShared(): SharedLists {
  const s = use(SharedContext);
  if (!s) throw new Error("Keine geteilten Listen");
  return s;
}

const NONE: SharedListState = { title: "", items: [], loaded: false, online: false, missing: false, pending: 0 };
const never = () => () => {};
const none = () => NONE;

export function useSharedState(list: SharedList | null): SharedListState {
  return useSyncExternalStore(list?.subscribe ?? never, list?.getState ?? none);
}
