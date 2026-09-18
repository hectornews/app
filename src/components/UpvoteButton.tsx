import type React from "react";
import { Alert, Text, type Insets } from "react-native";
import * as Haptics from "expo-haptics";
import { ArrowUpIcon } from "lucide-react-native";

import { useToggleUpvoteMutation } from "~/client/hooks";
import type { Comment, Story } from "~/client/models";
import { useUser } from "~/store/auth";
import { useGetUpvotesQuery } from "~/store/repository";
import { useColorVariables, useCurrentTime } from "~/utils";

import { Touchable } from "./primitives";

const VOTE_GRACE_PERIOD = 60 * 60 * 1000; // 1 hour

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
  const now = useCurrentTime();

  const { data: upvoted = null, ...queryUpvote } = useGetUpvotesQuery(item.id);
  const { mutate: toggleUpvote } = useToggleUpvoteMutation(item.id);
  const permanent =
    upvoted && typeof upvoted !== "boolean" // value is boolean during optimistic update
      ? now - (upvoted?.timestamp ?? 0) > VOTE_GRACE_PERIOD
      : false;
  const votable = !!user && queryUpvote.isSuccess && (!upvoted || !permanent);

  const points = item.type !== "comment" ? item.points + Number(upvoted ? !permanent : 0) : -1;

  const handleVote = () => {
    toggleUpvote(!upvoted, {
      onError: (error) => Alert.alert("Vote Failed", String(error)),
    });
  };

  const colors = useColorVariables();

  return (
    <Touchable
      hitSlop={hitSlop}
      activeOpacity={0.75}
      disabled={!votable}
      onPress={handleVote}
      ios_haptics={!upvoted ? Haptics.ImpactFeedbackStyle.Heavy : undefined}
      className={cn("flex-row items-center", compact ? "gap-1" : "gap-1.5")}>
      <ArrowUpIcon
        size={size}
        strokeWidth={permanent ? 2.5 : 2}
        color={upvoted ? colors.accent : colors.secondaryOnSurface}
      />
      {item.type !== "comment" && (
        <Text
          className={cn(
            "font-medium",
            compact ? "text-sm" : "text-base",
            upvoted ? "text-accent" : "text-on-surface-secondary",
            permanent ? "font-bold" : "font-medium",
          )}>
          {compact ? points.humanize() : points}
        </Text>
      )}
    </Touchable>
  );
}

export default UpvoteButton;
