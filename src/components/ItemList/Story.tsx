import { memo } from "react";
import { Alert, Text, View } from "react-native";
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

import { useVoteMutation, type Story } from "~/client";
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

import { Menu, Pressable, Touchable } from "../primitives";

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

  const { value: upvoted, ...mutationVote } = useVoteMutation(story.id);
  const votable = !mutationVote.isPending && !mutationVote.expired;

  const handleVote = () => {
    mutationVote.mutate(upvoted, {
      onError: (error) => Alert.alert("Vote Failed", String(error)),
    });
  };

  const handlePress = () => {
    if (story.type === "job") url && openLink(url);
    else pushItem({ id: story.id, feed, index });
  };

  const colors = useColorVariables();

  return (
    <Touchable
      className={cn("flex-row items-center gap-5 px-4 py-2.5", read && "opacity-50")}
      defaultUnderlayOpacity={0}
      activeUnderlayOpacity={1}
      underlayColor={colors.secondarySurface}
      animationDuration={{ in: 0, out: 100 }}
      onPress={handlePress}>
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
            <Pressable hitSlop={6} className="flex-row gap-2.5">
              <View className="flex-row items-center gap-4">
                <Touchable
                  hitSlop={8}
                  activeOpacity={0.75}
                  disabled={!user || !votable}
                  onPress={() => handleVote()}
                  haptics={!upvoted ? Haptics.ImpactFeedbackStyle.Heavy : undefined}
                  className="flex-row items-center gap-1">
                  <ArrowUpIcon
                    size={20}
                    strokeWidth={mutationVote.expired ? 2.5 : 2}
                    color={upvoted ? colors.accent : colors.secondaryOnSurface}
                  />
                  <Text
                    className={cn(
                      "text-sm",
                      upvoted ? "text-accent" : "text-on-surface-secondary",
                      mutationVote.expired ? "font-bold" : "font-medium",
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
                <Touchable
                  hitSlop={8}
                  activeOpacity={0.75}
                  onPress={() => toggleBookmark()}
                  haptics={!bookmarked ? Haptics.ImpactFeedbackStyle.Light : undefined}>
                  <BookmarkIcon
                    size={20}
                    color={bookmarked ? colors.iconBookmark : colors.secondaryOnSurface}
                    fill={bookmarked ? colors.iconBookmark : "transparent"}
                  />
                </Touchable>
              </View>
              <Menu>
                <Menu.Trigger>
                  <Touchable
                    defaultUnderlayOpacity={0}
                    activeUnderlayOpacity={1}
                    underlayColor={colors.tertiarySurface}
                    className="size-8 items-center justify-center rounded-lg"
                    haptics={Haptics.ImpactFeedbackStyle.Soft}>
                    <EllipsisIcon size={18} color={colors.secondaryOnSurface} />
                  </Touchable>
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
        <Pressable disabled={!url} onPress={() => openLink(url)} className="aspect-square w-1/4">
          {thumbnail && (
            <StyledNitroImage
              image={thumbloader!}
              recyclingKey={story.id.toString()}
              className="size-full bg-cover"
            />
          )}
        </Pressable>
      )}
    </Touchable>
  );
});

export default ItemListStory;
