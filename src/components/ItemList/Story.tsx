import React from "react";
import { Text, View } from "react-native";
import * as Haptics from "expo-haptics";
import {
  BookmarkIcon,
  BookmarkOffIcon,
  EllipsisIcon,
  EyeIcon,
  EyeOffIcon,
  MessageCircleIcon,
  ShareIcon,
} from "lucide-react-native";
import moment from "moment";

import type { Story } from "~/client/models";
import {
  useGetBookmarksQuery,
  useGetReadsQuery,
  useToggleBookmarkMutation,
  useToggleReadMutation,
} from "~/query/repository";
import { SettingsKey, useSetting } from "~/store/settings";
import {
  BASE_URL,
  getItemInternalLink,
  isInternalItemLink,
  useColorVariables,
  useLinkThumbnail,
  useOpenItem,
  useOpenLink,
  usePushProfile,
  useShareLink,
} from "~/utils";
import { type Feed } from "~/utils/feeds";

import { IconToggleButton, Image, Menu, Pressable, Touchable } from "../primitives";
import UpvoteButton from "../UpvoteButton";

export type ItemListStoryProps = {
  story: Story;
  index?: number;
  feed?: Feed;
  dimRead?: boolean;
  hideBookmark?: boolean;
};

const ItemListStory = React.memo(function ItemListStory({
  story,
  index,
  feed,
  dimRead = true,
  hideBookmark = false,
}: ItemListStoryProps) {
  const openLink = useOpenLink();
  const shareLink = useShareLink();
  const openItem = useOpenItem();
  const pushProfile = usePushProfile();

  const [enabledShowThumbnail] = useSetting(SettingsKey.StoryShowThumbnail);

  const thumbnail = useLinkThumbnail(enabledShowThumbnail ? story.url : undefined);

  const { data: read = null } = useGetReadsQuery(story.id);
  const { mutate: toggleRead } = useToggleReadMutation(story.id);

  const { data: bookmarked = null } = useGetBookmarksQuery(story.id);
  const { mutate: toggleBookmark } = useToggleBookmarkMutation(story.id);

  const handlePress = () => {
    if (story.type !== "job") return openItem({ id: story.id, feed, index });
    if (story.url) openLink(story.url);
  };

  const colors = useColorVariables();

  return (
    <Touchable
      className={cn("flex-row items-center gap-6 p-4 pb-2.5", read && dimRead && "opacity-75")}
      defaultUnderlayOpacity={0}
      activeUnderlayOpacity={1}
      underlayColor={colors.secondarySurface}
      animationDuration={{ in: 0, out: 250 }}
      onPress={handlePress}>
      <View className="android:gap-2 ios:gap-2.5 flex-1">
        <View className="flex-row items-center">
          <Text className="text-on-surface-ghost ios:text-sm/0 android:text-sm font-medium">
            {story.type === "job" && "Job"}
            {story.type !== "job" && index !== undefined && `#${index + 1} • `}
          </Text>
          {story.type !== "job" && (
            <Touchable
              activeOpacity={0.75}
              disabled={!story.url}
              onPress={() => openLink(story.url!)}>
              <Text
                numberOfLines={1}
                className="text-on-surface-ghost android:text-sm ios:text-sm/0 font-medium">
                {story.url ? story.url.hostname : BASE_URL.hostname}
              </Text>
            </Touchable>
          )}
        </View>
        <Text className="text-on-surface-primary font-display text-lg/6">{story.title}</Text>
        {enabledShowThumbnail && (
          <View className="flex-row items-center">
            <Text
              numberOfLines={1}
              className="text-on-surface-secondary shrink text-sm font-medium">
              {moment(story.created_at).fromNow()}
            </Text>
            <Text className="text-on-surface-secondary text-sm font-medium"> • </Text>
            <Touchable activeOpacity={0.75} onPress={() => pushProfile({ username: story.author })}>
              <Text numberOfLines={1} className="text-on-surface-secondary text-sm font-medium">
                {story.author}
              </Text>
            </Touchable>
          </View>
        )}
        <View className="flex-row items-center justify-between gap-4">
          {story.type !== "job" && (
            <Pressable hitSlop={6} className="flex-row items-center gap-2.5">
              <View className="flex-row items-center gap-4">
                <UpvoteButton item={story} compact={true} size={20} hitSlop={8} />
                <Touchable
                  activeOpacity={0.75}
                  hitSlop={8}
                  className="flex-row items-center gap-1"
                  onPress={handlePress}>
                  <MessageCircleIcon size={20} color={colors.secondaryOnSurface} />
                  <Text className="text-on-surface-secondary text-sm font-medium tabular-nums">
                    {story.comments.humanize()}
                  </Text>
                </Touchable>
                {!hideBookmark && (
                  <IconToggleButton
                    Icon={BookmarkIcon}
                    size={20}
                    hitSlop={8}
                    color={colors.iconBookmark}
                    active={!!bookmarked}
                    ios_activeHaptics={Haptics.ImpactFeedbackStyle.Light}
                    onPress={() => toggleBookmark(!bookmarked)}
                  />
                )}
              </View>
              <Menu>
                <Menu.Button className="size-7.5 rounded-lg">
                  <EllipsisIcon size={18} color={colors.secondaryOnSurface} />
                </Menu.Button>
                <Menu.Modal>
                  <Menu.Item
                    Icon={bookmarked ? BookmarkOffIcon : BookmarkIcon}
                    label={bookmarked ? "Unbookmark" : "Bookmark"}
                    onPress={() => toggleBookmark(!bookmarked)}
                  />
                  <Menu.Item
                    Icon={read ? EyeOffIcon : EyeIcon}
                    label={read ? "Mark as Unread" : "Mark as Read"}
                    onPress={() => toggleRead(!read)}
                  />
                  <Menu.Item
                    Icon={ShareIcon}
                    label="Share HN Link"
                    deferred={true}
                    onPress={() => shareLink(getItemInternalLink(story.id))}
                  />
                </Menu.Modal>
              </Menu>
            </Pressable>
          )}
          {!enabledShowThumbnail && (
            <View className="shrink flex-row items-center">
              <Text
                numberOfLines={1}
                className="text-on-surface-secondary shrink text-sm font-medium">
                {moment(story.created_at).fromNow()}
              </Text>
              <Text className="text-on-surface-secondary text-sm font-medium"> • </Text>
              <Touchable
                activeOpacity={0.75}
                onPress={() => pushProfile({ username: story.author })}>
                <Text numberOfLines={1} className="text-on-surface-secondary text-sm font-medium">
                  {story.author}
                </Text>
              </Touchable>
            </View>
          )}
        </View>
      </View>
      {story.url && !isInternalItemLink(story.url) && enabledShowThumbnail && (
        <Pressable
          disabled={!story.url}
          onPress={() => openLink(story.url!)}
          className="aspect-square w-1/4">
          {thumbnail && (
            <Image
              source={{ uri: thumbnail.toString() }}
              recyclingKey={story.id.toString()}
              contentFit="cover"
              className="size-full"
            />
          )}
        </Pressable>
      )}
    </Touchable>
  );
});

export default ItemListStory;
