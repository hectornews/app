import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { Text, useWindowDimensions, View } from "react-native";
import { Drawer as DrawerLayout } from "react-native-drawer-layout";
import { useNavigation } from "@react-navigation/native";
import * as Application from "expo-application";
import {
  BookmarkIcon,
  HistoryIcon,
  NewspaperIcon,
  SearchIcon,
  SettingsIcon,
  UserCircleIcon,
  type LucideIcon,
} from "lucide-react-native";

import {
  isScreenTab,
  type RootStackParamList,
  type RootStackScreenProps,
  type TabsParamList,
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

type DrawerContext = {
  opened: boolean;
  open: () => void;
  close: () => void;
};
// eslint-disable-next-line @typescript-eslint/no-redeclare
const DrawerContext = createContext<DrawerContext | null>(null);

export const useDrawer = () => useContext(DrawerContext)!;

const WIDTH = 300;

const UNSWIPEABLE_ROUTES = ["Home", "Catalog", "Item", "Settings"];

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
  screen: keyof TabsParamList | keyof RootStackParamList;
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
    authed: false,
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

  const colors = useColorVariables();

  return (
    <View className="bg-surface-primary py-safe-offset-4 flex-1 justify-between">
      <View>
        {SCREENS.map(({ label, screen, Icon, authed, params }) => {
          const active = route.name === screen && shallowCompare(route.params ?? {}, params ?? {});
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
                className="flex-row items-center gap-4 px-6 py-2.5">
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
      <View className="gap-4">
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
