import { useMemo } from "react";
import Animated, { type ScrollHandlerProcessed } from "react-native-reanimated";
import { type FlashListRef } from "@shopify/flash-list";

import { useFeedItemsQuery, type Item, type Story } from "~/client";
import { ItemList } from "~/components";
import { useReads } from "~/store";
import { type Feed } from "~/utils/feeds";
import { Filter } from "~/utils/filter";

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

  const items = useMemo(() => queryItems.data?.pages.flat() ?? [], [queryItems.data]);

  return (
    <AnimatedItemList
      ref={ref as React.Ref<FlashListRef<Item>>}
      items={items}
      infiniteQuery={queryItems}
      dependentQueries={[queryFeed]}
      extraItemProps={(_item, index) => ({
        index, // show index
        feed, // include feed
      })}
      renderItemPredicate={
        filter === Filter.Unread ? (item) => !reads.includes(item.id) : undefined
      }
      onScroll={onAnimatedScroll}
      contentInset={{ top: HEADER_HEIGHT }}
      initialScrollIndex={0}
      initialScrollIndexParams={{ viewOffset: -HEADER_HEIGHT }} // ensure scroll position starts below header
      onEndReachedThreshold={1}
    />
  );
}
