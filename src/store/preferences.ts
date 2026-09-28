import * as z from "zod";

import { Tab } from "~/screens/library/utils";

import { createStoreAdapter } from "./storage/mmkv";

export const PreferencesKey = {
  TabLibrary: "tab.library",
} as const;
// eslint-disable-next-line @typescript-eslint/no-redeclare
export type PreferencesKey = (typeof PreferencesKey)[keyof typeof PreferencesKey];

export type PreferencesValue<K extends PreferencesKey> =
  Preferences extends Record<K, infer V> ? V : never;

export const Preferences = z.object({
  [PreferencesKey.TabLibrary]: z.enum(Tab).catch(Tab.Bookmarks),
});
// eslint-disable-next-line @typescript-eslint/no-redeclare
export type Preferences = z.infer<typeof Preferences>;

export const {
  $single: $preference,
  $all: $preferences,
  useSingle: usePreference,
  useAll: usePreferences,
} = createStoreAdapter(Preferences);
