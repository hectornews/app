import React from "react";
import { Text, View } from "react-native";
import { Images, useImageLoader } from "react-native-nitro-image";
import moment from "moment";

import type { Comment } from "~/client/models";
import { BASE_URL } from "~/client/utils";
import { SettingsKey, useSetting } from "~/store/settings";
import {
  isInternalLink,
  useColorVariables,
  useLinkThumbnail,
  useOpenItem,
  usePushProfile,
} from "~/utils";

import { NitroImage, TextView, Touchable } from "../primitives";

const placeholder = Images.createBlankImage(265, 265, false);

export type ItemListCommentProps = {
  comment: Comment;
  hideLink?: boolean;
};

const ItemListComment = React.memo(function ItemListComment({
  comment,
  hideLink = false,
}: ItemListCommentProps) {
  const openItem = useOpenItem();
  const pushProfile = usePushProfile();

  const url = comment.story_url ? new URL(comment.story_url) : undefined;

  const [enabledShowThumbnail] = useSetting(SettingsKey.StoryShowThumbnail);
  const thumbnail = useLinkThumbnail(enabledShowThumbnail ? url : undefined);
  const thumbloader = useImageLoader(thumbnail ? { url: thumbnail.toString() } : placeholder);
  const showThumbnail = enabledShowThumbnail && thumbnail && url && !isInternalLink(url);

  const colors = useColorVariables();

  return (
    <Touchable
      className="gap-2.5 px-4 py-2.5"
      defaultUnderlayOpacity={0}
      activeUnderlayOpacity={1}
      underlayColor={colors.secondarySurface}
      animationDuration={{ in: 0, out: 250 }}
      onPress={() => openItem({ id: comment.id })}>
      <View className="gap-2.5">
        <View className="flex-row items-center gap-2.5">
          <Touchable
            hitSlop={{
              top: 14,
              bottom: 14,
              left: 14,
              right: 10,
            }}
            activeOpacity={0.75}
            onPress={() => pushProfile({ username: comment.author })}>
            <Text className="text-on-surface-primary text-base font-medium">{comment.author}</Text>
          </Touchable>
          <Text className="text-on-surface-ghost text-sm font-medium">
            {moment(comment.created_at).fromNow()}
          </Text>
        </View>
        <Touchable
          className={cn(
            "flex-row justify-between gap-1",
            "light:border-on-surface-ghost/25 dark:border-on-surface-ghost/75 border-l-2",
          )}
          defaultUnderlayOpacity={0}
          activeUnderlayOpacity={1}
          underlayColor={colors.secondarySurface}
          onPress={() => openItem({ id: comment.story_id })}>
          <View className="shrink gap-1 px-4 py-2">
            {!hideLink && (
              <Text className="text-on-surface-ghost text-xs font-medium" numberOfLines={1}>
                {url ? url.hostname : BASE_URL.hostname}
              </Text>
            )}
            <Text
              numberOfLines={2}
              onPress={() => openItem({ id: comment.story_id })}
              className="text-on-surface-primary font-display text-base font-medium">
              {comment.story_title ?? ""}
            </Text>
          </View>
          {showThumbnail && (
            <NitroImage
              image={thumbloader!}
              recyclingKey={comment.story_id.toString()}
              className="aspect-square w-1/4 bg-cover"
            />
          )}
        </Touchable>
      </View>
      <TextView numberOfLines={4}>{comment.text}</TextView>
    </Touchable>
  );
});

export default ItemListComment;
