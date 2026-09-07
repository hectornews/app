import "#/global.css";
import "~/global";

import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaListener } from "react-native-safe-area-context";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { QueryClientProvider } from "@tanstack/react-query";
import { SQLiteProvider } from "expo-sqlite";
import { Uniwind } from "uniwind";

import { $queryClient } from "~/client/utils";
import Drawer from "~/components/Drawer";
import type { RootStackParamList } from "~/navigation";
import { useCheckCookieExpiryEffect } from "~/store/auth";
import { useSyncProfileListsEffect } from "~/store/repository";
import { DATABASE_NAME, migrateDatabase } from "~/store/storage/database";
import { useNavigationTheme } from "~/utils";

import TabsLayout from "./(tabs)/_layout";
import ItemScreen from "./[item]";
import ProfileScreen from "./[profile]";
import LoginScreen from "./login";
import SettingsScreen from "./settings";

const RootStack = createNativeStackNavigator<RootStackParamList>();

export default function RootLayout() {
  // TODO: control splash screen hiding after initialization is complete

  useCheckCookieExpiryEffect();

  useSyncProfileListsEffect();

  const theme = useNavigationTheme();

  return (
    <SQLiteProvider databaseName={DATABASE_NAME} onInit={migrateDatabase}>
      <QueryClientProvider client={$queryClient}>
        <NavigationContainer theme={theme}>
          <GestureHandlerRootView>
            <SafeAreaListener onChange={({ insets }) => Uniwind.updateInsets(insets)}>
              <Drawer>
                <RootStack.Navigator initialRouteName="Tabs">
                  <RootStack.Screen
                    name="Tabs"
                    component={TabsLayout}
                    options={{ headerShown: false }}
                  />
                  <RootStack.Screen name="Item" component={ItemScreen} />
                  <RootStack.Screen name="Profile" component={ProfileScreen} />
                  <RootStack.Screen name="Settings" component={SettingsScreen} />
                  <RootStack.Screen
                    name="Login"
                    component={LoginScreen}
                    options={{ presentation: "modal" }}
                  />
                </RootStack.Navigator>
              </Drawer>
            </SafeAreaListener>
          </GestureHandlerRootView>
        </NavigationContainer>
      </QueryClientProvider>
    </SQLiteProvider>
  );
}
