import "expo-dev-client";
import "#/global.css";
import "~/global";

import { SafeAreaListener } from "react-native-safe-area-context";
import { ThemeProvider } from "@react-navigation/native";
import { QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import { Uniwind } from "uniwind";

import { client } from "~/client/hooks";
import { useNavigationTheme } from "~/hooks";

export default function RootLayout() {
  const theme = useNavigationTheme();
  return (
    <ThemeProvider value={theme}>
      <QueryClientProvider client={client}>
        <SafeAreaListener onChange={({ insets }) => Uniwind.updateInsets(insets)}>
          <Stack screenOptions={{ headerShown: false }} />
        </SafeAreaListener>
      </QueryClientProvider>
    </ThemeProvider>
  );
}
