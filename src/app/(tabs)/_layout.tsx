import Animated from "react-native-reanimated";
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

import PressableScale from "~/components/PressableScale";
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
      className="border-t-hairline flex-row shadow-lg"
      style={{
        borderColor: theme.colors.border,
        backgroundColor: theme.colors.card,
      }}>
      {state.routes.map((route, index) => {
        const focused = state.index === index;
        return (
          <TabButton
            key={route.key}
            Icon={TABS[index].Icon}
            focused={focused}
            onPress={() => {
              const event = navigation.emit({
                type: "tabPress",
                target: route.key,
                canPreventDefault: true,
              });
              if (!focused && !event.defaultPrevented) navigation.navigate(route.name);
              if (focused) Emitter.emit(EventType.TabPress, route.name);
            }}
          />
        );
      })}
    </Animated.View>
  );
};

const TabButton = ({
  Icon,
  focused,
  onPress,
}: {
  Icon: LucideIcon;
  focused: boolean;
  onPress: () => void;
}) => {
  const theme = useTheme();
  return (
    <PressableScale
      onPress={onPress}
      className="pb-safe-or-3 grow items-center justify-center pt-3 text-center">
      <Icon
        size={26}
        strokeWidth={2.25}
        color={focused ? theme.colors.primary : theme.colors.text}
      />
    </PressableScale>
  );
};
