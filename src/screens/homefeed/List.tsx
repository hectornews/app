import { useMemo } from "react";
import { Platform } from "react-native";
import Animated, { type ScrollHandlerProcessed } from "react-native-reanimated";
import { type FlashListRef } from "@shopify/flash-list";

import { useFeedItemsQuery } from "~/client/hooks";
import type { Item, Story } from "~/client/models";
import { ItemList } from "~/components";
import { useReads } from "~/store/list";

import { type Feed } from "./feeds";
import { Filter } from "./filter";
import { HEIGHT as HEADER_HEIGHT } from "./Header";

const AnimatedItemList = Animated.createAnimatedComponent(ItemList);

export default function List({
  ref,
  feed,
  filter,
  active,
  onAnimatedScroll,
}: {
  ref: React.Ref<FlashListRef<Story>>;
  feed: Feed;
  filter: Filter;
  active: boolean;
  onAnimatedScroll?: ScrollHandlerProcessed;
}) {
  const [reads] = useReads();

  const { queryFeed, queryItems } = useFeedItemsQuery(active ? feed : undefined);

  const stories = useMemo(() => queryItems.data?.pages.flat() ?? [], [queryItems.data]);

  return (
    <AnimatedItemList
      ref={ref as React.Ref<FlashListRef<Item>>}
      items={stories}
      infiniteQuery={queryItems}
      dependentQueries={[queryFeed]}
      extraItemProps={(_item, index) => ({
        index, // show index
        feed, // include feed
      })}
      renderItemPredicate={(item) =>
        filter === Filter.All || (filter === Filter.Unread && !reads.includes(item.id))
      }
      onScroll={onAnimatedScroll}
      contentInset={{ top: Platform.select({ ios: HEADER_HEIGHT }) }}
      initialScrollIndex={0}
      // iOS: ensure scroll position starts below header
      initialScrollIndexParams={{ viewOffset: Platform.select({ ios: -HEADER_HEIGHT }) }}
      onEndReachedThreshold={1}
    />
  );
}
