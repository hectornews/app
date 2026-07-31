import { Alert, Text, View } from "react-native";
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

import { useFavoriteMutation, type Story } from "~/client";
import { Menu, StackHeader, Touchable } from "~/components";
import type { RootStackScreenProps } from "~/navigation";
import { $user, SettingsKey, useBookmarkToggle, useSetting } from "~/store";
import {
  getItemInternalLink,
  useColorVariables,
  useLinkThumbnail,
  useOpenLink,
  useShareLink,
} from "~/utils";
import { FEED_TITLES, type Feed } from "~/utils/feeds";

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
  };

  const colors = useColorVariables();

  return (
    <StackHeader.RightActions>
      <View className="flex-row items-center gap-4">
        {user && story.type !== "job" && (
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
        )}
        <Touchable
          hitSlop={{
            top: 12,
            bottom: 12,
            left: 8,
            right: 8,
          }}
          activeOpacity={0.75}
          onPress={() => toggleBookmark()}
          haptics={!bookmarked ? Haptics.ImpactFeedbackStyle.Light : undefined}>
          <BookmarkIcon
            size={24}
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
            className="size-8.5 items-center justify-center rounded-lg"
            haptics={Haptics.ImpactFeedbackStyle.Soft}>
            <ShareIcon size={22} color={colors.secondaryOnSurface} />
          </Touchable>
        </Menu.Trigger>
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
  const colors = useColorVariables();
  const thumbnail = useLinkThumbnail(story?.url ? new URL(story.url) : undefined);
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
