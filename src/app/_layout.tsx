import "#/global.css";
import "~/global";

import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaListener } from "react-native-safe-area-context";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { QueryClientProvider } from "@tanstack/react-query";
import { Uniwind } from "uniwind";

import { client } from "~/client/hooks";
import Drawer from "~/components/Drawer";
import type { RootStackParamList } from "~/navigation";
import { useCheckCookieExpiryEffect } from "~/store/auth";
import { useNavigationTheme } from "~/utils";

import TabsNavigator from "./(tabs)/_layout";
import ItemScreen from "./[item]";
import SettingsScreen from "./settings";

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function RootLayout() {
  useCheckCookieExpiryEffect();

  const theme = useNavigationTheme();
  return (
    <NavigationContainer theme={theme}>
      <QueryClientProvider client={client}>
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
                <Stack.Screen name="Settings" component={SettingsScreen} />
              </Stack.Navigator>
            </Drawer>
          </SafeAreaListener>
        </GestureHandlerRootView>
      </QueryClientProvider>
    </NavigationContainer>
  );
}
