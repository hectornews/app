import { useState } from "react";
import { Text, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { Image } from "expo-image";
import { MessageCircleIcon } from "lucide-react-native";
import moment from "moment";

import type { Story } from "~/client/models";
import { Pressable, TextView, Touchable, UpvoteButton } from "~/components";
import type { RootStackScreenProps } from "~/navigation";
import { SettingsKey, useSetting } from "~/store/settings";
import {
  getLinkFavicon,
  useColorVariables,
  useLinkThumbnail,
  useOpenLink,
  usePushProfile,
} from "~/utils";

export default function PostCard({
  story,
  commentable,
}: {
  story: Exclude<Story, { type: "job" }>;
  commentable: boolean;
}) {
  const navigation = useNavigation<RootStackScreenProps<"Item">["navigation"]>();

  const openLink = useOpenLink();
  const pushProfile = usePushProfile();

  const [enabledShowThumbnail] = useSetting(SettingsKey.StoryShowThumbnail);

  const url = story.url ? new URL(story.url) : undefined;
  const thumbnail = useLinkThumbnail(enabledShowThumbnail ? url : undefined);
  const [favicon, setFavicon] = useState(url ? getLinkFavicon(url) : null);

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
              className="flex-row items-center gap-1">
              <MessageCircleIcon size={22} color={colors.secondaryOnSurface} />
              <Text className="text-on-surface-secondary text-base font-medium tabular-nums">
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
