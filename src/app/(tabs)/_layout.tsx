import { useMemo } from "react";
import { View } from "react-native";
import { createBottomTabNavigator, type BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { useTheme } from "@react-navigation/native";
import {
  BookmarkIcon,
  HistoryIcon,
  NewspaperIcon,
  PlusIcon,
  SearchIcon,
  UserIcon,
  type LucideIcon,
} from "lucide-react-native";

import { Touchable } from "~/components";
import { Emitter, EventType } from "~/event";
import type { TabParamList } from "~/navigation";
import { useUser } from "~/store/auth";
import { PreferencesKey, usePreferences, type Preferences } from "~/store/preferences";

import CatalogScreen from "./catalog";
import HomeScreen from "./index";
import ListScreen from "./list";
import ProfileScreen from "./profile";

type TabConfig = {
  name: keyof TabParamList;
  component: React.ComponentType<any>;
  Icon: LucideIcon;
  initialParams?: Record<string, unknown>;
};

const TABS: (TabConfig | ((prefs: Preferences) => TabConfig))[] = [
  { name: "Home", component: HomeScreen, Icon: NewspaperIcon },
  { name: "Catalog", component: CatalogScreen, Icon: SearchIcon },
  (prefs) => ({
    name: "List",
    component: ListScreen,
    Icon: prefs[PreferencesKey.TabList] === "bookmarks" ? BookmarkIcon : HistoryIcon,
    initialParams: { tab: prefs[PreferencesKey.TabList] },
  }),
  { name: "Profile", component: ProfileScreen, Icon: UserIcon },
];

const Tabs = createBottomTabNavigator<TabParamList>();

export default function TabsLayout() {
  const [prefs] = usePreferences();
  const tabs: TabConfig[] = useMemo(
    () => TABS.map((tab) => (typeof tab === "function" ? tab(prefs) : tab)),
    [prefs],
  );
  return (
    <Tabs.Navigator
      initialRouteName="Home"
      detachInactiveScreens={true}
      tabBar={(props) => <TabBar tabs={tabs} {...props} />}>
      {tabs.map(({ name, component, initialParams }) => (
        <Tabs.Screen
          key={name}
          name={name}
          getComponent={() => component}
          initialParams={initialParams}
        />
      ))}
    </Tabs.Navigator>
  );
}

TabBar.HEIGHT = 78;

function TabBar({ tabs, state, navigation }: { tabs: TabConfig[] } & BottomTabBarProps) {
  const user = useUser();
  const theme = useTheme();
  return (
    <View
      className="border-t-hairline pb-safe flex-row pt-2"
      style={{
        height: TabBar.HEIGHT,
        borderColor: theme.colors.border,
        backgroundColor: theme.colors.card,
      }}>
      {state.routes.flatMap((route, index) => {
        const focused = state.index === index;
        const Button = (
          <TabButton
            key={route.key}
            Icon={tabs[index].Icon}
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
        return index === 2 && !!user
          ? [
              <TabButton
                key="submit"
                Icon={PlusIcon}
                focused={false}
                onPress={() => navigation.navigate("Submit")}
              />,
              Button,
            ]
          : [Button];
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
  onLongPress?: () => void;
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
