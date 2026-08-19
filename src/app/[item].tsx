import { useEffect, useRef, useState } from "react";
import { useIsFocused } from "@react-navigation/native";
import { type FlashListRef } from "@shopify/flash-list";

import { useItemQuery } from "~/client/hooks";
import { isItemStory, Item, Story, type Comment } from "~/client/models";
import { QueryState } from "~/components";
import type { RootStackScreenProps } from "~/navigation";
import { Header, PostCard, ThreadList } from "~/screens/item";
import { useToggleReadMutation } from "~/store/repository";
import { useSetNavigationOptions } from "~/utils";

export default function ItemScreen({ route }: RootStackScreenProps<"Item">) {
  const { id } = route.params; // item `id` can be either of a story or a comment

  const isFocused = useIsFocused();

  const queryItem = useItemQuery(Item, Number(id));
  const { data: item } = queryItem;

  const comment = item?.type === "comment" ? (item satisfies Comment) : undefined;
  const sid = item?.type === "comment" ? item.story_id : item?.id;

  const queryStory = useItemQuery(Story, sid);
  const { data: _story } = queryStory;

  const story = _story ? _story : isItemStory(item) ? item : undefined;

  const { mutate: toggleRead } = useToggleReadMutation(Number(sid));

  const $list = useRef<FlashListRef<Comment>>(null);
  const [shouldShowBanner, setShouldShowBanner] = useState(false);

  useEffect(() => {
    if (isFocused && queryStory.isSuccess) {
      toggleRead(true);
    }
  }, [isFocused, queryStory.isSuccess, toggleRead]);

  useSetNavigationOptions({
    header: () => (
      <Header
        story={story}
        shouldShowBanner={shouldShowBanner}
        onBannerPress={() => $list.current?.scrollToTop({ animated: true })}
      />
    ),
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
    <ThreadList
      ref={$list}
      story={story}
      comment={comment}
      onScrollPastHeader={setShouldShowBanner}
      Header={PostCard}
    />
  );
}
