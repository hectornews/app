import React from "react";
import { Alert, Pressable, Text, View } from "react-native";
import Animated from "react-native-reanimated";
import { useNavigation } from "@react-navigation/native";
import {
  ArrowRightIcon,
  CompassIcon,
  EllipsisIcon,
  FoldVerticalIcon,
  ForwardIcon,
  HeartIcon,
  HeartOffIcon,
  MessageSquareReplyIcon,
  MessagesSquareIcon,
  ReplyIcon,
} from "lucide-react-native";
import moment from "moment";

import type { Comment, Story } from "~/client/models";
import { countChildren } from "~/client/utils";
import { IconActionButton, Menu, TextView, Touchable, UpvoteButton } from "~/components";
import type { RootStackScreenProps } from "~/navigation";
import { useGetFavoritesQuery, useToggleFavoriteMutation } from "~/query/repository";
import { useUser } from "~/store/auth";
import {
  getItemInternalLink,
  useColorVariables,
  useOpenItem,
  useOpenLink,
  usePushProfile,
  useShareLink,
} from "~/utils";

const DEPTH_LINE_THICKNESS = 2;
const DEPTH_LINE_SPACING = 8;
const DEPTH_COLORS = [
  "bg-red-500/70",
  "bg-yellow-500/70",
  "bg-green-500/70",
  "bg-cyan-500/70",
  "bg-purple-500/70",
] as const;

