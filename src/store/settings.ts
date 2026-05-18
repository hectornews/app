import { startTransition, useCallback, useDeferredValue, useMemo, useOptimistic } from "react";
import { useMMKVObject } from "react-native-mmkv";
import * as z from "zod";

import { storage, StorageKey } from ".";

export const SettingsKey = {
  InterfaceAppearance: "interface.appearance",
  LinkUseInAppBrowser: "link.useInAppBrowser",
  StoryShowThumbnail: "story.showThumbnail",
  StoryShowTeleprompter: "story.showTeleprompter",
  StoryShowSummary: "story.showSummary",
  CommentShowJumper: "comment.showJumper",
  CommentUseCollapseJump: "comment.useCollapseJump",
  CommentUseColoredDepths: "comment.useColoredDepths",
  CommentUseEnhancedRendering: "comment.useEnhancedRendering",
  CommentLineSpacing: "comment.lineSpacing",
  CommentParagraphSpacing: "comment.paragraphSpacing",
} as const;

export const Settings = z.object({
  [SettingsKey.InterfaceAppearance]: z.enum(["system", "light", "dark"]).default("system"),
  [SettingsKey.LinkUseInAppBrowser]: z.boolean().default(true),
  [SettingsKey.StoryShowThumbnail]: z.boolean().default(true),
  [SettingsKey.StoryShowTeleprompter]: z.boolean().default(true),
  [SettingsKey.StoryShowSummary]: z.boolean().default(true),
  [SettingsKey.CommentShowJumper]: z.boolean().default(true),
  [SettingsKey.CommentUseCollapseJump]: z.boolean().default(true),
  [SettingsKey.CommentUseColoredDepths]: z.boolean().default(true),
  [SettingsKey.CommentUseEnhancedRendering]: z.boolean().default(true),
  [SettingsKey.CommentLineSpacing]: z.number().min(1).max(2).default(1.5),
  [SettingsKey.CommentParagraphSpacing]: z.number().min(0).max(20).default(10),
});
// eslint-disable-next-line @typescript-eslint/no-redeclare
export type Settings = z.infer<typeof Settings>;

export const useSettings = () => {
  const [settings = {}, setSettings] = useMMKVObject<Settings>(StorageKey.Settings, storage);

  const [value, updateValue] = useOptimistic(
    useDeferredValue(useMemo(() => Settings.parse(settings), [settings])),
    (current, value: Partial<Settings>) => ({ ...current, ...value }),
  );

  const update = useCallback(
    (update: Partial<Settings>) => {
      startTransition(() => {
        updateValue(update);
      });
      setSettings((old) =>
        Settings.parse({
          ...old,
          ...update,
        }),
      );
    },
    [updateValue, setSettings],
  );

  return [value, update] as const;
};

export function useSetting<K extends keyof Settings>(key: K) {
  const [settings, setSettings] = useSettings();

  const value = useMemo(() => settings[key], [settings, key]);

  const update = useCallback(
    (value: Settings[K]) => setSettings({ [key]: value }),
    [setSettings, key],
  );

  return [value, update] as const;
}
