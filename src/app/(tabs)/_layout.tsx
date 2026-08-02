import { View } from "react-native";
import { createBottomTabNavigator, type BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { useTheme } from "@react-navigation/native";
import {
  BookmarkIcon,
  NewspaperIcon,
  SearchIcon,
  UserIcon,
  type LucideIcon,
} from "lucide-react-native";

import { Touchable } from "~/components";
import { Emitter, EventType } from "~/event";
import type { TabsParamList } from "~/navigation";

import BookmarksScreen from "./bookmarks";
import CatalogScreen from "./catalog";
import HomeScreen from "./index";
import ProfileScreen from "./profile";

const TABS = [
  { name: "Home", component: HomeScreen, Icon: NewspaperIcon },
  { name: "Catalog", component: CatalogScreen, Icon: SearchIcon },
  // { name: "Submit", component: SubmitScreen, Icon: PlusIcon },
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

TabBar.HEIGHT = 78;

function TabBar({ state, navigation }: BottomTabBarProps) {
  const theme = useTheme();
  return (
    <View
      className="border-t-hairline pb-safe flex-row pt-2"
      style={{
        height: TabBar.HEIGHT,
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
            onLongPress={() => {
              navigation.emit({
                type: "tabLongPress",
                target: route.key,
              });
              if (!focused) navigation.navigate(route.name);
              Emitter.emit(EventType.TabLongPress, route.name);
              setTimeout(() => Emitter.emit(EventType.TabLongPress, route.name), 100);
            }}
          />
        );
      })}
    </View>
  );
}

const TabButton = ({
  Icon,
  focused,
  onPress,
  onLongPress,
}: {
  Icon: LucideIcon;
  focused: boolean;
  onPress: () => void;
  onLongPress: () => void;
}) => {
  const theme = useTheme();
  return (
    <Touchable
      activeScale={0.9}
      onPress={onPress}
      onLongPress={onLongPress}
      className="grow items-center justify-center text-center">
      <Icon
        size={26}
        strokeWidth={2.25}
        color={focused ? theme.colors.primary : theme.colors.text}
      />
    </Touchable>
  );
};
