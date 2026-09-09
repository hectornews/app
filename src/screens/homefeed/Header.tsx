import React, { useImperativeHandle } from "react";
import { View } from "react-native";
import Animated, {
  clamp,
  interpolate,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { useTheme } from "@react-navigation/native";

import { FilterMenu, TabHeader } from "~/components";
import Pager, { type PagerHandle } from "~/components/Pager";
import { FEED_TITLES, type Feed } from "~/utils/feeds";
import { type Filter } from "~/utils/filter";

import { type ListHandle } from "./List";

Header.HEIGHT = TabHeader.HEIGHT + Pager.Header.HEIGHT;

const MemoizedPagerHeader = React.memo<typeof Pager.Header<Feed>>(Pager.Header);

export type HeaderHandle = {
  deltaY: SharedValue<number>;
};

export default function Header({
  ref: $header,
  $pager,
  $lists,
  feed,
  filter,
  onFeedChange,
  onFilterChange,
}: {
  ref: React.Ref<HeaderHandle>;
  $pager: React.RefObject<PagerHandle | null>;
  $lists: React.RefObject<Record<Feed, ListHandle | null>>;
  feed: Feed;
  filter: Filter;
  onFeedChange: (index: number, feed: Feed) => void;
  onFilterChange: (filter: Filter) => void;
}) {
  const HEIGHT = Header.HEIGHT; // captured to be used in callback worklets

  const theme = useTheme();

  const pager = $pager.current;
  const list = $lists.current[feed];

  const deltaY = useSharedValue(0);

  useImperativeHandle($header, () => ({
    deltaY,
  }));

  useAnimatedReaction(
    () => ({ feed, offsetY: list?.offsetY.get() ?? 0 }),
    (current, previous) => {
      if (previous?.feed !== current.feed) return;
      const diff = current.offsetY - previous.offsetY;
      deltaY.set(current.offsetY <= 0 ? 0 : clamp(deltaY.get() + diff, 0, HEIGHT));
    },
  );

  // snap header to be either fully visible or not at all
  useAnimatedReaction(
    () => list?.lastEndDrag.get() ?? 0,
    (current, previous) => {
      if (current === previous) return;
      if ((list?.offsetY.get() ?? 0) <= HEIGHT) {
        deltaY.set(withTiming(0, { duration: 200 }));
      } else {
        const hide = (deltaY.get() ?? 0) >= HEIGHT / 2;
        deltaY.set(withTiming(hide ? HEIGHT : 0, { duration: 200 }));
      }
    },
  );

  // immediately show header when switching feeds
  useAnimatedReaction(
    () => pager?.offsetX.get(),
    () => {
      if ((deltaY.get() ?? 0) > 0) {
        deltaY.set(withTiming(0, { duration: 200 }));
      }
    },
  );

  const headerStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -deltaY.get() }],
    opacity: interpolate(deltaY.get(), [0, HEIGHT], [1, 0]),
  }));

  const brandStyle = useAnimatedStyle(() => ({
    transform: [{ scale: interpolate(deltaY.get(), [0, HEIGHT], [1, 0.75]) }],
  }));

  return (
    <View className="pt-safe z-50 w-full" style={{ backgroundColor: theme.colors.card }}>
      <Animated.View
        className="border-b-hairline top-safe absolute w-full px-4"
        style={[
          {
            borderColor: theme.colors.border,
            backgroundColor: theme.colors.card,
          },
          headerStyle,
        ]}>
        <View style={{ height: TabHeader.HEIGHT }}>
          <View className="grow flex-row items-center justify-between">
            <TabHeader.DrawerButton />
            <View className="absolute inset-0 items-center justify-center">
              <Animated.Text
                className="text-accent font-display text-2xl/0 tracking-tight"
                style={brandStyle}>
                Hacker News
              </Animated.Text>
            </View>
            <FilterMenu value={filter} onValueChange={onFilterChange} />
          </View>
        </View>
        <MemoizedPagerHeader
          ref={$pager}
          labels={FEED_TITLES}
          value={feed}
          onValueChange={onFeedChange}
        />
      </Animated.View>
    </View>
  );
}
