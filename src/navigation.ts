import { type BottomTabScreenProps } from "@react-navigation/bottom-tabs";
import type { CompositeScreenProps, NavigatorScreenParams } from "@react-navigation/native";
import { type NativeStackScreenProps } from "@react-navigation/native-stack";

import type { Comment, Story } from "~/client/models";
import { type Scope as ItemScope } from "~/screens/item/utils";
import { type Tab as LibraryTab } from "~/screens/library/utils";
import type { Feed } from "~/utils/feeds";

export type RootStackParamList = {
  Tabs: NavigatorScreenParams<TabParamList>;
  Item: {
    id: number;
    feed?: Feed;
    index?: number;
    scope?: ItemScope;
    referer?: number;
  };
  Profile: {
    username: string;
  };
  Settings: undefined;
  Submit: undefined;
  Comment: {
    story: Story;
    reply?: Comment;
  };
  Paywall: undefined;
  Login: undefined;
};
export type RootStackScreenProps<T extends keyof RootStackParamList> = NativeStackScreenProps<
  RootStackParamList,
  T
>;

export const Tab = {
  Home: "Home",
  Catalog: "Catalog",
  Library: "Library",
  Profile: "Profile",
} as const;
// eslint-disable-next-line @typescript-eslint/no-redeclare
export type Tab = (typeof Tab)[keyof typeof Tab];

export const isScreenTab = (name: string): name is Tab => Object.values(Tab).includes(name as Tab);

export type TabParamList = {
  [Tab.Home]: undefined;
  [Tab.Catalog]: undefined;
  [Tab.Library]: { tab: LibraryTab };
  [Tab.Profile]: undefined;
};
export type TabScreenProps<T extends keyof typeof Tab> = CompositeScreenProps<
  BottomTabScreenProps<TabParamList, T>,
  RootStackScreenProps<"Tabs">
>;
