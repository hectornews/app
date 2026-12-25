import { useEffect, useRef } from "react";
import { Alert, Platform, Pressable, Text, TextInput } from "react-native";
import Animated, { SlideInDown, SlideOutDown } from "react-native-reanimated";
import { useFocusEffect, useNavigation, usePreventRemove } from "@react-navigation/native";
import { useAtomValue } from "jotai";

import { isItemStory, Item, Story, type Comment } from "~/client/models";
import { QueryState, Touchable } from "~/components";
import type { RootStackScreenProps } from "~/navigation";
import { useItemQuery } from "~/query/client";
import { useToggleReadMutation } from "~/query/repository";
import { $comment } from "~/screens/item/utils";
import { useUser } from "~/store/auth";
import {
  COMMENTING_PERIOD,
  useColorVariables,
  useIsCurrentTimePast,
  useOptionalAtomValue,
  useSetNavigationOptions,
} from "~/utils";

import Header, { type HeaderHandle } from "./Header";
import PostCard from "./PostCard";
import ThreadList, { type ThreadListRef } from "./ThreadList";

export default function ItemScreen({ route, navigation }: RootStackScreenProps<"Item">) {
  const { id, feed, index, scope, referer } = route.params; // item `id` can be either of a story or a comment
  if (scope && referer) throw new Error("cannot specify both scope and referer");

  const user = useUser();

  const queryItem = useItemQuery(Item, id);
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

  const { mutate: toggleRead } = useToggleReadMutation(sid ?? 0);

  const { text } = useOptionalAtomValue(story ? $comment(story.id) : undefined, { text: "" });

  const closed = useIsCurrentTimePast(
    story ? new Date(story.created_at).getTime() + COMMENTING_PERIOD : null,
  );
  const commentable = !!user && !!story && !closed;

  const $header = useRef<HeaderHandle>(null);
  const $list = useRef<ThreadListRef>(null);

  // enable scoped view if navigating to a comment item
  useEffect(() => {
    if (item && comment) {
      navigation.setParams({
        id: sid!,
        scope: {
          root: { id: comment.id },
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
        // `queryStory` is disabled and stays pending forever without `sid`
        query={{
          isError: queryItem.isError || queryStory.isError,
          isPending: queryItem.isPending || (!!sid && queryStory.isPending),
          isSuccess: queryItem.isSuccess && (!sid || queryStory.isSuccess),
          refetch: () => Promise.all([queryItem.refetch(), sid ? queryStory.refetch() : undefined]),
        }}
        emptyText="Item Unavailable"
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
          {...Platform.select({
            ios: {
              entering: SlideInDown.duration(500),
              exiting: SlideOutDown.duration(500),
            },
            // android: these animations cause weird offset positioning issues
          })}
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

  const handlePress = () =>
    navigation.navigate("Comment", { story: { id: story.id, title: story.title } });

  const Inner = (
    <TextInput
      readOnly={true}
      editable={false}
      numberOfLines={1}
      lineBreakModeIOS="char"
      lineBreakStrategyIOS="none"
      placeholder="Add a comment..."
      placeholderTextColor={colors.ghostOnSurface}
      className={cn(
        "text-on-surface-primary bg-surface-secondary android:text-sm ios:text-base/0 android:rounded-md ios:rounded-lg h-8 px-2.5",
        "android:pt-0 android:pb-0", // android: `py-0` would not work removing the default padding for some reason
      )}>
      {text && <Text className="text-accent/90 font-medium">Draft: </Text>}
      {text}
    </TextInput>
  );
  return Platform.select({
    ios: (
      <Touchable activeScale={0.95} defaultScale={1} onPress={handlePress}>
        {Inner}
      </Touchable>
    ),
    android: <Pressable onPress={handlePress}>{Inner}</Pressable>,
  });
};
