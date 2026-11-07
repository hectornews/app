import * as z from "zod";

import { $plus } from "./plus";
import { createStoreAdapter } from "./storage/mmkv";

export const SettingsKey = {
  InterfaceAppearance: "interface.appearance",
  LinkUseInAppBrowser: "link.useInAppBrowser",
  StoryShowThumbnail: "story.showThumbnail",
  StoryShowBanner: "story.showBanner",
  StoryShowSummary: "story.showSummary",
  CommentShowJumper: "comment.showJumper",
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
  [SettingsKey.StoryShowSummary]: z.boolean().catch(true).meta({ plus: true }),
  [SettingsKey.CommentShowJumper]: z.boolean().catch(true),
  [SettingsKey.CommentUseEnhancedRendering]: z.boolean().catch(true),
  [SettingsKey.CommentLineSpacing]: z.number().min(1).max(2).multipleOf(0.5).catch(1.5),
  [SettingsKey.CommentParagraphSpacing]: z.number().min(0).max(20).multipleOf(5).catch(10),
});
// eslint-disable-next-line @typescript-eslint/no-redeclare
export type Settings = z.infer<typeof Settings>;

export const {
  $single: $setting,
  $all: $settings,
  useSingle: useSetting,
  useAll: useSettings,
} = createStoreAdapter(
  Settings,
  // plus settings are evaluated against the current plus status on every read
  // so that they follow it once the entitlement is resolved after startup
  (get, key, value) => (Settings.shape[key].meta()?.plus ? get($plus) && value : value),
);
