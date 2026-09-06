import React, { useImperativeHandle, useRef } from "react";
import Animated, {
  useAnimatedReaction,
  useAnimatedScrollHandler,
  useSharedValue,
  type SharedValue,
} from "react-native-reanimated";
import { runOnJS } from "react-native-worklets";
import { type FlashListRef } from "@shopify/flash-list";

import { useSubmissionsQuery } from "~/client/hooks";
import type { Item, Profile, Tag } from "~/client/models";
import { ItemList, Pager } from "~/components";
import { useOptionalAtomValue } from "~/utils";

import { type PagerCardHeaderHandle } from "./PagerCardHeader";

export type ListHandle = {
  offsetY: SharedValue<number>;
  getFlashListRef: () => FlashListRef<Item>;
};

const AnimatedItemList = Animated.createAnimatedComponent(ItemList);

const List = React.memo(function List({
  ref: $list,
  $header,
  tag,
  profile,
  active,
}: {
  ref: React.Ref<ListHandle>;
  $header: React.RefObject<PagerCardHeaderHandle | null>;
  tag: Tag;
  profile: Profile;
  active: boolean;
}) {
  const query = useSubmissionsQuery({ tag, username: profile.id }, active);
  const { data: items = [] } = query;

  const ref = useRef<FlashListRef<Item>>(null);
  const header = $header.current;

  const headerCardHeight = useOptionalAtomValue(header?.$cardHeight, 0);
  const headerHeight = headerCardHeight + Pager.Header.HEIGHT;

  const offsetY = useSharedValue(0);

  useImperativeHandle($list, () => ({
    offsetY,
    getFlashListRef: () => ref.current!,
  }));

  const handleAnimatedScroll = useAnimatedScrollHandler({
    onScroll: (event) =>
      // ignore bounces on iOS
      offsetY.set(Math.max(event.contentOffset.y, -headerHeight)),
  });

  const syncListScroll = (current: number) => {
    const offset = current - headerHeight;
    ref.current?.scrollToOffset({ offset, animated: false });
  };

  useAnimatedReaction(
    () => header?.deltaY.get(),
    (current, previous) => {
      if (!active && current && previous) {
        if (current !== previous) {
          runOnJS(syncListScroll)(current);
        }
      }
    },
  );

  return (
    <AnimatedItemList
      ref={ref}
      query={query}
      items={items}
      onScroll={handleAnimatedScroll}
      contentInset={{ top: headerHeight }}
      initialScrollIndexParams={{ viewOffset: -headerHeight }}
    />
  );
});

export default List;
