import { memo, useImperativeHandle, useRef } from "react";
import Animated, {
  clamp,
  useAnimatedReaction,
  useAnimatedScrollHandler,
  useSharedValue,
  type SharedValue,
} from "react-native-reanimated";
import { runOnJS } from "react-native-worklets";
import { type FlashListRef } from "@shopify/flash-list";

import { useSubmissionsQuery } from "~/client/hooks";
import { Tag, type Item, type Profile } from "~/client/models";
import { ItemList, Pager } from "~/components";
import { useCapturedRefValue, useOptionalAtomValue } from "~/utils";

import { type PagerCardHeaderHandle } from "./PagerCardHeader";

export type ListHandle = {
  offsetY: SharedValue<number>;
  getFlashListRef: () => FlashListRef<Item>;
};

const AnimatedItemList = Animated.createAnimatedComponent(ItemList<Item>);

const List = memo(function List({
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
  const query = useSubmissionsQuery(tag, profile.id);
  const { data: items = [] } = query;

  const ref = useRef<FlashListRef<Item>>(null);

  const header = useCapturedRefValue($header);

  const headerCardHeight = useOptionalAtomValue(header?.$cardHeight, 0);
  const headerHeight = headerCardHeight + Pager.Header.HEIGHT;

  const offsetY = useSharedValue(0);

  const handleAnimatedScroll = useAnimatedScrollHandler({
    onScroll: (event) => {
      const current = Math.max(event.contentOffset.y, -headerHeight); // ignore bounces on iOS
      const diff = current - offsetY.get(); // diff > 0 means scrolling down
      if (active && header && (diff > 0 || current + headerHeight < headerCardHeight)) {
        header.deltaY.set(clamp(header.deltaY.get() + diff, 0, headerCardHeight));
      }
      offsetY.set(current);
    },
  });

  const syncListScroll = (current: number, previous: number | null) => {
    if (current === previous) return; // do nothing when pager switches
    const offset = current - headerHeight;
    ref.current?.scrollToOffset({ offset, animated: false });
  };

  useAnimatedReaction(
    () => header?.deltaY.get(),
    (current, previous) => {
      if (!active && current && previous) {
        runOnJS(syncListScroll)(current, previous);
      }
    },
  );

  useImperativeHandle($list, () => ({
    offsetY,
    getFlashListRef: () => ref.current!,
  }));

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
