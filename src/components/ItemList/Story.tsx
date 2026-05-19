import { memo } from "react";
import { Pressable, Text, View } from "react-native";
import { useIsFocused } from "@react-navigation/native";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import { useAtomValue } from "jotai";
import {
  ArrowUpIcon,
  BookmarkIcon,
  BookmarkOffIcon,
  EllipsisIcon,
  EyeIcon,
  EyeOffIcon,
  MessageCircleIcon,
  ShareIcon,
} from "lucide-react-native";
import moment from "moment";
import { withUniwind } from "uniwind";

import type { Feed, Story } from "~/client/models";
import { BASE_URL } from "~/client/utils";
import {
  useCSSVariables,
  useLinkThumbnail,
  useOpenLink,
  usePushItem,
  usePushProfile,
  useShareLink,
} from "~/hooks";
import { $user } from "~/store/auth";
import { useBookmarkToggle, useReadToggle } from "~/store/list";
import { SettingsKey, useSetting } from "~/store/settings";
import { getItemInternalLink, isInternalLink } from "~/utils";

import IconMenuButton from "../IconMenuButton";
import Menu from "../Menu";

const StyledImage = withUniwind(Image);

export type ItemListStoryProps = {
  story: Story;
  index?: number;
  feed?: Feed;
  showThumbnail?: boolean;
};

const ItemListStory = memo(function ItemListStory({
  story,
  index,
  feed,
  showThumbnail,
}: ItemListStoryProps) {
  const isFocused = useIsFocused();

  const openLink = useOpenLink();
  const shareLink = useShareLink();
  const pushItem = usePushItem();
  const pushProfile = usePushProfile();

  const user = useAtomValue($user);

  const [read, toggleRead] = useReadToggle(story.id);
  const [bookmarked, toggleBookmark] = useBookmarkToggle(story.id);

  const [enabledShowThumbnail] = useSetting(SettingsKey.StoryShowThumbnail);
  showThumbnail = showThumbnail ?? enabledShowThumbnail;

  const url = story.url ? new URL(story.url) : undefined;
  const thumbnail = useLinkThumbnail(showThumbnail ? url : undefined);

  const handlePress = (open: boolean) => {
    pushItem(story.id, feed, index);
    if (open && url) openLink(url);
  };

  const colors = useCSSVariables({
    icon: "--color-on-surface-secondary",
    iconBookmark: "--color-amber-500",
  });

  return (
    <Pressable
      className={cn(
        "active:bg-surface-secondary flex-row items-center gap-5 px-4 py-3",
        read && "opacity-50",
      )}
      disabled={!isFocused}
      onPress={() => handlePress(false)}
      onLongPress={() => {}}
      delayLongPress={250}>
      <View className="flex-1 gap-2">
        <Text className="text-sm font-medium" numberOfLines={1}>
          {index !== undefined && (
            <Text className="text-on-surface-ghost">{`#${index + 1} • `}</Text>
          )}
          <Text
            onPress={url ? () => openLink(url) : undefined}
            onLongPress={() => {}}
            className="text-on-surface-ghost">
            {url ? url.hostname : BASE_URL.hostname}
          </Text>
        </Text>
        <Text className="text-on-surface-primary text-lg font-bold">{story.title}</Text>
        {showThumbnail && (
          <Text numberOfLines={1} className="text-on-surface-secondary text-sm font-medium">
            {moment(story.created_at).fromNow()}
            {" • "}
            <Text onPress={() => pushProfile(story.author)} onLongPress={() => {}}>
              {story.author}
            </Text>
          </Text>
        )}
        <View className={cn("mt-1.5 flex-row items-center justify-between")}>
          {story.type !== "job" && (
            <Pressable
              hitSlop={8}
              onPress={() => {}}
              onLongPress={() => {}}
              delayLongPress={250}
              className="flex-row items-center gap-3.5">
              <Pressable
                hitSlop={8}
                disabled={!user}
                onPress={() => {
                  // handleVote();
                  // if (!upvoted) {
                  //   Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
                  // }
                }}
                onLongPress={() => {}}
                delayLongPress={250}
                className="flex-row items-center gap-1">
                <ArrowUpIcon
                  size={20}
                  color={colors.icon as string}
                  // strokeWidth={expired ? 2.5 : 2}
                  // style={tw.style(upvoted ? "text-orange-500" : "text-black dark:text-white/90")}
                />
                <Text
                  className={cn(
                    "text-on-surface-secondary text-sm font-medium",
                    // upvoted ? "text-orange-500" : "text-black dark:text-white/90",
                    // expired && "font-bold",
                  )}>
                  {story.points.humanize()}
                </Text>
              </Pressable>
              <View className="flex-row items-center gap-1">
                <MessageCircleIcon size={20} color={colors.icon as string} />
                <Text className="text-on-surface-secondary text-sm font-medium">
                  {story.comments.humanize()}
                </Text>
              </View>
              <Pressable
                hitSlop={8}
                onPress={() => {
                  toggleBookmark();
                  if (!bookmarked) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                }}
                onLongPress={() => {}}
                delayLongPress={250}
                className="active:opacity-75">
                <BookmarkIcon
                  size={20}
                  color={(bookmarked ? colors.iconBookmark : colors.icon) as string}
                  fill={bookmarked ? (colors.iconBookmark as string) : "transparent"}
                />
              </Pressable>
              <IconMenuButton
                hitSlop={8}
                Icon={EllipsisIcon}
                className="size-auto active:bg-transparent">
                <Menu.Item
                  Icon={bookmarked ? BookmarkOffIcon : BookmarkIcon}
                  label={bookmarked ? "Unbookmark" : "Bookmark"}
                  onPress={() => toggleBookmark()}
                />
                <Menu.Item
                  Icon={read ? EyeOffIcon : EyeIcon}
                  label={read ? "Mark as Unread" : "Mark as Read"}
                  onPress={() => toggleRead()}
                />
                <Menu.Item
                  Icon={ShareIcon}
                  label="Share HN Link"
                  onPress={() => shareLink(getItemInternalLink(story.id))}
                />
              </IconMenuButton>
            </Pressable>
          )}
          {!showThumbnail && (
            <Text numberOfLines={1} className="text-on-surface-secondary text-sm font-medium">
              {moment(story.created_at).fromNow()}
              {" • "}
              <Text onPress={() => pushProfile(story.author)} onLongPress={() => {}}>
                {story.author}
              </Text>
            </Text>
          )}
        </View>
      </View>
      {showThumbnail && url && !isInternalLink(url) && (
        <Pressable
          disabled={!url || !isFocused}
          onPress={() => openLink(url)}
          onLongPress={() => {}}
          delayLongPress={250}
          className="aspect-square w-1/4">
          {thumbnail && (
            <StyledImage
              source={thumbnail.toString()}
              recyclingKey={story.id.toString()}
              transition={200}
              allowDownscaling={false}
              className="h-full w-full rounded"
            />
          )}
        </Pressable>
      )}
    </Pressable>
  );
});

export default ItemListStory;
