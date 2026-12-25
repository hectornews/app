import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { Platform, Text, useWindowDimensions, View } from "react-native";
import { Drawer as DrawerLayout } from "react-native-drawer-layout";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import * as Application from "expo-application";
import { Image } from "expo-image";
import {
  BookmarkIcon,
  HistoryIcon,
  NewspaperIcon,
  PlusIcon,
  SearchIcon,
  SettingsIcon,
  UserCircleIcon,
  type LucideIcon,
} from "lucide-react-native";

import { isScreenTab, type RootStackParamList, type TabParamList } from "~/navigation";
import { useProfileQuery } from "~/query/client";
import { useUser } from "~/store/auth";
import { PLUS_AVAILABLE, usePlus } from "~/store/plus";
import { shallowCompare, useColorVariables, useCurrentRoute, useOpenLink } from "~/utils";

import { Touchable } from "./primitives";
import TabHeader from "./TabHeader";

type DrawerContext = {
  opened: boolean;
  open: () => void;
  close: () => void;
};

const DrawerContext = createContext<DrawerContext | null>(null);

export const useDrawer = () => useContext(DrawerContext)!;

const WIDTH = 300;

export default function Drawer({ children }: { children: ReactNode }) {
  const dimensions = useWindowDimensions();

  const [opened, setOpened] = useState(false);

  const open = useCallback(() => setOpened(true), []);
  const close = useCallback(() => setOpened(false), []);

  return (
    <SafeAreaProvider>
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
          swipeEnabled={false} // TODO: enable swipe gesture
          drawerType="slide"
          drawerStyle={{ width: Math.min(WIDTH, dimensions.width * 0.75) }}
          renderDrawerContent={() => <DrawerContent onNavigate={() => close()} />}>
          {children}
        </DrawerLayout>
      </DrawerContext>
    </SafeAreaProvider>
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
    screen: "Library",
    Icon: BookmarkIcon,
    params: { tab: "bookmarks" } as const,
  },
  {
    label: "History",
    screen: "Library",
    Icon: HistoryIcon,
    params: { tab: "history" } as const,
  },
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

const GITHUB_REPO_URL = new URL("https://github.com/hectornews/app");
const PRIVACY_POLICY_URL = new URL("https://hector.tnychn.dev/privacy");
const TERMS_OF_USE_URL = new URL(
  "https://www.apple.com/legal/internet-services/itunes/dev/stdeula",
);

const DrawerContent = ({ onNavigate }: { onNavigate: () => void }) => {
  const navigation = useNavigation<any>();
  const route = useCurrentRoute();

  const plus = usePlus();
  const user = useUser();
  const openLink = useOpenLink();

  const { data: profile } = useProfileQuery(user?.username);

  const colors = useColorVariables();

  return (
    <View className="pb-safe-offset-4 pt-safe bg-surface-primary flex-1">
      <View className="flex-row items-center justify-center" style={{ height: TabHeader.HEIGHT }}>
        <Image source={require("@/logo.png")} style={{ width: 28, height: 28 }} />
        {plus && <PlusIcon size={12} color={colors.accent} strokeWidth={6} />}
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
                    if (isScreenTab(screen)) {
                      navigation.navigate("Tabs", { screen, params });
                    } else {
                      navigation.navigate(screen, { params });
                    }
                  }}
                  defaultUnderlayOpacity={0}
                  activeUnderlayOpacity={1}
                  underlayColor={colors.secondarySurface}
                  disabled={active}
                  className="flex-row items-center gap-4 px-6 py-3">
                  <Icon
                    size={24}
                    strokeWidth={2.5}
                    color={active ? colors.accent : colors.secondaryOnSurface}
                  />
                  <Text
                    className={cn(
                      "text-xl tracking-wide",
                      active ? "text-accent font-bold" : "text-on-surface-secondary font-medium",
                    )}>
                    {label}
                  </Text>
                </Touchable>
              )
            );
          })}
          {PLUS_AVAILABLE && !plus && <PlusBanner />}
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
            <View className="grow flex-row items-center justify-between gap-4">
              <Text numberOfLines={1} className="text-on-surface-primary shrink text-lg font-bold">
                {profile?.id ?? user.username}
              </Text>
              {profile && (
                <Text className="text-sm font-medium">
                  <Text className="text-on-surface-secondary tabular-nums">{profile.karma}</Text>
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
          <Text className="text-on-surface-ghost text-xs" onPress={() => openLink(GITHUB_REPO_URL)}>
            {`v${Application.nativeApplicationVersion}+${Application.nativeBuildVersion}`}
          </Text>
          <View className="flex-row items-center gap-1">
            <Text onPress={() => openLink(TERMS_OF_USE_URL)} className="text-xs text-blue-500">
              Terms of Use
            </Text>
            <Text className="text-on-surface-ghost text-xs">/</Text>
            <Text onPress={() => openLink(PRIVACY_POLICY_URL)} className="text-xs text-blue-500">
              Privacy Policy
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
};

const PlusBanner = () => {
  const drawer = useDrawer();
  const navigation = useNavigation<any>();
  const handlePress = () => {
    drawer.close();
    navigation.navigate("Paywall");
  };
  return (
    <Touchable
      activeOpacity={0.9}
      defaultOpacity={1}
      onPress={handlePress}
      className={cn(
        "mx-4 mt-4 flex-row items-center justify-between gap-2 rounded-2xl px-4 py-2.5",
        Platform.OS === "ios" && "from-accent bg-linear-30 to-rose-500/75",
        Platform.OS === "android" && "bg-amber-500/90",
      )}>
      <View className="shrink">
        <Text numberOfLines={1} className="text-lg font-bold text-white">
          Upgrade to Plus
        </Text>
        <Text numberOfLines={1} className="text-sm font-medium text-white/90">
          unlock more features
        </Text>
      </View>
      <Touchable
        activeScale={1.1}
        defaultScale={1}
        onPress={handlePress}
        className="bg-accent/90 rounded-full px-2.5 py-1.5">
        <Text numberOfLines={1} className="text-sm font-bold text-white">
          Get Now
        </Text>
      </Touchable>
    </Touchable>
  );
};
