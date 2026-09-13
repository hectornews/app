import "#/global.css";
import "~/global";

import { useEffect } from "react";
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
import { DATABASE_NAME, migrateDatabase } from "~/store/storage/database";
import { useNavigationTheme } from "~/utils";

import TabsLayout from "./(tabs)/_layout";
import ItemScreen from "./[item]";
import ProfileScreen from "./[profile]";
import CommentSheet from "./comment";
import LoginScreen from "./login";
import SettingsScreen from "./settings";
import SubmitSheet from "./submit";

const RootStack = createNativeStackNavigator<RootStackParamList>();

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const theme = useNavigationTheme();

  const synced = useSyncProfileListsEffect();

  useEffect(() => {
    if (synced) SplashScreen.hideAsync();
  }, [synced]);

  return (
    <SQLiteProvider databaseName={DATABASE_NAME} onInit={migrateDatabase}>
      <QueryClientProvider client={$queryClient}>
        <NavigationContainer theme={theme}>
          <GestureHandlerRootView>
            <SafeAreaListener onChange={({ insets }) => Uniwind.updateInsets(insets)}>
              <RootStack.Navigator
                initialRouteName="Tabs"
                layout={({ children }) => <Drawer>{children}</Drawer>}>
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
                  name="Login"
                  component={LoginScreen}
                  options={{ presentation: "modal" }}
                />
              </RootStack.Navigator>
            </SafeAreaListener>
          </GestureHandlerRootView>
        </NavigationContainer>
      </QueryClientProvider>
    </SQLiteProvider>
  );
}
