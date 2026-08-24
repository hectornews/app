import { useImperativeHandle, useState } from "react";
import { Text, View } from "react-native";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import {
  ArrowUpIcon,
  BookmarkIcon,
  ClockIcon,
  CompassIcon,
  ForwardIcon,
  LinkIcon,
  MessageCircleIcon,
  ShareIcon,
  User2Icon,
} from "lucide-react-native";
import moment from "moment";

import type { Story } from "~/client/models";
import { Menu, StackHeader, Touchable } from "~/components";
import { useGetBookmarksQuery, useToggleBookmarkMutation } from "~/store/repository";
import { SettingsKey, useSetting } from "~/store/settings";
import {
  getItemInternalLink,
  useColorVariables,
  useLinkThumbnail,
  useOpenLink,
  useShareLink,
} from "~/utils";
import { FEED_TITLES, type Feed } from "~/utils/feeds";

import { type ThreadListRef } from "./ThreadList";

export type HeaderHandle = {
  setShowBanner: (show: boolean) => void;
};

export default function Header({
  ref: $header,
  $list,
  story,
  feed,
  index,
}: {
  ref: React.Ref<HeaderHandle>;
  $list: React.RefObject<ThreadListRef | null>;
  story?: Story;
  feed?: string;
  index?: number;
}) {
  const [showBanner, setShowBanner] = useState(false);
  const [enabledShowBanner] = useSetting(SettingsKey.StoryShowBanner);

  useImperativeHandle($header, () => ({
    setShowBanner,
  }));

  return (
    <>
      <StackHeader>
        <StackHeader.Content>
          <StackHeader.LeftGroup>
            <StackHeader.BackButton />
            <StackHeader.Title>
              {feed !== undefined && index !== undefined
                ? `${FEED_TITLES[feed as Feed]} #${Number(index) + 1}`
                : "Comments"}
            </StackHeader.Title>
          </StackHeader.LeftGroup>
          {story && <HeaderActions story={story} />}
        </StackHeader.Content>
      </StackHeader>
      {story && enabledShowBanner && showBanner && (
        <View className="relative">
          <Banner story={story} onPress={() => $list.current?.scrollToTop({ animated: true })} />
        </View>
      )}
    </>
  );
}

const HeaderActions = ({ story }: { story: Story }) => {
  const openLink = useOpenLink();
  const shareLink = useShareLink();

  const { data: bookmarked = false } = useGetBookmarksQuery(story.id);
  const { mutate: toggleBookmark } = useToggleBookmarkMutation(story.id);

  // const handleFavorite = () => {
  //   mutationFavorite.mutate(!favorited, {
  //     onError: (error) => Alert.alert("Favorite Failed", String(error)),
  //   });
  // };

  const colors = useColorVariables();

  return (
    <StackHeader.RightActions>
      <View className="flex-row items-center gap-4">
        {/* {user && story.type !== "job" && (
          <Touchable
            hitSlop={{
              top: 12,
              bottom: 12,
              left: 8,
              right: 8,
            }}
            activeOpacity={0.75}
            onPress={() => handleFavorite()}
            haptics={!favorited ? Haptics.ImpactFeedbackStyle.Medium : undefined}>
            <HeartIcon
              size={24}
              color={favorited ? colors.iconFavorite : colors.secondaryOnSurface}
              fill={favorited ? colors.iconFavorite : "transparent"}
            />
          </Touchable>
        )} */}
        <Touchable
          hitSlop={{
            top: 12,
            bottom: 12,
            left: 8,
            right: 8,
          }}
          activeOpacity={0.75}
          onPress={() => toggleBookmark(!bookmarked)}
          haptics={!bookmarked ? Haptics.ImpactFeedbackStyle.Light : undefined}>
          <BookmarkIcon
            size={24}
            color={bookmarked ? colors.iconBookmark : colors.secondaryOnSurface}
            fill={bookmarked ? colors.iconBookmark : "transparent"}
          />
        </Touchable>
      </View>
      <Menu>
        <Menu.Button className="size-8.5 rounded-lg">
          <ShareIcon size={22} color={colors.secondaryOnSurface} />
        </Menu.Button>
        <Menu.Modal>
          <Menu.Item
            Icon={LinkIcon}
            label="Share Story Link"
            disabled={!story.url}
            deferred={true}
            onPress={() => shareLink(story.url!)}
          />
          <Menu.Item
            Icon={ForwardIcon}
            label="Share HN Link"
            deferred={true}
            onPress={() => shareLink(getItemInternalLink(story.id))}
          />
          <Menu.Item
            Icon={CompassIcon}
            label="Open in Browser"
            deferred={true}
            onPress={() => openLink(getItemInternalLink(story.id))}
          />
        </Menu.Modal>
      </Menu>
    </StackHeader.RightActions>
  );
};

Banner.HEIGHT = 64;
Header.Banner = Banner;

function Banner({ story, onPress }: { story: Story; onPress: () => void }) {
  const thumbnail = useLinkThumbnail(story?.url ? new URL(story.url) : undefined);
  const colors = useColorVariables();
  return (
    <Animated.View
      entering={FadeIn.duration(200)}
      exiting={FadeOut.duration(200)}
      className="border-outline border-b-hairline bg-surface-primary light:shadow-black/5 absolute inset-x-0 top-0 shadow-md dark:shadow-black/95"
      style={{ height: Banner.HEIGHT }}>
      <Touchable
        activeOpacity={0.75}
        onPress={onPress}
        className="h-full flex-row items-center justify-between">
        <View className="h-full shrink justify-center gap-0.5 px-4">
          <Text numberOfLines={1} className="text-on-surface-primary text-base font-bold">
            {story.title}
          </Text>
          {story.type !== "job" && (
            <View className="flex-row items-center gap-2.5">
              <View className="flex-row items-center gap-1">
                <ArrowUpIcon size={14} color={colors.secondaryOnSurface} />
                <Text numberOfLines={1} className="text-on-surface-secondary text-sm font-medium">
                  {story.points.humanize()}
                </Text>
              </View>
              <View className="flex-row items-center gap-1">
                <MessageCircleIcon size={14} color={colors.secondaryOnSurface} />
                <Text numberOfLines={1} className="text-on-surface-secondary text-sm font-medium">
                  {story.comments.humanize()}
                </Text>
              </View>
              <View className="flex-row items-center gap-1">
                <ClockIcon size={14} color={colors.secondaryOnSurface} />
                <Text numberOfLines={1} className="text-on-surface-secondary text-sm font-medium">
                  {moment(story.created_at).fromNow(true)}
                </Text>
              </View>
              <View className="flex-row items-center gap-1">
                <User2Icon size={14} color={colors.secondaryOnSurface} />
                <Text numberOfLines={1} className="text-on-surface-secondary text-sm font-medium">
                  {story.author}
                </Text>
              </View>
            </View>
          )}
        </View>
        {thumbnail && (
          <Image
            source={thumbnail?.toString()}
            contentFit="cover"
            style={{ height: "100%", aspectRatio: 1 }}
          />
        )}
      </Touchable>
    </Animated.View>
  );
}
