import { useColorScheme } from "react-native";
import {
  DarkTheme as NavigationDarkTheme,
  DefaultTheme as NavigationDefaultTheme,
  ThemeProvider,
} from "@react-navigation/native";
import { QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";

import { client } from "~/client/hooks";

import "expo-dev-client";
import "#/global.css";

const DefaultTheme = {
  ...NavigationDefaultTheme,
  // colors: {
  //   primary: tw.color("orange-500")!,
  //   background: tw.color("white")!,
  //   card: tw.color("neutral-50")!,
  //   text: tw.color("black")!,
  //   border: tw.color("neutral-200")!,
  //   notification: tw.color("blue-500")!,
  // },
};

const DarkTheme = {
  ...NavigationDarkTheme,
  // colors: {
  //   primary: tw.color("orange-500/90")!,
  //   background: tw.color("black")!,
  //   card: tw.color("neutral-950")!,
  //   text: tw.color("white")!,
  //   border: tw.color("neutral-800")!,
  //   notification: tw.color("blue-500")!,
  // },
};

export default function RootLayout() {
  const colorScheme = useColorScheme();
  return (
    <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
      <QueryClientProvider client={client}>
        <Stack screenOptions={{ headerShown: false }} />
      </QueryClientProvider>
    </ThemeProvider>
  );
}
