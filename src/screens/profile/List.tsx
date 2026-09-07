import React, { useImperativeHandle, useRef } from "react";
import Animated, {
  useAnimatedReaction,
  useAnimatedScrollHandler,
  useSharedValue,
  type SharedValue,
} from "react-native-reanimated";
import { runOnJS } from "react-native-worklets";
import { type FlashListRef } from "@shopify/flash-list";

import { useProfileListItemsQuery, useSubmissionsQuery } from "~/client/hooks";
import { Tag, type Item, type Profile, type ProfileList } from "~/client/models";
import { ItemList, Pager } from "~/components";
import { useOptionalAtomValue } from "~/utils";

import { type PagerCardHeaderHandle } from "./PagerCardHeader";
import { TabList } from "./tablist";

export type ListHandle = {
  offsetY: SharedValue<number>;
  getFlashListRef: () => FlashListRef<Item>;
};

const AnimatedItemList = Animated.createAnimatedComponent(ItemList);

const List = React.memo(function List({
  ref: $list,
  $header,
  tablist,
  tag,
  profile,
  active,
}: {
  ref: React.Ref<ListHandle>;
  $header: React.RefObject<PagerCardHeaderHandle | null>;
  tablist: TabList;
  tag: Tag;
  profile: Profile;
  active: boolean;
}) {
  const querySubmissions = useSubmissionsQuery(
    { tag, username: profile.id },
    active && tablist === TabList.Submissions,
  );
  const queryProfileList = useProfileListItemsQuery(
    { list: tablist as ProfileList, tag, username: profile.id },
    active && tablist !== TabList.Submissions,
  );

  const { data: items = [], ...query } =
    tablist === TabList.Submissions ? querySubmissions : queryProfileList;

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
      extraItemProps={tag === Tag.Comments ? () => ({ hideLink: true }) : undefined}
    />
  );
});

export default List;
