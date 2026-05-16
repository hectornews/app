import { createMMKV } from "react-native-mmkv";
import { getDefaultStore } from "jotai";

export enum StorageKey {
  Reads = "reads",
  Bookmarks = "bookmarks",
  Upvotes = "upvotes", // scoped
  Favorites = "favorites", // scoped
  Settings = "settings",
  Cookie = "cookie",
}

export const storage = createMMKV();

export const store = getDefaultStore();
