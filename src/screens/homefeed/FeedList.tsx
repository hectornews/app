import { memo, useImperativeHandle, useMemo, useRef } from "react";
import Animated, {
  clamp,
  useAnimatedScrollHandler,
  useSharedValue,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { type FlashListRef } from "@shopify/flash-list";

import { useFeedItemsQuery, type Item } from "~/client";
import { ItemList } from "~/components";
import { useReads } from "~/store";
import { type Feed } from "~/utils/feeds";
import { Filter } from "~/utils/filter";

import Header from "./Header";

export type FeedListHandle = {
  deltaY: SharedValue<number>;
  offsetY: SharedValue<number>;
  getFlashListRef: () => FlashListRef<Item>;
};

const AnimatedItemList = Animated.createAnimatedComponent(ItemList);

const FeedList = memo(function FeedList({
  ref,
  feed,
  filter,
  active,
}: {
  ref: React.Ref<FeedListHandle>;
  feed: Feed;
  filter: Filter;
  active: boolean;
}) {
  const HEIGHT = Header.HEIGHT; // captured to be used in callback worklets

  const [reads] = useReads();

  const { queryFeed, queryItems } = useFeedItemsQuery(active ? feed : undefined);

  const items = useMemo(() => queryItems.data?.pages.flat() ?? [], [queryItems.data]);

  const list = useRef<FlashListRef<Item>>(null);
  const offsetY = useSharedValue(0);
  const deltaY = useSharedValue(-Infinity);

  const handleAnimatedListScroll = useAnimatedScrollHandler({
    onScroll: (event) => {
      const current = event.contentOffset.y + HEIGHT;
      const diff = current - offsetY.get();
      deltaY.set(current <= 0 ? 0 : clamp(deltaY.get() + diff, 0, HEIGHT));
      offsetY.set(current);
    },
    // snap header to be either fully visible or not at all
    onEndDrag: (event) => {
      if (offsetY.get() <= HEIGHT) {
        deltaY.set(withTiming(0, { duration: 200 }));
      } else {
        const velocity = event.velocity?.y ?? 0;
        const hide = Math.abs(velocity) > 200 ? velocity > 0 : deltaY.get() >= HEIGHT / 2;
        deltaY.set(withTiming(hide ? HEIGHT : 0, { duration: 200 }));
      }
    },
  });

  useImperativeHandle(ref, () => ({
    offsetY,
    deltaY,
    getFlashListRef: () => list.current!,
  }));

  return (
    <AnimatedItemList
      ref={list}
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
      onScroll={handleAnimatedListScroll}
      contentInset={{ top: Header.HEIGHT }}
      initialScrollIndex={0}
      initialScrollIndexParams={{ viewOffset: -Header.HEIGHT }} // ensure scroll position starts below header
      onEndReachedThreshold={1}
    />
  );
});

export default FeedList;
