import React, { useCallback, useImperativeHandle, useMemo, useRef } from "react";
import { Platform } from "react-native";
import Animated, {
  useAnimatedScrollHandler,
  useSharedValue,
  type SharedValue,
} from "react-native-reanimated";
import { type FlashListRef } from "@shopify/flash-list";

import { useFeedItemsQuery } from "~/client/hooks";
import type { Item, Story } from "~/client/models";
import { ItemList } from "~/components";
import { useGetReadsQuery } from "~/store/repository";
import { type Feed } from "~/utils/feeds";
import { Filter } from "~/utils/filter";

import Header from "./Header";

export type ListHandle = {
  offsetY: SharedValue<number>;
  lastEndDrag: SharedValue<number>;
  getFlashListRef: () => FlashListRef<Story>;
};

const AnimatedItemList = Animated.createAnimatedComponent(ItemList<Story>);

const List = React.memo(function List({
  ref: $list,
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

  const ref = useRef<FlashListRef<Story>>(null);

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
  const lastEndDrag = useSharedValue(0);

  useImperativeHandle($list, () => ({
    offsetY,
    lastEndDrag,
    getFlashListRef: () => ref.current!,
  }));

  const handleAnimatedListScroll = useAnimatedScrollHandler({
    onScroll: (event) => {
      if (query.isPending) return;
      const value = event.contentOffset.y;
      if (Platform.OS === "android") offsetY.set(value);
      if (Platform.OS === "ios") offsetY.set(value + HEIGHT);
    },
    onEndDrag: () => {
      if (query.isPending) return;
      lastEndDrag.set(performance.now());
    },
  });

  return (
    <AnimatedItemList
      ref={ref}
      query={query}
      items={filteredItems}
      extraItemProps={getExtraItemProps}
      onScroll={handleAnimatedListScroll}
      initialScrollIndexParams={{ viewOffset: -Header.HEIGHT }} // ensure scroll position starts below header
      progressViewOffset={Header.HEIGHT} // android only
      {...Platform.select({
        ios: { contentInset: { top: Header.HEIGHT } },
        android: { contentContainerStyle: { paddingTop: Header.HEIGHT } },
      })}
    />
  );
});

export default List;
