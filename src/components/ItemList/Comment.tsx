import React from "react";
import { Text, View } from "react-native";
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

import { Image, TextView, Touchable } from "../primitives";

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
  const showThumbnail = enabledShowThumbnail && thumbnail && url && !isInternalLink(url);

  const colors = useColorVariables();

  return (
    <Touchable
      className="gap-4 p-4"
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
            <Text className="text-on-surface-primary android:text-base ios:text-base/0 font-medium">
              {comment.author}
            </Text>
          </Touchable>
          <Text className="text-on-surface-ghost android:text-sm ios:text-sm/0 font-medium">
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
            <Image
              source={{ uri: thumbnail.toString() }}
              recyclingKey={comment.story_id.toString()}
              contentFit="cover"
              className="aspect-square w-1/4"
            />
          )}
        </Touchable>
      </View>
      <TextView numberOfLines={4}>{comment.text}</TextView>
    </Touchable>
  );
});

export default ItemListComment;
