import React from "react";
import { Text, View } from "react-native";
import { Images, useImageLoader } from "react-native-nitro-image";
import * as Haptics from "expo-haptics";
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

import type { Story } from "~/client/models";
import { BASE_URL } from "~/client/utils";
import {
  useGetBookmarksQuery,
  useGetReadsQuery,
  useToggleBookmarkMutation,
  useToggleReadMutation,
} from "~/store/repository";
import { SettingsKey, useSetting } from "~/store/settings";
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

import { Menu, NitroImage, Pressable, Touchable } from "../primitives";

const placeholder = Images.createBlankImage(265, 265, false);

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
  const pushItem = usePushItem();
  const pushProfile = usePushProfile();

  const [enabledShowThumbnail] = useSetting(SettingsKey.StoryShowThumbnail);

  const url = story.url ? new URL(story.url) : undefined;
  const thumbnail = useLinkThumbnail(enabledShowThumbnail ? url : undefined);

  const thumbloader = useImageLoader(thumbnail ? { url: thumbnail.toString() } : placeholder);

  const { data: read = false } = useGetReadsQuery(story.id);
  const { mutate: toggleRead } = useToggleReadMutation(story.id);

  const { data: bookmarked = false } = useGetBookmarksQuery(story.id);
  const { mutate: toggleBookmark } = useToggleBookmarkMutation(story.id);

  const upvoted = false;
  // const { value: upvoted, ...mutationVote } = useVoteMutation(story.id);
  // const votable = !mutationVote.isPending && !mutationVote.expired;

  // const handleVote = () => {
  //   mutationVote.mutate(upvoted, {
  //     onError: (error) => Alert.alert("Vote Failed", String(error)),
  //   });
  // };

  const handlePress = () => {
    if (story.type === "job") url && openLink(url);
    else pushItem({ id: story.id, feed, index });
  };

  const colors = useColorVariables();

  return (
    <Touchable
      className={cn("flex-row items-center gap-5 px-4 py-2.5", read && dimRead && "opacity-75")}
      defaultUnderlayOpacity={0}
      activeUnderlayOpacity={1}
      underlayColor={colors.secondarySurface}
      animationDuration={{ in: 0, out: 250 }}
      onPress={handlePress}>
      <View className="flex-1 gap-2">
        <View className="flex-row items-center">
          <Text className="text-on-surface-ghost text-sm font-medium">
            {story.type === "job" && "Job"}
            {story.type !== "job" && index !== undefined && `#${index + 1} • `}
          </Text>
          {story.type !== "job" && (
            <Touchable activeOpacity={0.75} onPress={url ? () => openLink(url) : undefined}>
              <Text numberOfLines={1} className="text-on-surface-ghost text-sm font-medium">
                {url ? url.hostname : BASE_URL.hostname}
              </Text>
            </Touchable>
          )}
        </View>
        <Text className="text-on-surface-primary font-display text-lg/6">{story.title}</Text>
        {enabledShowThumbnail && (
          <View className="flex-row items-center">
            <Text className="text-on-surface-secondary text-sm font-medium">
              {`${moment(story.created_at).fromNow()} • `}
            </Text>
            <Touchable activeOpacity={0.75} onPress={() => pushProfile(story.author)}>
              <Text numberOfLines={1} className="text-on-surface-secondary text-sm font-medium">
                {story.author}
              </Text>
            </Touchable>
          </View>
        )}
        <View className="flex-row items-center justify-between">
          {story.type !== "job" && (
            <Pressable hitSlop={6} className="flex-row gap-2.5">
              <View className="flex-row items-center gap-4">
                <Touchable
                  hitSlop={8}
                  activeOpacity={0.75}
                  // disabled={!user || !votable}
                  // onPress={() => handleVote()}
                  haptics={!upvoted ? Haptics.ImpactFeedbackStyle.Heavy : undefined}
                  className="flex-row items-center gap-1">
                  <ArrowUpIcon
                    size={20}
                    // strokeWidth={mutationVote.expired ? 2.5 : 2}
                    color={upvoted ? colors.accent : colors.secondaryOnSurface}
                  />
                  <Text
                    className={cn(
                      "text-sm font-medium",
                      upvoted ? "text-accent" : "text-on-surface-secondary",
                      // mutationVote.expired ? "font-bold" : "font-medium",
                    )}>
                    {story.points.humanize()}
                  </Text>
                </Touchable>
                <View className="flex-row items-center gap-1">
                  <MessageCircleIcon size={20} color={colors.secondaryOnSurface} />
                  <Text className="text-on-surface-secondary text-sm font-medium">
                    {story.comments.humanize()}
                  </Text>
                </View>
                {!hideBookmark && (
                  <Touchable
                    hitSlop={8}
                    activeOpacity={0.75}
                    onPress={() => toggleBookmark(!bookmarked)}
                    haptics={!bookmarked ? Haptics.ImpactFeedbackStyle.Light : undefined}>
                    <BookmarkIcon
                      size={20}
                      color={bookmarked ? colors.iconBookmark : colors.secondaryOnSurface}
                      fill={bookmarked ? colors.iconBookmark : "transparent"}
                    />
                  </Touchable>
                )}
              </View>
              <Menu>
                <Menu.Button className="size-8 rounded-lg">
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
            <View className="flex-row items-center">
              <Text className="text-on-surface-secondary text-sm font-medium">
                {`${moment(story.created_at).fromNow()} • `}
              </Text>
              <Touchable activeOpacity={0.75} onPress={() => pushProfile(story.author)}>
                <Text numberOfLines={1} className="text-on-surface-secondary text-sm font-medium">
                  {story.author}
                </Text>
              </Touchable>
            </View>
          )}
        </View>
      </View>
      {url && !isInternalLink(url) && enabledShowThumbnail && (
        <Pressable disabled={!url} onPress={() => openLink(url)} className="aspect-square w-1/4">
          {thumbnail && (
            <NitroImage
              image={thumbloader!}
              recyclingKey={story.id.toString()}
              className="aspect-square h-full bg-cover"
            />
          )}
        </Pressable>
      )}
    </Touchable>
  );
});

export default ItemListStory;
