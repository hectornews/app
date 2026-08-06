import { atom, useAtom, type SetStateAction, type WritableAtom } from "jotai";
import { atomFamily } from "jotai-family";
import { atomWithStorage } from "jotai/utils";
import * as z from "zod";

import { $mmkv } from "./storage";

export const SettingsKey = {
  InterfaceAppearance: "interface.appearance",
  LinkUseInAppBrowser: "link.useInAppBrowser",
  StoryShowThumbnail: "story.showThumbnail",
  StoryShowBanner: "story.showBanner",
  StoryShowSummary: "story.showSummary",
  CommentShowJumper: "comment.showJumper",
  CommentUseCollapseJump: "comment.useCollapseJump",
  CommentUseEnhancedRendering: "comment.useEnhancedRendering",
  CommentLineSpacing: "comment.lineSpacing",
  CommentParagraphSpacing: "comment.paragraphSpacing",
} as const;
// eslint-disable-next-line @typescript-eslint/no-redeclare
export type SettingsKey = (typeof SettingsKey)[keyof typeof SettingsKey];

export type SettingsValue<K extends SettingsKey> = Settings extends Record<K, infer V> ? V : never;

export const Settings = z.object({
  [SettingsKey.InterfaceAppearance]: z.enum(["system", "light", "dark"]).catch("system"),
  [SettingsKey.LinkUseInAppBrowser]: z.boolean().catch(true),
  [SettingsKey.StoryShowThumbnail]: z.boolean().catch(true),
  [SettingsKey.StoryShowBanner]: z.boolean().catch(true),
  [SettingsKey.StoryShowSummary]: z.boolean().catch(true),
  [SettingsKey.CommentShowJumper]: z.boolean().catch(true),
  [SettingsKey.CommentUseCollapseJump]: z.boolean().catch(true),
  [SettingsKey.CommentUseEnhancedRendering]: z.boolean().catch(true),
  [SettingsKey.CommentLineSpacing]: z.number().min(1).max(2).multipleOf(0.5).catch(1.5),
  [SettingsKey.CommentParagraphSpacing]: z.number().min(0).max(20).multipleOf(5).catch(10),
});
// eslint-disable-next-line @typescript-eslint/no-redeclare
export type Settings = z.infer<typeof Settings>;

const allSettingsKeys = Object.values(SettingsKey) as SettingsKey[];

const isSettingsKey = (key: string): key is SettingsKey => allSettingsKeys.includes(key as never);

const assertSettingsKey: (key: string) => asserts key is SettingsKey = (key) => {
  if (!isSettingsKey(key)) throw new Error(`invalid settings key: ${key}`);
};

export const $setting = atomFamily((key: SettingsKey) => {
  assertSettingsKey(key);
  return atomWithStorage(
    key,
    Settings.shape[key].parse(undefined),
    {
      getItem: (key, initialValue) => {
        assertSettingsKey(key);
        let value: string | number | boolean | undefined;
        if (typeof initialValue === "string") value = $mmkv.getString(key);
        else if (typeof initialValue === "number") value = $mmkv.getNumber(key);
        else if (typeof initialValue === "boolean") value = $mmkv.getBoolean(key);
        const schema = Settings.shape[key];
        return schema.parse(value);
      },
      setItem: (key, value) => {
        assertSettingsKey(key);
        const schema = Settings.shape[key];
        const parsed = schema.parse(value);
        $mmkv.set(key, parsed);
      },
      removeItem: (key) => $mmkv.remove(key),
    },
    { getOnInit: true },
  );
});

export const useSetting = <K extends SettingsKey>(key: K) =>
  useAtom(
    $setting(key) as unknown as WritableAtom<
      SettingsValue<K>,
      [SetStateAction<SettingsValue<K>>],
      void
    >,
  );

export const $settings = atom(
  (get) =>
    Settings.parse(
      allSettingsKeys.reduce((settings, key) => {
        const value = get($setting(key));
        settings[key] = value as never;
        return settings;
      }, {} as Settings),
    ),
  (_get, set, update: Partial<Settings>) => {
    Object.entries(update).forEach(([key, value]) => {
      assertSettingsKey(key);
      const schema = Settings.shape[key];
      set($setting(key), schema.parse(value));
    });
  },
);

export const useSettings = () => useAtom($settings);
