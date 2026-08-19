import React, { useImperativeHandle } from "react";
import { View } from "react-native";
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  type SharedValue,
} from "react-native-reanimated";
import { useTheme } from "@react-navigation/native";
import { Image } from "expo-image";

import { FilterMenu, TabHeader } from "~/components";
import Pager, { type PagerHandle } from "~/components/Pager";
import { FEED_TITLES, type Feed } from "~/utils/feeds";
import { type Filter } from "~/utils/filter";

Header.HEIGHT = TabHeader.HEIGHT + Pager.Header.HEIGHT;

const MemoizedPagerHeader = React.memo<typeof Pager.Header<Feed>>(Pager.Header);

export type HeaderHandle = {
  deltaY: SharedValue<number>;
};

export default function Header({
  ref: $header,
  $pager,
  feed,
  filter,
  onFeedChange,
  onFilterChange,
}: {
  ref: React.Ref<HeaderHandle>;
  $pager: React.RefObject<PagerHandle | null>;
  feed: Feed;
  filter: Filter;
  onFeedChange: (feed: Feed, index: number) => void;
  onFilterChange: (filter: Filter) => void;
}) {
  const HEIGHT = Header.HEIGHT; // captured to be used in callback worklets

  const theme = useTheme();

  const deltaY = useSharedValue(-Infinity);

  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: -deltaY.get() }],
    opacity: interpolate(deltaY.get(), [0, HEIGHT], [1, 0]),
  }));

  useImperativeHandle($header, () => ({
    deltaY,
  }));

  return (
    <View className="pt-safe z-50 w-full" style={{ backgroundColor: theme.colors.card }}>
      <Animated.View
        className="top-safe border-b-hairline absolute w-full px-4"
        style={[{ borderColor: theme.colors.border, backgroundColor: theme.colors.card }, style]}>
        <View style={{ height: TabHeader.HEIGHT }}>
          <View className="grow flex-row items-center justify-between">
            <TabHeader.DrawerButton />
            <View className="absolute inset-0 items-center justify-center">
              <Image source={require("@/mascot.png")} style={{ width: 24, height: 24 }} />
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
