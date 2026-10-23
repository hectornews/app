import React, { useImperativeHandle, useRef } from "react";
import { Platform } from "react-native";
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
import { TabList } from "./utils";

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

  const query = tablist === TabList.Submissions ? querySubmissions : queryProfileList;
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
    onScroll: (event) => {
      if (Platform.OS === "android") offsetY.set(event.contentOffset.y);
      // iOS: max to ignore bounces
      if (Platform.OS === "ios") offsetY.set(Math.max(event.contentOffset.y + headerHeight, 0));
    },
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
      extraItemProps={tag === Tag.Comments ? () => ({ hideLink: true }) : undefined}
      initialScrollIndexParams={{ viewOffset: -headerHeight }}
      progressViewOffset={headerHeight} // android only
      {...Platform.select({
        ios: { contentInset: { top: headerHeight } },
        android: { contentContainerStyle: { paddingTop: headerHeight } },
      })}
    />
  );
});

export default List;
