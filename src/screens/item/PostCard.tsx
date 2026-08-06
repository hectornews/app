import { useState } from "react";
import { Alert, Text, View } from "react-native";
import Animated from "react-native-reanimated";
import { useIsFocused } from "@react-navigation/native";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import { useAtomValue } from "jotai";
import { ArrowUpIcon, MessageCircleIcon } from "lucide-react-native";
import moment from "moment";

import { useVoteMutation } from "~/client/hooks";
import type { Story } from "~/client/models";
import { Pressable, TextView, Touchable } from "~/components";
import { $user, SettingsKey, useSetting } from "~/store";
import {
  getLinkFavicon,
  useColorVariables,
  useLinkThumbnail,
  useOpenLink,
  usePushProfile,
} from "~/utils";

export default function PostCard({ story }: { story: Story }) {
  const user = useAtomValue($user);

  const focused = useIsFocused();
  const openLink = useOpenLink();
  const pushProfile = usePushProfile();

  const [enabledShowThumbnail] = useSetting(SettingsKey.StoryShowThumbnail);

  const url = story.url ? new URL(story.url) : undefined;
  const thumbnail = useLinkThumbnail(enabledShowThumbnail ? url : undefined);
  const [favicon, setFavicon] = useState(url ? getLinkFavicon(url) : null);

  const { value: upvoted, ...mutationVote } = useVoteMutation(story.id);
  const votable = !mutationVote.isPending && !mutationVote.expired;

  const handleVote = () => {
    mutationVote.mutate(upvoted, {
      onError: (error) => Alert.alert("Vote Failed", String(error)),
    });
  };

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
            {story.type !== "job" && (
              <>
                <Touchable
                  hitSlop={{
                    top: 16,
                    bottom: 16,
                    left: 10,
                    right: 10,
                  }}
                  activeOpacity={0.75}
                  disabled={!user || !votable}
                  onPress={() => handleVote()}
                  haptics={!upvoted ? Haptics.ImpactFeedbackStyle.Heavy : undefined}
                  className="flex-row items-center gap-1.5">
                  <Animated.View>
                    <ArrowUpIcon
                      size={22}
                      strokeWidth={mutationVote.expired ? 2.5 : 2}
                      color={upvoted ? colors.accent : colors.secondaryOnSurface}
                    />
                  </Animated.View>
                  <Text
                    className={cn(
                      "text-base",
                      upvoted ? "text-accent" : "text-on-surface-secondary",
                      mutationVote.expired ? "font-bold" : "font-medium",
                    )}>
                    {story.points + Number(upvoted)}
                  </Text>
                </Touchable>
                <Touchable
                  hitSlop={{
                    top: 16,
                    bottom: 16,
                    left: 10,
                    right: 10,
                  }}
                  activeOpacity={0.75}
                  disabled={!focused}
                  onPress={() => {}} // TODO
                  className="flex-row items-center gap-1.5">
                  <MessageCircleIcon size={22} color={colors.secondaryOnSurface} />
                  <Text className="text-on-surface-secondary text-base font-medium">
                    {story.comments}
                  </Text>
                </Touchable>
              </>
            )}
          </View>
          <View className="shrink flex-row items-center gap-2.5 overflow-hidden">
            <Text className="text-on-surface-ghost text-sm font-medium">
              {moment(story.created_at).fromNow()}
            </Text>
            <Text
              onPress={() => pushProfile(story.author)}
              className="text-on-surface-primary text-base font-medium">
              {story.author}
            </Text>
          </View>
        </View>
      </View>
    </>
  );
}
