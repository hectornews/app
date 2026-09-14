import { useEffect, useRef } from "react";
import { Alert, Text, TextInput } from "react-native";
import Animated, { SlideInDown, SlideOutDown } from "react-native-reanimated";
import { useFocusEffect, useNavigation, usePreventRemove } from "@react-navigation/native";
import { useAtomValue } from "jotai";

import { useItemQuery } from "~/client/hooks";
import { isItemStory, Item, Story, type Comment } from "~/client/models";
import { QueryState, Touchable } from "~/components";
import type { RootStackScreenProps } from "~/navigation";
import { $comment } from "~/store";
import { useUser } from "~/store/auth";
import { useToggleReadMutation } from "~/store/repository";
import {
  useColorVariables,
  useCurrentTime,
  useOptionalAtomValue,
  useSetNavigationOptions,
} from "~/utils";

import Header, { type HeaderHandle } from "./Header";
import PostCard from "./PostCard";
import ThreadList, { type ThreadListRef } from "./ThreadList";

const COMMENTING_PERIOD = 1_209_600_000; // 2 weeks in milliseconds

export default function ItemScreen({ route, navigation }: RootStackScreenProps<"Item">) {
  const { id, feed, index, scope, referer } = route.params; // item `id` can be either of a story or a comment
  if (scope && referer) throw new Error("cannot specify both scope and referer");

  const user = useUser();
  const now = useCurrentTime();

  const queryItem = useItemQuery(Item, Number(id));
  const { data: item } = queryItem;

  const comment = item?.type === "comment" ? (item satisfies Comment) : undefined;
  const sid = item?.type === "comment" ? item.story_id : item?.id;

  const queryStory = useItemQuery(Story, sid);
  const { data: _story } = queryStory;

  const story = _story
    ? (_story as Exclude<Story, { type: "job" }>)
    : isItemStory(item)
      ? (item as Exclude<Story, { type: "job" }>)
      : undefined;

  const { mutate: toggleRead } = useToggleReadMutation(Number(sid));

  const { text } = useOptionalAtomValue(story ? $comment(story.id) : undefined, { text: "" });

  const commentable =
    !!user && !!story && now - new Date(story.created_at).getTime() < COMMENTING_PERIOD;

  const $header = useRef<HeaderHandle>(null);
  const $list = useRef<ThreadListRef>(null);

  // enable scoped view if navigating to a comment item
  useEffect(() => {
    if (item && comment) {
      navigation.setParams({
        id: sid!,
        scope: {
          root: comment,
          viewmode: "comment thread",
        },
      });
    }
  }, [navigation, item, comment, sid]);

  useFocusEffect(() => {
    if (queryStory.isSuccess) {
      toggleRead(true);
    }
  });

  usePreventRemove(!!text.trim(), ({ data }) => {
    Alert.alert(
      "Discard Comment?",
      "Your drafted comment will be lost if you dismiss this screen.",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Discard",
          style: "destructive",
          onPress: () => {
            navigation.dispatch(data.action);
            if (story) $comment.remove(story.id);
          },
        },
      ],
    );
  });

  useSetNavigationOptions({
    header: () => <Header ref={$header} $list={$list} story={story} feed={feed} index={index} />,
  });

  if (!story) {
    return (
      <QueryState
        query={{
          isError: queryItem.isError || queryStory.isError,
          isPending: queryItem.isPending || queryStory.isPending,
          isSuccess: queryItem.isSuccess && queryStory.isSuccess,
          refetch: () => Promise.all([queryItem.refetch(), queryStory.refetch()]),
        }}
      />
    );
  }
  return (
    <>
      <ThreadList
        ref={$list}
        $header={$header}
        story={story}
        scope={scope}
        referer={referer}
        commentable={commentable}
        Header={PostCard}
      />
      {commentable && (
        <Animated.View
          entering={SlideInDown.duration(500)}
          exiting={SlideOutDown.duration(500)}
          className={cn(
            "absolute inset-x-0 bottom-0",
            "pb-safe-offset-3 bg-surface-primary px-4 pt-3",
          )}>
          <CommentSheetTrigger story={story} />
        </Animated.View>
      )}
    </>
  );
}

const CommentSheetTrigger = ({ story }: { story: Story }) => {
  const navigation = useNavigation<RootStackScreenProps<"Item">["navigation"]>();
  const { text } = useAtomValue($comment(story.id));
  const colors = useColorVariables();
  return (
    <Touchable
      activeScale={0.95}
      defaultScale={1}
      onPress={() => navigation.navigate("Comment", { story })}>
      <TextInput
        readOnly={true}
        editable={false}
        numberOfLines={1}
        lineBreakModeIOS="char"
        lineBreakStrategyIOS="none"
        placeholder="Add a comment..."
        placeholderTextColor={colors.ghostOnSurface}
        className="text-on-surface-primary bg-surface-secondary h-8 rounded-lg px-2.5 text-base/0">
        {text && <Text className="text-accent/90 font-medium">Draft: </Text>}
        {text}
      </TextInput>
    </Touchable>
  );
};
