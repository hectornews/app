import { useEffect, useRef } from "react";
import { useIsFocused } from "@react-navigation/native";

import { useItemQuery } from "~/client/hooks";
import { isItemStory, Item, Story, type Comment } from "~/client/models";
import { QueryState } from "~/components";
import { useToggleReadMutation } from "~/store/repository";
import { useSetNavigationOptions } from "~/utils";

import Header, { type HeaderHandle } from "./Header";
import PostCard from "./PostCard";
import ThreadList, { type ThreadListRef } from "./ThreadList";

export default function ItemScreen({
  id,
  feed,
  index,
}: {
  id: number;
  feed?: string;
  index?: number;
}) {
  const isFocused = useIsFocused();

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

  const $header = useRef<HeaderHandle>(null);
  const $list = useRef<ThreadListRef>(null);

  useEffect(() => {
    if (isFocused && queryStory.isSuccess) {
      toggleRead(true);
    }
  }, [isFocused, queryStory.isSuccess, toggleRead]);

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
    <ThreadList ref={$list} $header={$header} story={story} comment={comment} Header={PostCard} />
  );
}
