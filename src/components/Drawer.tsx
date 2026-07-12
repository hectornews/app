import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { Pressable, Text, useWindowDimensions, View } from "react-native";
import { Drawer as DrawerLayout } from "react-native-drawer-layout";
import { useNavigation } from "@react-navigation/native";
import * as Application from "expo-application";
import { useAtomValue } from "jotai";
import {
  ArrowUpCircleIcon,
  BookmarkIcon,
  HeartIcon,
  HistoryIcon,
  SearchIcon,
  SettingsIcon,
  UserCircleIcon,
} from "lucide-react-native";

import { isScreenTab, type RootStackScreenProps } from "~/navigation";
import { $user } from "~/store";
import { PRIVACY_POLICY_URL, useColorVariables, useCurrentRoute, useOpenLink } from "~/utils";
import { FEED_ICONS, FEED_TITLES, FEEDS, type Feed } from "~/utils/feeds";

type DrawerContext = {
  opened: boolean;
  open: () => void;
  close: () => void;
};
// eslint-disable-next-line @typescript-eslint/no-redeclare
const DrawerContext = createContext<DrawerContext | null>(null);

export const useDrawer = () => useContext(DrawerContext)!;

const WIDTH = 300;

const UNSWIPEABLE_ROUTES = ["Home", "Item", "Settings"];

export default function Drawer({ children }: { children: ReactNode }) {
  const dimensions = useWindowDimensions();
  const route = useCurrentRoute();

  const [opened, setOpened] = useState(false);

  const open = useCallback(() => setOpened(true), []);
  const close = useCallback(() => setOpened(false), []);

  return (
    <DrawerContext
      value={{
        opened,
        open,
        close,
      }}>
      <DrawerLayout
        open={opened}
        onOpen={() => setOpened(true)}
        onClose={() => setOpened(false)}
        swipeEnabled={!UNSWIPEABLE_ROUTES.includes(route.name)}
        swipeEdgeWidth={dimensions.width}
        swipeMinDistance={32}
        drawerType="slide"
        drawerStyle={{ width: Math.min(WIDTH, dimensions.width * 0.75) }}
        renderDrawerContent={() => <DrawerContent onNavigate={() => close()} />}>
        {children}
      </DrawerLayout>
    </DrawerContext>
  );
}

const DrawerContent = ({ onNavigate }: { onNavigate: () => void }) => {
  const user = useAtomValue($user);
  const openLink = useOpenLink();

  const navigation = useNavigation<RootStackScreenProps<"Tabs">["navigation"]>();
  const route = useCurrentRoute();
  const params = (route.params ?? {}) as { feed?: Feed };

  const colors = useColorVariables();

  return (
    <View className="bg-surface-primary py-safe-offset-4 flex-1 justify-between">
      <View className="gap-4">
        {/* <View className="w-full flex-row items-center justify-center gap-1.5 self-center px-6 pb-4">
          <StyledImage source={require("@/icon.png")} className="aspect-square size-6 rounded" />
          <Text className="font-display text-on-surface-primary text-xl tracking-wide">Hector</Text>
        </View> */}
        <View className="gap-2.5">
          <Text className="text-on-surface-ghost px-6 text-base font-bold tracking-tight">
            Feeds
          </Text>
          <View>
            {FEEDS.map((feed) => {
              const Icon = FEED_ICONS[feed];
              return (
                <Pressable
                  key={feed}
                  disabled={params.feed === feed}
                  onPress={() => {
                    onNavigate();
                    navigation.navigate("Tabs", { screen: "Home", params: { feed } });
                  }}
                  className="active:bg-surface-secondary flex-row items-center gap-3 px-6 py-2">
                  <Icon
                    size={22}
                    color={params.feed === feed ? colors.accent : colors.secondaryOnSurface}
                  />
                  <Text
                    className={cn(
                      "text-lg",
                      params.feed === feed
                        ? "text-accent font-bold"
                        : "text-on-surface-primary font-medium",
                    )}>
                    {FEED_TITLES[feed]}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
        <View className="h-hairline bg-outline mx-6" />
        <View>
          {(
            [
              { screen: "Catalog", Icon: SearchIcon, authed: undefined },
              { screen: "Bookmarks", Icon: BookmarkIcon, authed: undefined },
              { screen: "Upvotes", Icon: ArrowUpCircleIcon, authed: true },
              { screen: "Favorites", Icon: HeartIcon, authed: true },
              { screen: "History", Icon: HistoryIcon, authed: undefined },
              { screen: "Profile", Icon: UserCircleIcon, authed: false },
              { screen: "Settings", Icon: SettingsIcon, authed: undefined },
            ] as const
          ).map(
            ({ screen, Icon, authed }) =>
              (authed === undefined || (authed && user) || (!authed && !user)) && (
                <Pressable
                  key={screen}
                  onPress={() => {
                    onNavigate();
                    if (isScreenTab(screen)) {
                      navigation.navigate("Tabs", { screen });
                    } else {
                      // FIXME: fix this after all screens are implemented
                      // @ts-expect-error - need to fix navigation types
                      navigation.navigate(screen);
                    }
                  }}
                  disabled={route.name === screen}
                  className="active:bg-surface-secondary flex-row items-center gap-4 px-6 py-2.5">
                  <Icon
                    size={24}
                    color={route.name === screen ? colors.accent : colors.secondaryOnSurface}
                  />
                  <Text
                    className={cn(
                      "text-xl tracking-wide",
                      route.name === screen
                        ? "text-accent font-bold"
                        : "text-on-surface-primary font-medium",
                    )}>
                    {screen}
                  </Text>
                </Pressable>
              ),
          )}
        </View>
      </View>
      <View className="gap-4">
        {user && (
          <Pressable
            onPress={() => navigation.navigate("Tabs", { screen: "Profile" })}
            className="active:bg-surface-secondary flex-row items-center gap-3 px-6 py-2.5">
            <View className="bg-surface-tertiary size-8 items-center justify-center rounded-full">
              <Text className="text-on-surface-ghost text-lg">T</Text>
            </View>
            <Text className="text-on-surface-secondary text-xl/none font-bold">tnychn</Text>
          </Pressable>
        )}
        <View className="h-hairline bg-outline mx-6" />
        <View className="flex-row items-center justify-between px-6">
          <Text className="text-on-surface-ghost text-xs font-medium">
            {`v${Application.nativeApplicationVersion}+${Application.nativeBuildVersion}`}
          </Text>
          <Text
            onPress={() => openLink(PRIVACY_POLICY_URL)}
            className="text-on-surface-ghost text-xs underline">
            Privacy Policy
          </Text>
        </View>
      </View>
    </View>
  );
};
