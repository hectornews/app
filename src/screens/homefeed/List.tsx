import { memo, useCallback, useImperativeHandle, useMemo, useRef } from "react";
import Animated, {
  clamp,
  useAnimatedScrollHandler,
  useSharedValue,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { type FlashListRef } from "@shopify/flash-list";

import { useFeedItemsQuery } from "~/client/hooks";
import type { Item } from "~/client/models";
import { ItemList } from "~/components";
import { useGetReadsQuery } from "~/store/repository";
import { type Feed } from "~/utils/feeds";
import { Filter } from "~/utils/filter";

import Header from "./Header";

export type ListHandle = {
  deltaY: SharedValue<number>;
  offsetY: SharedValue<number>;
  getFlashListRef: () => FlashListRef<Item>;
};

const AnimatedItemList = Animated.createAnimatedComponent(ItemList);

const List = memo(function List({
  ref,
  feed,
  filter,
  active,
}: {
  ref: React.Ref<ListHandle>;
  feed: Feed;
  filter: Filter;
  active: boolean;
}) {
  const HEIGHT = Header.HEIGHT; // captured to be used in callback worklets

  const query = useFeedItemsQuery(active ? feed : undefined);
  const { data: allItems = [] } = query;

  const { data: reads } = useGetReadsQuery(allItems.map((item) => item.id));

  const filteredItems = useMemo(() => {
    if (filter !== Filter.Unread) return allItems;
    return allItems.filter((item) => !reads?.has(item.id));
  }, [allItems, filter, reads]);

  const indices = useMemo(
    () => new Map(allItems.map((item, index) => [item.id, index])),
    [allItems],
  );

  const getExtraItemProps = useCallback(
    (item: Item) => ({ index: indices.get(item.id), feed }),
    [feed, indices],
  );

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
      query={query}
      items={filteredItems}
      extraItemProps={getExtraItemProps}
      onScroll={handleAnimatedListScroll}
      contentInset={{ top: Header.HEIGHT }}
      initialScrollIndexParams={{ viewOffset: -Header.HEIGHT }} // ensure scroll position starts below header
    />
  );
});

export default List;
