import { memo } from "react";
import { Alert, Pressable, Text, TouchableOpacity, View } from "react-native";
import Animated from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { useAtomValue } from "jotai";
import {
  ArrowRightIcon,
  ArrowUpIcon,
  CompassIcon,
  EllipsisIcon,
  FoldVerticalIcon,
  ForwardIcon,
  HeartIcon,
  MessageSquareReplyIcon,
  MessagesSquareIcon,
  ReplyIcon,
} from "lucide-react-native";
import moment from "moment";

import { useFavoriteMutation, useVoteMutation, type Comment, type Story } from "~/client";
import { countChildren } from "~/client/utils";
import { Menu, TextView } from "~/components";
import { $user } from "~/store";
import {
  getItemInternalLink,
  useColorVariables,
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

const ThreadListItem = memo(function ThreadListItem({
  story,
  comment,
  root,
  collapsed,
  truncated,
  onPress,
  onLongPress,
  onReply,
  onViewThread,
  onViewContext,
}: {
  story: Story;
  comment: Comment;
  root?: Comment;
  collapsed: boolean;
  truncated: boolean;
  onPress: () => void;
  onLongPress: () => void;
  onReply?: () => void;
  onViewThread: () => void;
  onViewContext: () => void;
}) {
  const user = useAtomValue($user);

  const openLink = useOpenLink();
  const shareLink = useShareLink();
  const pushProfile = usePushProfile();

  const { value: upvoted, ...mutationVote } = useVoteMutation(comment.id);
  const { value: favorited, ...mutationFavorite } = useFavoriteMutation(comment.id);
  const votable = !mutationVote.isPending && !mutationVote.expired;

  const handleVote = () => {
    mutationVote.mutate(!upvoted, {
      onError: (error) => Alert.alert("Vote Failed", String(error)),
    });
    if (!upvoted) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
  };

  const handleFavorite = () => {
    mutationFavorite.mutate(!favorited, {
      onError: (error) => Alert.alert("Favorite Failed", String(error)),
    });
    if (!favorited) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  const colors = useColorVariables();

  return (
    <Animated.View className={cn("flex-row", root?.id === comment.id && "bg-surface-secondary")}>
      <Pressable
        disabled={truncated}
        onPress={onPress}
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
          paddingRight: 16,
        }}>
        {truncated ? (
          (() => {
            const count = countChildren(comment.children) + 1;
            return (
              <Pressable
                onPress={() => onViewThread()}
                className="flex-row items-center gap-2 active:opacity-75">
                <Text className="text-on-surface-ghost text-sm font-medium">
                  View {count} more comment{count > 1 ? "s" : ""}
                </Text>
                <ArrowRightIcon size={16} color={colors.ghostOnSurface} />
              </Pressable>
            );
          })()
        ) : (
          <>
            <Pressable
              onPress={onPress}
              hitSlop={{ top: 10, bottom: 10, right: 10 }}
              className="flex-row items-center justify-between">
              <View className="shrink grow flex-row items-center gap-2.5">
                <Text
                  onPress={() => pushProfile(comment.author)}
                  className="text-on-surface-primary text-base font-medium">
                  {comment.author}
                </Text>
                {story.author === comment.author && (
                  <Text className="text-on-surface-ghost text-sm font-medium">OP</Text>
                )}
                <Text className="text-on-surface-ghost text-sm font-medium">
                  {moment(comment.created_at).fromNow()}
                </Text>
              </View>
              <View className="flex-row items-center gap-3.5">
                {collapsed ? (
                  <FoldVerticalIcon size={20} color={colors.ghostOnSurface} />
                ) : (
                  <>
                    {user && (
                      <>
                        <TouchableOpacity
                          hitSlop={{
                            top: 12,
                            bottom: 12,
                            left: 10,
                            right: 8,
                          }}
                          activeOpacity={0.75}
                          disabled={!votable}
                          onPress={() => handleVote()}>
                          <ArrowUpIcon
                            size={20}
                            strokeWidth={mutationVote.expired ? 2.5 : 2}
                            color={upvoted ? colors.accent : colors.secondaryOnSurface}
                          />
                        </TouchableOpacity>
                        <TouchableOpacity
                          hitSlop={{
                            top: 12,
                            bottom: 12,
                            left: 10,
                            right: 8,
                          }}
                          activeOpacity={0.75}
                          onPress={() => handleFavorite()}>
                          <HeartIcon
                            size={20}
                            color={favorited ? colors.iconFavorite : colors.secondaryOnSurface}
                            fill={favorited ? colors.iconFavorite : "transparent"}
                          />
                        </TouchableOpacity>
                        {onReply !== undefined && (
                          <TouchableOpacity
                            hitSlop={{
                              top: 12,
                              bottom: 12,
                              left: 8,
                              right: 8,
                            }}
                            activeOpacity={0.75}
                            onPress={() => onReply()}>
                            <ReplyIcon size={20} color={colors.secondaryOnSurface} />
                          </TouchableOpacity>
                        )}
                      </>
                    )}
                    <Menu>
                      <Menu.Trigger asChild>
                        <Pressable
                          hitSlop={8}
                          className="active:bg-surface-secondary size-6 items-center justify-center rounded-md"
                          onPress={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft)}>
                          <EllipsisIcon size={16} color={colors.secondaryOnSurface} />
                        </Pressable>
                      </Menu.Trigger>
                      <Menu.Modal>
                        {comment.id !== root?.id && (
                          <Menu.Item
                            Icon={MessagesSquareIcon}
                            label="View Thread"
                            onPress={onViewThread}
                          />
                        )}
                        {comment.id !== root?.id && comment.depth > 0 && (
                          <Menu.Item
                            Icon={MessageSquareReplyIcon}
                            label="View Context"
                            onPress={onViewContext}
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
                  </>
                )}
              </View>
            </Pressable>
            <View
              // FIXME: using Pressable here causes conflict with ScrollView in TextView
              // onPress={onPress}
              // onLongPress={onLongPress}
              // hitSlop={{ right: 16, bottom: 10 }}
              className={cn(collapsed && "hidden")}>
              <TextView id={comment.id}>{comment.text}</TextView>
            </View>
          </>
        )}
      </View>
    </Animated.View>
  );
});

export default ThreadListItem;
