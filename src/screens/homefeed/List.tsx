import React, { useCallback, useImperativeHandle, useMemo, useRef } from "react";
import Animated, {
  clamp,
  useAnimatedScrollHandler,
  useSharedValue,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { type FlashListRef } from "@shopify/flash-list";

import { useFeedItemsQuery } from "~/client/hooks";
import type { Item, Story } from "~/client/models";
import { ItemList } from "~/components";
import { useGetReadsQuery } from "~/store/repository";
import { type Feed } from "~/utils/feeds";
import { Filter } from "~/utils/filter";

import Header, { type HeaderHandle } from "./Header";

export type ListHandle = {
  offsetY: SharedValue<number>;
  getFlashListRef: () => FlashListRef<Story>;
};

const AnimatedItemList = Animated.createAnimatedComponent(ItemList<Story>);

const List = React.memo(function List({
  ref: $list,
  $header,
  feed,
  filter,
  active,
}: {
  ref: React.Ref<ListHandle>;
  $header: React.RefObject<HeaderHandle | null>;
  feed: Feed;
  filter: Filter;
  active: boolean;
}) {
  const HEIGHT = Header.HEIGHT; // captured to be used in callback worklets

  const ref = useRef<FlashListRef<Story>>(null);
  const header = $header.current;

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

  const offsetY = useSharedValue(0);

  const handleAnimatedListScroll = useAnimatedScrollHandler({
    onScroll: (event) => {
      const current = event.contentOffset.y + HEIGHT;
      const diff = current - offsetY.get();
      header?.deltaY.set(current <= 0 ? 0 : clamp(header.deltaY.get() + diff, 0, HEIGHT));
      offsetY.set(current);
    },
    // snap header to be either fully visible or not at all
    onEndDrag: (event) => {
      if (offsetY.get() <= HEIGHT) {
        header?.deltaY.set(withTiming(0, { duration: 200 }));
      } else {
        const velocity = event.velocity?.y ?? 0;
        const hide =
          Math.abs(velocity) > 200 ? velocity > 0 : (header?.deltaY.get() ?? 0) >= HEIGHT / 2;
        header?.deltaY.set(withTiming(hide ? HEIGHT : 0, { duration: 200 }));
      }
    },
  });

  useImperativeHandle($list, () => ({
    offsetY,
    getFlashListRef: () => ref.current!,
  }));

  return (
    <AnimatedItemList
      ref={ref}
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