const ThreadListItem = React.memo(function ThreadListItem({
  story,
  comment,
  root,
  collapsed,
  truncated,
  commentable,
  onToggleCollapse,
}: {
  story: Exclude<Story, { type: "job" }>;
  comment: Comment;
  root?: Pick<Comment, "id">;
  collapsed: boolean;
  truncated: boolean;
  commentable: boolean;
  onToggleCollapse: (comment: Comment, jump: boolean) => void;
}) {
  const navigation = useNavigation<RootStackScreenProps<"Item">["navigation"]>();

  const user = useUser();
  const openLink = useOpenLink();
  const shareLink = useShareLink();
  const openItem = useOpenItem();
  const pushProfile = usePushProfile();

  const { data: favorited = null, ...queryFavorite } = useGetFavoritesQuery(comment.id);
  const { mutate: toggleFavorite } = useToggleFavoriteMutation(comment.id);

  const handleFavorite = () =>
    toggleFavorite(!favorited, {
      onError: (error) => Alert.alert("Favorite Failed", String(error)),
    });

  const handleViewThread = () =>
    openItem({
      id: story.id,
      scope: {
        root: { id: comment.id },
        viewmode: "comment thread",
      },
    });

  const handleViewContext = () =>
    openItem({
      id: story.id,
      scope: {
        root: { id: comment.id },
        viewmode: "parent context",
      },
    });

  const handlePress = () => onToggleCollapse(comment, false);
  const handleLongPress = () => onToggleCollapse(comment, true);

  const colors = useColorVariables();

  return (
    <Animated.View className={cn("flex-row", root?.id === comment.id && "bg-surface-secondary")}>
      <Pressable
        disabled={truncated}
        onPress={handlePress}
        onLongPress={handleLongPress}
        hitSlop={{ left: 8, right: 8 }}
        className="absolute inset-y-0 z-10 flex-row justify-center"
        style={{ left: DEPTH_LINE_SPACING }}>
        {Array.from({ length: comment.depth }, (_, index) => (
          <View
            key={index}
            className={cn(
              "my-2",
              index + 1 === comment.depth
                ? truncated
                  ? "bg-on-surface-ghost/50"
                  : DEPTH_COLORS[index % DEPTH_COLORS.length]
                : "bg-transparent",
            )}
            style={{ marginRight: DEPTH_LINE_SPACING, width: DEPTH_LINE_THICKNESS }}
          />
        ))}
      </Pressable>
      <View
        className="w-full gap-2 py-2.5"
        style={{
          paddingLeft: 16 + comment.depth * (DEPTH_LINE_THICKNESS + DEPTH_LINE_SPACING),
          // paddingRight: 16,
        }}>
        {truncated ? (
          (() => {
            const count = countChildren(comment.children) + 1;
            return (
              <Touchable
                activeOpacity={0.75}
                onPress={handleViewThread}
                className="flex-row items-center gap-2"
                style={{ paddingRight: 16 }}>
                <Text className="text-on-surface-ghost text-sm font-medium">
                  View {count} more comment{count > 1 ? "s" : ""}
                </Text>
                <ArrowRightIcon size={16} color={colors.ghostOnSurface} />
              </Touchable>
            );
          })()
        ) : (
          <>
            <Touchable
              onPress={handlePress}
              onLongPress={handleLongPress}
              hitSlop={{ top: 10, bottom: 10, right: 10 }}
              className="flex-row items-center justify-between gap-4">
              <View className="shrink grow flex-row items-center gap-2.5">
                <Touchable
                  hitSlop={{
                    top: 12,
                    bottom: 12,
                    left: 14,
                    right: 10,
                  }}
                  activeOpacity={0.75}
                  onPress={() => pushProfile({ username: comment.author })}>
                  <Text className="text-on-surface-primary text-base font-medium">
                    {comment.author}
                  </Text>
                </Touchable>
                {story.author === comment.author && (
                  <Text className="text-on-surface-ghost text-sm font-medium">OP</Text>
                )}
                <Text className="text-on-surface-ghost shrink text-sm font-medium">
                  {moment(comment.created_at).short(true)}
                </Text>
              </View>
              {collapsed ? (
                <View style={{ paddingRight: 16 }}>
                  <FoldVerticalIcon size={20} color={colors.ghostOnSurface} />
                </View>
              ) : (
                <View className="flex-row items-center gap-2.5" style={{ paddingRight: 8 }}>
                  {user && (
                    <>
                      <UpvoteButton
                        item={comment}
                        size={20}
                        hitSlop={{
                          top: 12,
                          bottom: 12,
                          left: 10,
                          right: 8,
                        }}
                      />
                      {commentable && (
                        <IconActionButton
                          hitSlop={{
                            top: 12,
                            bottom: 12,
                            left: 8,
                            right: 8,
                          }}
                          Icon={ReplyIcon}
                          onPress={() =>
                            navigation.navigate("Comment", {
                              story: { id: story.id, title: story.title },
                              reply: { id: comment.id, author: comment.author },
                            })
                          }
                          disabledWhenScreenNotFocused={false}
                        />
                      )}
                    </>
                  )}
                  <Menu>
                    <Menu.Button hitSlop={8} className="size-6 rounded-md">
                      <EllipsisIcon size={16} color={colors.secondaryOnSurface} />
                    </Menu.Button>
                    <Menu.Modal>
                      {user && (
                        <Menu.Item
                          Icon={favorited ? HeartOffIcon : HeartIcon}
                          label={favorited ? "Unfavorite" : "Favorite"}
                          disabled={!queryFavorite.isSuccess}
                          onPress={handleFavorite}
                        />
                      )}
                      {comment.id !== root?.id && (
                        <Menu.Item
                          Icon={MessagesSquareIcon}
                          label="View Thread"
                          onPress={handleViewThread}
                        />
                      )}
                      {comment.id !== root?.id && comment.depth > 0 && (
                        <Menu.Item
                          Icon={MessageSquareReplyIcon}
                          label="View Context"
                          onPress={handleViewContext}
                        />
                      )}
                      <Menu.Item
                        Icon={ForwardIcon}
                        label="Share Link"
                        deferred={true}
                        onPress={() => shareLink(getItemInternalLink(comment.id))}
                      />
                      <Menu.Item
                        Icon={CompassIcon}
                        label="Open in Browser"
                        deferred={true}
                        onPress={() => openLink(getItemInternalLink(comment.id))}
                      />
                    </Menu.Modal>
                  </Menu>
                </View>
              )}
            </Touchable>
            <Pressable
              onPress={handlePress}
              onLongPress={handleLongPress}
              className={cn(collapsed && "hidden")}
              style={{ paddingRight: 16 }}>
              <TextView id={comment.id}>{comment.text}</TextView>
            </Pressable>
          </>
        )}
      </View>
    </Animated.View>
  );
});

export default ThreadListItem;
