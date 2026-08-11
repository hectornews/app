import "#/global.css";
import "~/global";

import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaListener } from "react-native-safe-area-context";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { QueryClientProvider } from "@tanstack/react-query";
import { SQLiteProvider } from "expo-sqlite";
import { Uniwind } from "uniwind";

import { client } from "~/client/hooks";
import Drawer from "~/components/Drawer";
import type { RootStackParamList } from "~/navigation";
import { useCheckCookieExpiryEffect } from "~/store/auth";
import { DATABASE_NAME, migrateDatabase } from "~/store/storage/database";
import { useNavigationTheme } from "~/utils";

import TabsNavigator from "./(tabs)/_layout";
import ItemScreen from "./[item]";
import HistoryScreen from "./history";
import SettingsScreen from "./settings";

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function RootLayout() {
  // TODO: control splash screen hiding after initialization is complete

  useCheckCookieExpiryEffect();

  const theme = useNavigationTheme();

  return (
    <SQLiteProvider databaseName={DATABASE_NAME} onInit={migrateDatabase}>
      <QueryClientProvider client={client}>
        <NavigationContainer theme={theme}>
          <GestureHandlerRootView>
            <SafeAreaListener onChange={({ insets }) => Uniwind.updateInsets(insets)}>
              <Drawer>
                <Stack.Navigator>
                  <Stack.Screen
                    name="Tabs"
                    component={TabsNavigator}
                    options={{ headerShown: false }}
                  />
                  <Stack.Screen name="Item" component={ItemScreen} />
                  <Stack.Screen name="History" component={HistoryScreen} />
                  <Stack.Screen name="Settings" component={SettingsScreen} />
                </Stack.Navigator>
              </Drawer>
            </SafeAreaListener>
          </GestureHandlerRootView>
        </NavigationContainer>
      </QueryClientProvider>
    </SQLiteProvider>
  );
}
