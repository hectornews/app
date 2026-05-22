import type { BottomTabScreenProps } from "@react-navigation/bottom-tabs";
import type { CompositeScreenProps, NavigatorScreenParams } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import type { Feed } from "~/client";

export type RootStackParamList = {
  Tabs: NavigatorScreenParams<TabsParamList>;
  Item: { id: number; feed?: Feed; index?: number };
};
export type RootStackScreenProps<T extends keyof RootStackParamList> = NativeStackScreenProps<
  RootStackParamList,
  T
>;

export type TabsParamList = {
  Home: undefined;
  Catalog: undefined;
  Submit: undefined;
  Bookmarks: undefined;
  Profile: undefined;
};
export type TabScreenProps<T extends keyof TabsParamList> = CompositeScreenProps<
  BottomTabScreenProps<TabsParamList, T>,
  RootStackScreenProps<"Tabs">
>;
