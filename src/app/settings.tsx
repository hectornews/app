import { Fragment } from "react";
import { Platform, ScrollView, Switch, Text, View } from "react-native";
import Slider from "@react-native-community/slider";
import { ChevronDownIcon, PlusIcon } from "lucide-react-native";
import * as z from "zod";

import { Menu, StackHeader, TextView } from "~/components";
import { PLUS_AVAILABLE, usePlus } from "~/store/plus";
import { Settings, SettingsKey, useSettings } from "~/store/settings";
import { useColorVariables, useSetNavigationOptions } from "~/utils";

const SETTINGS = [
  {
    title: "GENERAL",
    entries: [
      {
        key: SettingsKey.InterfaceAppearance,
        label: "Appearance",
      },
      {
        key: SettingsKey.LinkUseInAppBrowser,
        label: "Use In-App Browser",
        description: "Open links with in-app browser instead of the system browser.",
      },
    ],
  },
  {
    title: "STORY",
    entries: [
      {
        key: SettingsKey.StoryShowThumbnail,
        label: "Show Thumbnail",
      },
      {
        key: SettingsKey.StoryShowBanner,
        label: "Show Banner",
        description: "Display a banner docked below the header showing info of the story.",
      },
      {
        key: SettingsKey.StoryShowSummary,
        label: "Show Summary",
        description: "Display an AI-generated summary of the story if available.",
      },
    ],
  },
  {
    title: "COMMENTS",
    entries: [
      {
        key: SettingsKey.CommentShowJumper,
        label: "Show Jump Button",
      },
      {
        key: SettingsKey.CommentUseEnhancedRendering,
        label: "Use Enhanced Rendering",
        description: "Render quoted texts and bullet points.",
      },
      {
        key: SettingsKey.CommentLineSpacing,
        label: "Line Spacing",
      },
      {
        key: SettingsKey.CommentParagraphSpacing,
        label: "Paragraph Spacing",
      },
    ],
  },
];

const LIPSUM = `
Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.
<p>
&gt; Sed ut perspiciatis unde omnis iste natus error sit voluptatem accusantium doloremque laudantium.
<p>
<pre><code>Ut enim ad minim veniam.
Nemo enim ipsam voluptatem quia voluptas.
Quis autem vel eum iure reprehenderit qui in ea voluptate.</code></pre>
<p>
Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.
<i>Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.</i>
`;

export default function SettingsScreen() {
  const plus = usePlus();
  const colors = useColorVariables();
  const [settings, updateSettings] = useSettings();

  useSetNavigationOptions({
    header: () => <StackHeader>Settings</StackHeader>,
  });

  return (
    <ScrollView
      className="flex-1"
      contentContainerClassName="pb-safe"
      showsVerticalScrollIndicator={false}>
      {SETTINGS.map(({ title, entries }, index) => (
        <Fragment key={title}>
          {index > 0 && <View className="bg-outline h-1" />}
          <View className="p-4">
            <Text className="text-on-surface-ghost text-sm font-bold">{title}</Text>
            <View>
              {entries
                // hide plus-only settings if `PLUS_AVAILABLE` is false
                .filter(({ key }) => PLUS_AVAILABLE || !Settings.shape[key].meta()?.plus)
                .map(({ key, label, description }) => {
                  const meta = Settings.shape[key].meta();
                  const disabled = !!meta?.plus && !plus;
                  const schema = Settings.shape[key].def.innerType; // unwrap default
                  return (
                    <View key={key} className={cn(disabled && "opacity-50")}>
                      <View className="flex-row items-center justify-between gap-20 pt-4">
                        <View className="shrink gap-1">
                          <View className="flex-row items-center gap-2">
                            <Text className="text-on-surface-primary text-base font-medium">
                              {label}
                            </Text>
                            {!!meta?.plus && (
                              <PlusIcon size={12} color={colors.accent} strokeWidth={5} />
                            )}
                          </View>
                          {description && (
                            <Text className="text-on-surface-ghost text-sm leading-tight">
                              {description}
                            </Text>
                          )}
                        </View>
                        {schema instanceof z.ZodBoolean && (
                          <Switch
                            disabled={disabled}
                            style={{ transform: [{ scaleX: 0.85 }, { scaleY: 0.85 }] }}
                            trackColorOnClassName={Platform.select({
                              ios: "accent-accent",
                              android: "accent-accent/50",
                            })}
                            thumbColorClassName={Platform.select({
                              android: "accent-accent",
                            })}
                            value={settings[key] as boolean}
                            onValueChange={(value) => updateSettings({ [key]: value })}
                          />
                        )}
                        {schema instanceof z.ZodEnum && (
                          <Menu>
                            <Menu.Button
                              disabled={disabled}
                              className="flex-row gap-1 rounded-lg px-2 py-1">
                              <Text className="text-accent text-base font-medium">
                                {String(settings[key]).toTitleCase()}
                              </Text>
                              <ChevronDownIcon size={16} color={colors.ghostOnSurface} />
                            </Menu.Button>
                            <Menu.Modal>
                              {Object.entries(schema.enum).map(([variant, value]) => (
                                <Menu.Item
                                  key={variant}
                                  label={variant.toTitleCase()}
                                  checked={settings[key] === value}
                                  onPress={() => updateSettings({ [key]: value })}
                                />
                              ))}
                            </Menu.Modal>
                          </Menu>
                        )}
                        {schema instanceof z.ZodNumber && (
                          <Text className="text-accent text-base font-medium">
                            {Number(settings[key]).toFixed(1)}
                          </Text>
                        )}
                      </View>
                      {schema instanceof z.ZodNumber && (
                        <Slider
                          disabled={disabled}
                          step={schema._zod.bag.multipleOf as number | undefined}
                          minimumValue={schema.minValue ?? undefined}
                          maximumValue={schema.maxValue ?? undefined}
                          minimumTrackTintColor={colors.accent}
                          thumbSize={18}
                          thumbTintColor={colors.accent}
                          value={settings[key] as number}
                          onValueChange={(value) => updateSettings({ [key]: value })}
                        />
                      )}
                    </View>
                  );
                })}
              {title === "COMMENTS" && (
                <View className="mt-6 gap-2">
                  <Text className="text-on-surface-ghost text-sm font-medium">Text Preview</Text>
                  <View className="border-outline rounded-xl border px-4 py-2">
                    <TextView>{LIPSUM}</TextView>
                  </View>
                </View>
              )}
            </View>
          </View>
        </Fragment>
      ))}
    </ScrollView>
  );
}
