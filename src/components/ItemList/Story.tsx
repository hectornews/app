import { memo } from "react";
import { Pressable, Text, TouchableOpacity, View } from "react-native";
import { Images, NitroImage, useImageLoader } from "react-native-nitro-image";
import * as Haptics from "expo-haptics";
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

import { type Story } from "~/client";
import { BASE_URL } from "~/client/utils";
import { $user, SettingsKey, useBookmarkToggle, useReadToggle, useSetting } from "~/store";
import {
  getItemInternalLink,
  isInternalLink,
  useColorVariables,
  useLinkThumbnail,
  useOpenLink,
  usePushItem,
  usePushProfile,
  useShareLink,
} from "~/utils";
import { type Feed } from "~/utils/feeds";

import { Menu } from "../primitives";

const StyledNitroImage = withUniwind(NitroImage);
const placeholder = Images.createBlankImage(265, 265, false);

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
  const user = useAtomValue($user);

  const openLink = useOpenLink();
  const shareLink = useShareLink();
  const pushItem = usePushItem();
  const pushProfile = usePushProfile();

  const [read, toggleRead] = useReadToggle(story.id);
  const [bookmarked, toggleBookmark] = useBookmarkToggle(story.id);

  const [enabledShowThumbnail] = useSetting(SettingsKey.StoryShowThumbnail);
  showThumbnail = showThumbnail ?? enabledShowThumbnail;

  const url = story.url ? new URL(story.url) : undefined;
  const thumbnail = useLinkThumbnail(showThumbnail ? url : undefined);

  const thumbloader = useImageLoader(thumbnail ? { url: thumbnail.toString() } : placeholder);

  const handlePress = () => {
    if (story.type === "job") url && openLink(url);
    else pushItem({ id: story.id, feed, index });
  };

  const colors = useColorVariables();

  return (
    <Pressable
      className={cn(
        "active:bg-surface-secondary flex-row items-center gap-5 px-4 py-2.5",
        read && "opacity-50",
      )}
      onPress={handlePress}
      onLongPress={() => {}}
      delayLongPress={250}>
      <View className="flex-1 gap-2">
        <Text className="text-on-surface-ghost text-sm font-medium" numberOfLines={1}>
          {story.type === "job" && "Job"}
          {story.type !== "job" && index !== undefined && (
            <>
              <Text>{`#${index + 1} • `}</Text>
              <Text onPress={url ? () => openLink(url) : undefined} onLongPress={() => {}}>
                {url ? url.hostname : BASE_URL.hostname}
              </Text>
            </>
          )}
        </Text>
        <Text className="text-on-surface-primary font-display text-lg/6">{story.title}</Text>
        {showThumbnail && (
          <Text numberOfLines={1} className="text-on-surface-secondary text-sm font-medium">
            {`${moment(story.created_at).fromNow()} • `}
            <Text onPress={() => pushProfile(story.author)} onLongPress={() => {}}>
              {story.author}
            </Text>
          </Text>
        )}
        <View className="flex-row items-center justify-between">
          {story.type !== "job" && (
            <Pressable
              hitSlop={8}
              onPress={() => {}}
              onLongPress={() => {}}
              delayLongPress={250}
              className="flex-row gap-2.5">
              <View className="flex-row items-center gap-4">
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
                    color={colors.secondaryOnSurface}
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
                  <MessageCircleIcon size={20} color={colors.secondaryOnSurface} />
                  <Text className="text-on-surface-secondary text-sm font-medium">
                    {story.comments.humanize()}
                  </Text>
                </View>
                <TouchableOpacity
                  hitSlop={8}
                  activeOpacity={0.75}
                  onPress={() => {
                    toggleBookmark();
                    if (!bookmarked) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  }}
                  onLongPress={() => {}}
                  delayLongPress={250}>
                  <BookmarkIcon
                    size={20}
                    color={bookmarked ? colors.iconBookmark : colors.secondaryOnSurface}
                    fill={bookmarked ? colors.iconBookmark : "transparent"}
                  />
                </TouchableOpacity>
              </View>
              <Menu>
                <Menu.Trigger asChild>
                  <Pressable
                    className="active:bg-surface-secondary size-8 items-center justify-center rounded-lg"
                    onPress={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft)}>
                    <EllipsisIcon size={18} color={colors.secondaryOnSurface} />
                  </Pressable>
                </Menu.Trigger>
                <Menu.Modal>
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
                    deferred={true}
                    onPress={() => shareLink(getItemInternalLink(story.id))}
                  />
                </Menu.Modal>
              </Menu>
            </Pressable>
          )}
          {!showThumbnail && (
            <Text numberOfLines={1} className="text-on-surface-secondary text-sm font-medium">
              {`${moment(story.created_at).fromNow()} • `}
              <Text onPress={() => pushProfile(story.author)} onLongPress={() => {}}>
                {story.author}
              </Text>
            </Text>
          )}
        </View>
      </View>
      {showThumbnail && url && !isInternalLink(url) && (
        <Pressable
          disabled={!url}
          onPress={() => openLink(url)}
          onLongPress={() => {}}
          delayLongPress={250}
          className="aspect-square w-1/4">
          {thumbnail && (
            <StyledNitroImage
              image={thumbloader!}
              recyclingKey={story.id.toString()}
              className="size-full bg-cover"
            />
          )}
        </Pressable>
      )}
    </Pressable>
  );
});

export default ItemListStory;
