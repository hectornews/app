import NetInfo from "@react-native-community/netinfo";
import { onlineManager, QueryClient } from "@tanstack/react-query";
import * as z from "zod";

import type { Feed, ProfileList, Search, Tag } from "~/client/models";
import store, { $offline } from "~/store";
import { getListMeta, type ListKey } from "~/store/repository";

onlineManager.setEventListener((setOnline) => {
  let isConnected = true;

  const update = () => setOnline(isConnected && !store.get($offline));

  const unsubscribeNetInfo = NetInfo.addEventListener((state) => {
    isConnected = !!state.isConnected;
    update();
  });

  const unsubscribeStore = store.sub($offline, () => {
    if (__DEV__) update();
  });

  return () => {
    unsubscribeNetInfo();
    unsubscribeStore();
  };
});

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      refetchOnMount: false,
      refetchOnReconnect: false,
      refetchOnWindowFocus: false,
      staleTime: Infinity,
      throwOnError: (error, query) => {
        console.error(
          `[query:${query.queryHash}]`,
          `${error.name}: ${error instanceof z.ZodError ? z.prettifyError(error) : error.message}`,
        );
        return false;
      },
    },
    mutations: {
      networkMode: "always",
    },
  },
});

export const queryKeys = {
  profile: (username?: string) => ["profile", username] as const,

  feed: (feed?: Feed) => ["feed", feed] as const,
  items: (ids: number[]) => ["items", ids] as const,

  search: (params: Search.Params) => ["search", params] as const,
  submissions: (params: { tag: Tag; username: string }) => ["submissions", params] as const,
  profilelist: (list: ProfileList, params: { tag: Tag; username: string }) =>
    [list, params] as const,

  item: (id?: number) => ["item", id] as const,
  itemComments: (id?: number) => ["item", id, "comments"] as const,
  itemSummary: (id?: number) => ["item", id, "summary"] as const,

  repository: (key: ListKey, username?: string) => {
    const { scoped, owner } = getListMeta(key, username);
    return scoped ? (["repository", key, owner] as const) : (["repository", key] as const);
  },
};
