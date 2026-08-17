import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { Text, useWindowDimensions, View } from "react-native";
import { Drawer as DrawerLayout } from "react-native-drawer-layout";
import { useNavigation } from "@react-navigation/native";
import * as Application from "expo-application";
import { Image } from "expo-image";
import {
  BookmarkIcon,
  HistoryIcon,
  NewspaperIcon,
  SearchIcon,
  SettingsIcon,
  UserCircleIcon,
  type LucideIcon,
} from "lucide-react-native";

import { useProfileQuery } from "~/client/hooks";
import {
  isScreenTab,
  type RootStackParamList,
  type RootStackScreenProps,
  type TabParamList,
} from "~/navigation";
import { useUser } from "~/store/auth";
import {
  PRIVACY_POLICY_URL,
  shallowCompare,
  useColorVariables,
  useCurrentRoute,
  useOpenLink,
} from "~/utils";

import { Touchable } from "./primitives";
import TabHeader from "./TabHeader";

type DrawerContext = {
  opened: boolean;
  open: () => void;
  close: () => void;
};
// eslint-disable-next-line @typescript-eslint/no-redeclare
const DrawerContext = createContext<DrawerContext | null>(null);

export const useDrawer = () => useContext(DrawerContext)!;

const WIDTH = 300;

const UNSWIPEABLE_ROUTES = ["Home", "Catalog", "Profile", "Item", "Settings"];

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

type ScreenConfig = {
  label: string;
  screen: keyof TabParamList | keyof RootStackParamList;
  Icon: LucideIcon;
  authed?: boolean;
  params?: Record<string, unknown>;
};

const SCREENS: ScreenConfig[] = [
  {
    label: "Home",
    screen: "Home",
    Icon: NewspaperIcon,
  },
  {
    label: "Catalog",
    screen: "Catalog",
    Icon: SearchIcon,
  },
  {
    label: "Bookmarks",
    screen: "List",
    Icon: BookmarkIcon,
    params: { tab: "bookmarks" } as const,
  },
  {
    label: "History",
    screen: "List",
    Icon: HistoryIcon,
    params: { tab: "history" } as const,
  },
  // {
  //   label: "Upvotes",
  //   screen: "Upvotes",
  //   Icon: ArrowUpCircleIcon,
  //   authed: true,
  // },
  // {
  //   label: "Favorites",
  //   screen: "Favorites",
  //   Icon: HeartIcon,
  //   authed: true,
  // },
  {
    label: "Profile",
    screen: "Profile",
    Icon: UserCircleIcon,
  },
  {
    label: "Settings",
    screen: "Settings",
    Icon: SettingsIcon,
  },
];

const DrawerContent = ({ onNavigate }: { onNavigate: () => void }) => {
  const navigation = useNavigation<RootStackScreenProps<"Tabs">["navigation"]>();
  const route = useCurrentRoute();

  const user = useUser();
  const openLink = useOpenLink();

  const { data: profile } = useProfileQuery(user?.username ?? "");

  const colors = useColorVariables();

  return (
    <View className="bg-surface-primary pt-safe pb-safe-offset-4 flex-1">
      <View
        className="flex-row items-center justify-center gap-1.5 px-6"
        style={{ height: TabHeader.HEIGHT }}>
        <Image source={require("@/mascot.png")} style={{ width: 18, height: 18 }} />
        <Text className="text-on-surface-primary font-display text-xl tracking-wide">Hector</Text>
      </View>
      <View className="h-hairline bg-outline mx-6 mb-2" />
      <View className="grow justify-between">
        <View>
          {SCREENS.map(({ label, screen, Icon, authed, params }) => {
            const active =
              route.name === screen && shallowCompare(route.params ?? {}, params ?? {});
            return (
              (authed === undefined || (authed && user) || (!authed && !user)) && (
                <Touchable
                  key={`${screen}:${JSON.stringify(params)}`}
                  onPress={() => {
                    onNavigate();
                    // FIXME: fix this after all screens are implemented
                    if (isScreenTab(screen)) {
                      // @ts-expect-error - need to fix navigation types
                      navigation.navigate("Tabs", { screen, params });
                    } else {
                      // @ts-expect-error - need to fix navigation types
                      navigation.navigate(screen, { params });
                    }
                  }}
                  defaultUnderlayOpacity={0}
                  activeUnderlayOpacity={1}
                  underlayColor={colors.secondarySurface}
                  disabled={active}
                  className="flex-row items-center gap-4 px-6 py-3">
                  <Icon size={24} color={active ? colors.accent : colors.secondaryOnSurface} />
                  <Text
                    className={cn(
                      "text-xl tracking-wide",
                      active ? "text-accent font-bold" : "text-on-surface-primary font-medium",
                    )}>
                    {label}
                  </Text>
                </Touchable>
              )
            );
          })}
        </View>
        {user && (
          <Touchable
            defaultUnderlayOpacity={0}
            activeUnderlayOpacity={1}
            underlayColor={colors.secondarySurface}
            className="flex-row items-center gap-4 px-6 py-3"
            onPress={() => {
              onNavigate();
              navigation.navigate("Tabs", { screen: "Profile" });
            }}>
            <View className="grow flex-row items-center justify-between">
              <Text className="text-on-surface-primary text-lg font-bold">
                {profile?.id ?? user.username}
              </Text>
              {profile && (
                <Text className="text-sm font-medium">
                  <Text className="text-on-surface-secondary">{profile.karma}</Text>
                  <Text className="text-on-surface-ghost">{" karma"}</Text>
                </Text>
              )}
            </View>
          </Touchable>
        )}
      </View>
      <View className="mt-2 gap-4">
        <View className="h-hairline bg-outline mx-6" />
        <View className="flex-row items-center justify-between px-6">
          <Text className="text-on-surface-ghost font-mono text-xs">
            {`v${Application.nativeApplicationVersion}+${Application.nativeBuildVersion}`}
          </Text>
          <Text onPress={() => openLink(PRIVACY_POLICY_URL)} className="text-xs text-blue-500">
            Privacy Policy
          </Text>
        </View>
      </View>
    </View>
  );
};
