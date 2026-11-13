import * as z from "zod";

import { createStoreAdapter } from "./storage/mmkv";

export const LibraryTab = {
  Bookmarks: "bookmarks",
  History: "history",
} as const;

export type LibraryTab = (typeof LibraryTab)[keyof typeof LibraryTab];

export const PreferencesKey = {
  TabLibrary: "tab.library",
} as const;

export type PreferencesKey = (typeof PreferencesKey)[keyof typeof PreferencesKey];

export type PreferencesValue<K extends PreferencesKey> =
  Preferences extends Record<K, infer V> ? V : never;

export const Preferences = z.object({
  [PreferencesKey.TabLibrary]: z.enum(LibraryTab).catch(LibraryTab.Bookmarks),
});

export type Preferences = z.infer<typeof Preferences>;

export const {
  $single: $preference,
  $all: $preferences,
  useSingle: usePreference,
  useAll: usePreferences,
} = createStoreAdapter(Preferences);
