import "#/global.css";
import "~/global";

import { useLayoutEffect } from "react";
import { Platform, StatusBar, useColorScheme } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaListener } from "react-native-safe-area-context";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { QueryClientProvider } from "@tanstack/react-query";
import * as SplashScreen from "expo-splash-screen";
import { SQLiteProvider } from "expo-sqlite";
import { Uniwind } from "uniwind";

import { $queryClient } from "~/client/utils";
import Drawer from "~/components/Drawer";
import type { RootStackParamList } from "~/navigation";
import { useSyncProfileListsEffect } from "~/store/repository";
import { SettingsKey, useSetting } from "~/store/settings";
import { DATABASE_NAME, migrateDatabase } from "~/store/storage/database";
import { useNavigationTheme } from "~/utils";

import TabsLayout from "./(tabs)/_layout";
import ItemScreen from "./[item]";
import ProfileScreen from "./[profile]";
import CommentSheet from "./comment";
import LoginScreen from "./login";
import PaywallScreen from "./paywall";
import SettingsScreen from "./settings";
import SubmitSheet from "./submit";

const RootStack = createNativeStackNavigator<RootStackParamList>();

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const scheme = useColorScheme();
  const theme = useNavigationTheme();
  const [appearance] = useSetting(SettingsKey.InterfaceAppearance);

  useLayoutEffect(() => {
    Uniwind.setTheme(appearance);
  }, [appearance]);

  useLayoutEffect(() => {
    if (Platform.OS === "android") {
      const style = scheme === "dark" ? "light-content" : "dark-content";
      StatusBar.setBarStyle(style);
    }
  }, [scheme]);

  const synced = useSyncProfileListsEffect();

  useLayoutEffect(() => {
    if (synced) return void SplashScreen.hideAsync();
    const timeout = setTimeout(() => SplashScreen.hideAsync(), 3000);
    return () => clearTimeout(timeout);
  }, [synced]);

  return (
    <NavigationContainer theme={theme}>
      <SQLiteProvider databaseName={DATABASE_NAME} onInit={migrateDatabase}>
        <QueryClientProvider client={$queryClient}>
          <GestureHandlerRootView>
            <SafeAreaListener onChange={({ insets }) => Uniwind.updateInsets(insets)}>
              <RootStack.Navigator initialRouteName="Tabs" layout={Drawer}>
                <RootStack.Screen
                  name="Tabs"
                  component={TabsLayout}
                  options={{ headerShown: false }}
                />
                <RootStack.Screen name="Item" component={ItemScreen} />
                <RootStack.Screen name="Profile" component={ProfileScreen} />
                <RootStack.Screen name="Settings" component={SettingsScreen} />
                <RootStack.Screen
                  name="Submit"
                  component={SubmitSheet}
                  options={{
                    presentation: "formSheet",
                    headerShown: false,
                    sheetAllowedDetents: "fitToContents",
                    sheetGrabberVisible: true,
                    sheetExpandsWhenScrolledToEdge: false,
                  }}
                />
                <RootStack.Screen
                  name="Comment"
                  component={CommentSheet}
                  options={{
                    presentation: "formSheet",
                    headerShown: false,
                    sheetAllowedDetents: "fitToContents",
                    sheetLargestUndimmedDetentIndex: "last",
                    sheetGrabberVisible: true,
                    sheetExpandsWhenScrolledToEdge: false,
                  }}
                />
                <RootStack.Screen
                  name="Paywall"
                  component={PaywallScreen}
                  options={{
                    presentation: "formSheet",
                    headerShown: false,
                    sheetAllowedDetents: "fitToContents",
                    sheetGrabberVisible: false,
                    sheetExpandsWhenScrolledToEdge: false,
                  }}
                />
                <RootStack.Screen
                  name="Login"
                  component={LoginScreen}
                  options={{ presentation: "modal" }}
                />
              </RootStack.Navigator>
            </SafeAreaListener>
          </GestureHandlerRootView>
        </QueryClientProvider>
      </SQLiteProvider>
    </NavigationContainer>
  );
}
