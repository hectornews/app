import { Pressable, Text, View } from "react-native";
import Animated, { interpolate, useAnimatedStyle, type SharedValue } from "react-native-reanimated";
import { useTheme } from "@react-navigation/native";
import * as Haptics from "expo-haptics";
import { CheckIcon, ChevronDown, MenuIcon } from "lucide-react-native";

import { Menu, PressableScale } from "~/components";
import { useDrawer } from "~/components/Drawer";
import { useColorVariables } from "~/utils";
import { FEED_TITLES, FEEDS, type Feed } from "~/utils/feeds";
import { Filter, FILTER_ICONS } from "~/utils/filter";

export const HEIGHT = 56;

export default function Header({
  feed,
  filter,
  delta,
  onFeedChange,
  onFilterChange,
}: {
  feed: Feed;
  filter: Filter;
  delta: SharedValue<number>;
  onFeedChange: (feed: Feed) => void;
  onFilterChange: (filter: Filter) => void;
}) {
  const drawer = useDrawer();

  const theme = useTheme();

  const colors = useColorVariables();

  const outerAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -delta.value }],
  }));
  const innerAnimatedStyle = useAnimatedStyle(() => ({
    opacity: interpolate(delta.value, [0, HEIGHT], [1, 0]),
  }));

  return (
    <View className="pt-safe z-50 w-full" style={{ backgroundColor: theme.colors.card }}>
      <Animated.View
        className="top-safe absolute w-full"
        style={[{ height: HEIGHT, backgroundColor: theme.colors.card }, outerAnimatedStyle]}>
        <Animated.View
          className="border-b-hairline h-full flex-row items-center justify-between px-4 py-2"
          style={[{ borderColor: theme.colors.border }, innerAnimatedStyle]}>
          <View className="flex-row items-center gap-2.5">
            <PressableScale hitSlop={8} onPress={() => drawer.open()}>
              <MenuIcon size={22} color={colors.secondaryOnSurface} />
            </PressableScale>
            <FeedTitleMenu value={feed} onChange={onFeedChange} />
          </View>
          <FilterMenu value={filter} onChange={onFilterChange} />
        </Animated.View>
      </Animated.View>
    </View>
  );
}

const FeedTitleMenu = ({ value, onChange }: { value: Feed; onChange: (feed: Feed) => void }) => {
  const colors = useColorVariables();
  return (
    <Menu>
      <Menu.Trigger>
        <View className="flex-row items-center gap-2">
          <Text
            className={cn(
              "text-on-surface-primary decoration-accent text-3xl font-bold underline",
              value === "top" && "font-display tracking-tight",
            )}>
            {value === "top" ? "Hacker News" : FEED_TITLES[value]}
          </Text>
          <ChevronDown size={18} color={colors.ghostOnSurface} />
        </View>
      </Menu.Trigger>
      <Menu.Modal>
        {FEEDS.map((feed) => (
          <Menu.Item
            key={feed}
            label={FEED_TITLES[feed]}
            Icon={value === feed ? CheckIcon : undefined}
            onPress={() => onChange(feed)}
          />
        ))}
      </Menu.Modal>
    </Menu>
  );
};

const FilterMenu = ({ value, onChange }: { value: Filter; onChange: (filter: Filter) => void }) => {
  const colors = useColorVariables();
  const Icon = FILTER_ICONS[value];
  return (
    <Menu>
      <Menu.Trigger asChild>
        <Pressable
          className="active:bg-surface-secondary size-8.5 items-center justify-center rounded-lg"
          onPress={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft)}>
          <Icon size={22} color={colors.secondaryOnSurface} />
        </Pressable>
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
