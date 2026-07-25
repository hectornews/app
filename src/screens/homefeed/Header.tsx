import { memo } from "react";
import { View } from "react-native";
import Animated, { interpolate, useAnimatedStyle } from "react-native-reanimated";
import { useTheme } from "@react-navigation/native";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import { CheckIcon, MenuIcon } from "lucide-react-native";

import { Menu, TabHeader, Touchable } from "~/components";
import { useDrawer } from "~/components/Drawer";
import Pager, { type PagerHandle } from "~/components/Pager";
import { useColorVariables } from "~/utils";
import { FEED_TITLES, type Feed } from "~/utils/feeds";
import { Filter, FILTER_ICONS } from "~/utils/filter";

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
            <View className="absolute inset-0 flex items-center justify-center">
              <Image source={require("@/mascot.png")} style={{ width: 24, height: 24 }} />
            </View>
            <FilterMenu value={filter} onChange={onFilterChange} />
          </View>
        </View>
        <MemoizedPagerHeader
          ref={pager}
          labels={FEED_TITLES}
          value={feed}
          onValueChange={onFeedChange}
        />
      </Animated.View>
    </View>
  );
}

const FilterMenu = ({ value, onChange }: { value: Filter; onChange: (filter: Filter) => void }) => {
  const colors = useColorVariables();
  const Icon = FILTER_ICONS[value];
  return (
    <Menu>
      <Menu.Trigger>
        <Touchable
          defaultUnderlayOpacity={0}
          activeUnderlayOpacity={1}
          underlayColor={colors.tertiarySurface}
          className="size-8.5 items-center justify-center rounded-lg"
          haptics={Haptics.ImpactFeedbackStyle.Soft}>
          <Icon size={22} color={colors.secondaryOnSurface} />
        </Touchable>
      </Menu.Trigger>
      <Menu.Modal>
        {Object.values(Filter).map((filter) => (
          <Menu.Item
            key={filter}
            label={filter.titlecase()}
            Icon={filter === value ? CheckIcon : undefined}
            onPress={() => onChange(filter)}
          />
        ))}
      </Menu.Modal>
    </Menu>
  );
};
