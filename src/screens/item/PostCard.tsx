import { useState } from "react";
import { Alert, Text, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { Image } from "expo-image";
import {
  BotOffIcon,
  ChevronDownIcon,
  MessageCircleIcon,
  MoreHorizontalIcon,
  SparklesIcon,
} from "lucide-react-native";
import moment from "moment";

import type { Story } from "~/client/models";
import { Menu, Pressable, Spinner, TextView, Touchable, UpvoteButton } from "~/components";
import type { RootStackScreenProps } from "~/navigation";
import { queryKeys } from "~/query";
import { useStorySummaryQuery } from "~/query/client";
import { useIsQuerySnapshot } from "~/query/snapshots";
import { SettingsKey, useSetting } from "~/store/settings";
import {
  getLinkFavicon,
  useColorVariables,
  useCurrentTime,
  useLinkThumbnail,
  useOpenLink,
  usePushProfile,
} from "~/utils";

const STORY_SUMMARY_THRESHOLD = 30 * 24 * 60 * 60 * 1000; // 1 month (milliseconds)

export default function PostCard({
  story,
  commentable,
}: {
  story: Exclude<Story, { type: "job" }>;
  commentable: boolean;
}) {
  const navigation = useNavigation<RootStackScreenProps<"Item">["navigation"]>();

  const now = useCurrentTime();
  const openLink = useOpenLink();
  const pushProfile = usePushProfile();

  const summarizable =
    story.type === "story" &&
    story.url &&
    !story.title.match(/\[(?:video|pdf)\]$/) &&
    now - new Date(story.created_at).getTime() < STORY_SUMMARY_THRESHOLD;
  const [enabledShowStorySummary] = useSetting(SettingsKey.StoryShowSummary);
  const [enabledShowThumbnail] = useSetting(SettingsKey.StoryShowThumbnail);

  const url = story.url ? new URL(story.url) : undefined;
  const thumbnail = useLinkThumbnail(enabledShowThumbnail ? url : undefined);
  const [favicon, setFavicon] = useState(url ? getLinkFavicon(url) : null);

  const isSnapshotStory = useIsQuerySnapshot(queryKeys.item(story.id));
  const isSnapshotComments = useIsQuerySnapshot(queryKeys.itemComments(story.id));
  const isSnapshot = isSnapshotStory || isSnapshotComments;

  const colors = useColorVariables();

  return (
    <>
      {thumbnail && (
        <Pressable disabled={!url} onPress={() => openLink(url!)}>
          <Image
            source={thumbnail.toString()}
            contentFit="cover"
            transition={500}
            style={{ aspectRatio: 16 / 9, width: "100%" }}
          />
        </Pressable>
      )}
      {isSnapshot && (
        <View className="bg-surface-secondary flex-row items-center px-4 py-2.5">
          <Text className="text-on-surface-ghost shrink text-sm font-medium">
            You are viewing an offline snapshot which may be outdated.
          </Text>
        </View>
      )}
      <View className="gap-4 p-4">
        <Text selectable={true} className="text-on-surface-primary font-display text-2xl/8">
          {story.title}
        </Text>
        {url && (
          <View className="flex-row items-center gap-1.5">
            <Image
              style={{ width: 18, height: 18 }}
              contentFit="contain"
              onError={() => setFavicon(null)}
              source={favicon?.toString() ?? require("@/favicon.svg")}
            />
            <Text
              numberOfLines={1}
              onPress={() => openLink(url)}
              className="shrink text-base font-medium text-blue-500">
              {url.hostname + url.pathname}
            </Text>
          </View>
        )}
        {story.text && <TextView>{story.text}</TextView>}
        {summarizable && enabledShowStorySummary && <StorySummary story={story} />}
        <View className="mt-3 flex-row items-end justify-between gap-10">
          <View className="shrink flex-row items-center gap-5">
            <UpvoteButton
              item={story}
              compact={false}
              size={22}
              hitSlop={{
                top: 16,
                bottom: 16,
                left: 10,
                right: 10,
              }}
            />
            <Touchable
              hitSlop={{
                top: 16,
                bottom: 16,
                left: 10,
                right: 10,
              }}
              activeScale={0.95}
              defaultScale={1}
              disabled={!commentable}
              onPress={() => navigation.navigate("Comment", { story })}
              className="flex-row items-center gap-1.5">
              <MessageCircleIcon size={22} color={colors.secondaryOnSurface} />
              <Text className="text-on-surface-secondary text-base font-medium">
                {story.comments}
              </Text>
            </Touchable>
          </View>
          <View className="shrink flex-row items-center gap-2.5 overflow-hidden">
            <Text className="text-on-surface-ghost text-sm font-medium">
              {moment(story.created_at).fromNow()}
            </Text>
            <Touchable activeOpacity={0.75} onPress={() => pushProfile({ username: story.author })}>
              <Text className="text-on-surface-primary text-base font-medium">{story.author}</Text>
            </Touchable>
          </View>
        </View>
      </View>
    </>
  );
}

const StorySummary = ({ story }: { story: Story }) => {
  const colors = useColorVariables();
  const [expanded, setExpanded] = useState(false);
  const [, setShowStorySummary] = useSetting(SettingsKey.StoryShowSummary);
  const { data: summary, ...querySummary } = useStorySummaryQuery(story);

  const handleDisable = () => {
    Alert.alert(
      "Disable Story Summary",
      "Are you sure you want to disable the story summary?\nYou can toggle it back on anytime in Settings.",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Disable", style: "destructive", onPress: () => setShowStorySummary(false) },
      ],
    );
  };

  return (
    <Touchable
      disabled={!summary}
      activeUnderlayOpacity={1}
      underlayColor={colors.secondarySurface}
      className="bg-surface-primary/90 border-outline grow gap-2 rounded-xl border p-2.5"
      onPress={() => setExpanded(!expanded)}>
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center gap-1.5">
          <SparklesIcon size={16} color={summary ? colors.accent : colors.ghostOnSurface} />
          <Text
            className={cn(
              "text-sm font-medium",
              summary ? "text-accent" : "text-on-surface-ghost",
            )}>
            {querySummary.isPending
              ? "Loading story summary..."
              : querySummary.isSuccess && summary
                ? "Story Summary"
                : "Story Summary Unavailable"}
          </Text>
        </View>
        <View className="size-6.5 items-center justify-center">
          {querySummary.isPending && <Spinner />}
          {summary && !expanded && <ChevronDownIcon size={18} color={colors.ghostOnSurface} />}
        </View>
        {expanded && (
          <Menu>
            <Menu.Button className="size-6.5 rounded-md">
              <MoreHorizontalIcon size={16} color={colors.ghostOnSurface} />
            </Menu.Button>
            <Menu.Modal>
              <Menu.Item
                Icon={BotOffIcon}
                label="Disable Story Summary"
                destructive={true}
                onPress={handleDisable}
              />
            </Menu.Modal>
          </Menu>
        )}
      </View>
      {expanded && (
        <View className="gap-2.5">
          <Text className="text-on-surface-secondary text-sm">{summary}</Text>
          <Text className="text-on-surface-ghost text-xs font-medium">
            This summary is AI-generated and may not be accurate.
          </Text>
        </View>
      )}
    </Touchable>
  );
};
