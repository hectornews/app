import type React from "react";
import { Alert, Text, type Insets } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { ArrowUpIcon, AsteriskIcon } from "lucide-react-native";

import type { Comment, Story } from "~/client/models";
import { useGetUpvotesQuery, useToggleUpvoteMutation } from "~/query/repository";
import { useUser } from "~/store/auth";
import { useColorVariables, useIsCurrentTimePast, VOTE_GRACE_PERIOD } from "~/utils";

import { Touchable } from "./primitives";

function UpvoteButton(props: {
  item: Exclude<Story, { type: "job" }>;
  compact?: boolean;
  size: number;
  hitSlop?: number | Insets;
}): React.JSX.Element;
function UpvoteButton(props: {
  item: Comment;
  compact?: undefined;
  size: number;
  hitSlop?: number | Insets;
}): React.JSX.Element;
function UpvoteButton({
  item,
  compact = item.type === "comment",
  size,
  hitSlop,
}: {
  item: Exclude<Story, { type: "job" }> | Comment;
  compact?: boolean;
  size: number;
  hitSlop?: number | Insets;
}): React.JSX.Element {
  const user = useUser();

  const self = user?.username === item.author;

  const { data: upvoted = null, ...queryUpvote } = useGetUpvotesQuery(item.id);
  const { mutate: toggleUpvote } = useToggleUpvoteMutation(item.id);

  const permanent = useIsCurrentTimePast(
    upvoted && typeof upvoted !== "boolean" // value is boolean during optimistic update
      ? (upvoted.timestamp ?? 0) + VOTE_GRACE_PERIOD
      : null,
  );
  const votable = !!user && !self && queryUpvote.isSuccess && (!upvoted || !permanent);
  const points = item.type !== "comment" ? item.points + Number(upvoted ? !permanent : 0) : -1;

  // const sparkle = useSharedValue(0);
  const offsetY = useSharedValue(0);
  const bumpStyle = useAnimatedStyle(() => ({ transform: [{ translateY: offsetY.get() }] }));

  const handleVote = () => {
    if (!upvoted) {
      offsetY.set(
        withSequence(
          withTiming(-size * 0.5, {
            duration: 100,
          }),
          withTiming(0, {
            duration: 150,
          }),
        ),
      );
    }
    toggleUpvote(!upvoted, {
      onError: (error) => Alert.alert("Vote Failed", String(error)),
    });
  };

  const colors = useColorVariables();
  const Icon = self ? AsteriskIcon : ArrowUpIcon;

  return (
    <Touchable
      hitSlop={hitSlop}
      activeOpacity={0.75}
      disabled={!votable}
      onPress={handleVote}
      ios_haptics={!upvoted ? Haptics.ImpactFeedbackStyle.Heavy : undefined}
      className="flex-row items-center gap-0.5">
      <Animated.View style={bumpStyle}>
        <Icon
          size={size}
          strokeWidth={permanent || self ? 2.5 : 2}
          color={upvoted || self ? colors.accent : colors.secondaryOnSurface}
        />
      </Animated.View>
      {item.type !== "comment" && (
        <Text
          className={cn(
            "font-medium tabular-nums",
            compact ? "text-sm" : "text-base",
            upvoted || self ? "text-accent" : "text-on-surface-secondary",
            permanent || self ? "font-bold" : "font-medium",
          )}>
          {compact ? points.humanize() : points}
        </Text>
      )}
    </Touchable>
  );
}

export default UpvoteButton;
