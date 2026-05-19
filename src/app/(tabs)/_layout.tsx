import { Platform, Pressable } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { createBottomTabNavigator, type BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { useTheme } from "@react-navigation/native";
import {
  BookmarkIcon,
  NewspaperIcon,
  PlusIcon,
  SearchIcon,
  UserIcon,
  type LucideIcon,
} from "lucide-react-native";

import { Emitter, EventType } from "~/event";
import type { TabsParamList } from "~/navigation.types";

import BookmarksScreen from "./bookmarks";
import CatalogScreen from "./catalog";
import HomeScreen from "./index";
import ProfileScreen from "./profile";
import SubmitScreen from "./submit";

const TABS = [
  { name: "Home", component: HomeScreen, Icon: NewspaperIcon },
  { name: "Catalog", component: CatalogScreen, Icon: SearchIcon },
  { name: "Submit", component: SubmitScreen, Icon: PlusIcon },
  { name: "Bookmarks", component: BookmarksScreen, Icon: BookmarkIcon },
  { name: "Profile", component: ProfileScreen, Icon: UserIcon },
] as const;

const Tab = createBottomTabNavigator<TabsParamList>();

export default function TabsNavigator() {
  return (
    <Tab.Navigator
      detachInactiveScreens={true}
      initialRouteName="Home"
      tabBar={(props) => <TabBar {...props} />}>
      {TABS.map(({ name, component }) => (
        <Tab.Screen key={name} name={name} getComponent={() => component} />
      ))}
    </Tab.Navigator>
  );
}

const TabBar = ({ state, navigation }: BottomTabBarProps) => {
  const theme = useTheme();
  return (
    <Animated.View
      className="border-outline border-t-hairline flex-row shadow-lg"
      style={{ backgroundColor: theme.colors.card }}>
      {state.routes.map((route, index) => {
        const isFocused = state.index === index;
        return (
          <TabButton
            key={route.key}
            Icon={TABS[index].Icon}
            isFocused={isFocused}
            onPress={() => {
              const event = navigation.emit({
                type: "tabPress",
                target: route.key,
                canPreventDefault: true,
              });
              if (!isFocused && !event.defaultPrevented) navigation.navigate(route.name);
              if (isFocused) Emitter.emit(EventType.TabPress, route.name);
            }}
          />
        );
      })}
    </Animated.View>
  );
};

const TabButton = ({
  Icon,
  isFocused,
  onPress,
}: {
  Icon: LucideIcon;
  isFocused: boolean;
  onPress: () => void;
}) => {
  const ANIMATION_DURATION = 100;
  const ANIMATION_SCALE = 0.9;

  const theme = useTheme();

  const scale = useSharedValue(1);
  const astyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));

  return (
    <Pressable
      className="pb-safe-or-3 grow items-center justify-center pt-3 text-center"
      onPress={onPress}
      onPressIn={() => scale.set(withTiming(ANIMATION_SCALE, { duration: ANIMATION_DURATION }))}
      onPressOut={() => scale.set(withTiming(1, { duration: ANIMATION_DURATION }))}>
      <Animated.View style={astyle}>
        <Icon
          size={Platform.select({ ios: 26, android: 24 })}
          color={isFocused ? theme.colors.primary : theme.colors.text}
          strokeWidth={2.25}
        />
      </Animated.View>
    </Pressable>
  );
};
