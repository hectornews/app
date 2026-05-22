import { createMMKV } from "react-native-mmkv";
import { getDefaultStore } from "jotai";

export const StorageKey = {
  Reads: "reads",
  Bookmarks: "bookmarks",
  Upvotes: "upvotes", // scoped
  Favorites: "favorites", // scoped
  Settings: "settings",
  Cookie: "cookie",
} as const;
// eslint-disable-next-line @typescript-eslint/no-redeclare
export type StorageKey = (typeof StorageKey)[keyof typeof StorageKey];

export const storage = createMMKV();

export const store = getDefaultStore();

export default store;
