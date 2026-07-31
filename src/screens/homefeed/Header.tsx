import { memo } from "react";
import { View } from "react-native";
import Animated, { interpolate, useAnimatedStyle } from "react-native-reanimated";
import { useTheme } from "@react-navigation/native";
import { Image } from "expo-image";
import { MenuIcon } from "lucide-react-native";

import { FilterMenu, TabHeader, Touchable } from "~/components";
import { useDrawer } from "~/components/Drawer";
import Pager, { type PagerHandle } from "~/components/Pager";
import { useColorVariables } from "~/utils";
import { FEED_TITLES, type Feed } from "~/utils/feeds";
import { type Filter } from "~/utils/filter";

import { type FeedListHandle } from "./FeedList";

Header.HEIGHT = TabHeader.HEIGHT + Pager.Header.HEIGHT;

const MemoizedPagerHeader = memo<typeof Pager.Header<Feed>>(Pager.Header);

export default function Header({
  feed,
  filter,
  pager,
  lists,
  onFeedChange,
  onFilterChange,
}: {
  feed: Feed;
  filter: Filter;
  pager: React.RefObject<PagerHandle | null>;
  lists: React.RefObject<Record<Feed, FeedListHandle | null>>;
  onFeedChange: (feed: Feed) => void;
  onFilterChange: (filter: Filter) => void;
}) {
  const HEIGHT = Header.HEIGHT; // captured to be used in callback worklets

  const drawer = useDrawer();
  const theme = useTheme();
  const colors = useColorVariables();

  const list = lists.current[feed]!;

  const astyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -list.deltaY.get() }],
    opacity: interpolate(list.deltaY.get(), [0, HEIGHT], [1, 0]),
  }));

  return (
    <View className="pt-safe z-50 w-full" style={{ backgroundColor: theme.colors.card }}>
      <Animated.View
        className="top-safe border-b-hairline absolute w-full px-4"
        style={[{ borderColor: theme.colors.border, backgroundColor: theme.colors.card }, astyle]}>
        <View style={{ height: TabHeader.HEIGHT }}>
          <View className="grow flex-row items-center justify-between">
            <Touchable hitSlop={8} activeScale={0.9} onPress={() => drawer.open()}>
              <MenuIcon size={22} color={colors.secondaryOnSurface} />
            </Touchable>
            <View className="absolute inset-0 items-center justify-center">
              <Image source={require("@/mascot.png")} style={{ width: 24, height: 24 }} />
            </View>
            <FilterMenu value={filter} onValueChange={onFilterChange} />
          </View>
        </View>
        <MemoizedPagerHeader ref={pager} labels={FEED_TITLES} onValueChange={onFeedChange} />
      </Animated.View>
    </View>
  );
}
