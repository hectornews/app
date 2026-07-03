import { Alert, Pressable, Text, TouchableOpacity, View } from "react-native";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";
import { useRoute } from "@react-navigation/native";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import { useAtomValue } from "jotai";
import {
  ArrowUpIcon,
  BookmarkIcon,
  ClockIcon,
  CompassIcon,
  ForwardIcon,
  HeartIcon,
  LinkIcon,
  MessageCircleIcon,
  ShareIcon,
  User2Icon,
} from "lucide-react-native";
import moment from "moment";
import { withUniwind } from "uniwind";

import { useFavoriteMutation, type Feed, type Story } from "~/client";
import { Menu, StackHeader } from "~/components";
import { DEFAULT_HEIGHT } from "~/components/StackHeader";
import type { RootStackScreenProps } from "~/navigation";
import { $user, SettingsKey, useBookmarkToggle, useSetting } from "~/store";
import {
  getItemInternalLink,
  useColorVariables,
  useLinkThumbnail,
  useOpenLink,
  useShareLink,
} from "~/utils";
import { FEED_TITLES } from "~/utils/feeds";

export const HEIGHT = DEFAULT_HEIGHT;
export const BANNER_HEIGHT = 64;

export default function Header({
  story,
  shouldShowBanner,
  onBannerPress,
}: {
  story?: Story;
  shouldShowBanner: boolean;
  onBannerPress: () => void;
}) {
  const route = useRoute<RootStackScreenProps<"Item">["route"]>();
  const { feed, index } = route.params;
  const [enabledShowBanner] = useSetting(SettingsKey.StoryShowBanner);
  return (
    <>
      <StackHeader
        title={
          feed !== undefined && index !== undefined
            ? `${FEED_TITLES[feed as Feed]} #${Number(index) + 1}`
            : "Comments"
        }
        titleCentered={false}
        height={HEIGHT}
        Left={story && <HeaderActions story={story} />}
      />
      {story && enabledShowBanner && shouldShowBanner && (
        <View className="relative">
          <Banner story={story} onPress={onBannerPress} />
        </View>
      )}
    </>
  );
}

const HeaderActions = ({ story }: { story: Story }) => {
  const user = useAtomValue($user);

  const openLink = useOpenLink();
  const shareLink = useShareLink();

  const [bookmarked, toggleBookmark] = useBookmarkToggle(story.id);
  const { value: favorited, ...mutationFavorite } = useFavoriteMutation(story.id);

  const handleFavorite = () => {
    mutationFavorite.mutate(!favorited, {
      onError: (error) => Alert.alert("Favorite Failed", String(error)),
    });
    if (!favorited) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  const colors = useColorVariables();

  return (
    <View className="flex-row items-center gap-2.5">
      <View className="flex-row items-center gap-4">
        {user && story.type !== "job" && (
          <TouchableOpacity
            hitSlop={{
              top: 12,
              bottom: 12,
              left: 8,
              right: 8,
            }}
            activeOpacity={0.75}
            onPress={() => handleFavorite()}>
            <HeartIcon
              size={24}
              color={favorited ? colors.iconFavorite : colors.secondaryOnSurface}
              fill={favorited ? colors.iconFavorite : "transparent"}
            />
          </TouchableOpacity>
        )}
        <TouchableOpacity
          hitSlop={{
            top: 12,
            bottom: 12,
            left: 8,
            right: 8,
          }}
          activeOpacity={0.75}
          onPress={() => {
            toggleBookmark();
            if (!bookmarked) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          }}>
          <BookmarkIcon
            size={24}
            color={bookmarked ? colors.iconBookmark : colors.secondaryOnSurface}
            fill={bookmarked ? colors.iconBookmark : "transparent"}
          />
        </TouchableOpacity>
      </View>
      <Menu>
        <Menu.Trigger asChild>
          <Pressable
            className="active:bg-surface-secondary size-8.5 items-center justify-center rounded-lg"
            onPress={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft)}>
            <ShareIcon size={22} color={colors.secondaryOnSurface} />
          </Pressable>
        </Menu.Trigger>
        <Menu.Modal>
          <Menu.Item
            Icon={LinkIcon}
            label="Share Story Link"
            disabled={!story.url}
            onPress={() => shareLink(story.url!)}
          />
          <Menu.Item
            Icon={ForwardIcon}
            label="Share HN Link"
            onPress={() => shareLink(getItemInternalLink(story.id))}
          />
          <Menu.Item
            Icon={CompassIcon}
            label="Open in Browser"
            onPress={() => openLink(getItemInternalLink(story.id))}
          />
        </Menu.Modal>
      </Menu>
    </View>
  );
};

const StyledImage = withUniwind(Image);

const Banner = ({ story, onPress }: { story: Story; onPress: () => void }) => {
  const colors = useColorVariables();
  const thumbnail = useLinkThumbnail(story?.url ? new URL(story.url) : undefined);
  return (
    <Animated.View
      entering={FadeIn.duration(200)}
      exiting={FadeOut.duration(200)}
      className="border-outline border-b-hairline bg-surface-primary light:shadow-black/5 absolute inset-x-0 top-0 shadow-md dark:shadow-black/95"
      style={{ height: BANNER_HEIGHT }}>
      <Pressable
        onPress={onPress}
        className="h-full flex-row items-center justify-between active:opacity-75">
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
          <StyledImage
            source={thumbnail?.toString()}
            contentFit="cover"
            className="aspect-square h-full"
          />
        )}
      </Pressable>
    </Animated.View>
  );
};
