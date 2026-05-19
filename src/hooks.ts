import { useCallback, useLayoutEffect, useMemo } from "react";
import { Linking, Share, useColorScheme } from "react-native";
import {
  DarkTheme as NavigationDarkTheme,
  DefaultTheme as NavigationDefaultTheme,
  useFocusEffect,
  useIsFocused,
  useNavigation,
  useRoute,
  useTheme,
  type Theme,
} from "@react-navigation/native";
import { useQuery } from "@tanstack/react-query";
import * as WebBrowser from "expo-web-browser";
import { type ClassValue } from "clsx";
import { useCSSVariable, useResolveClassNames } from "uniwind";

import { type Feed } from "~/client/models";
import { SettingsKey, useSetting } from "~/store/settings";

import { Emitter, EventType } from "./event";
import { fetchLinkThumbnail } from "./utils";

export const useClassNameStyle = (...inputs: ClassValue[]) => {
  return useResolveClassNames(cn(...inputs));
};

export const useCSSVariables = <T extends Record<string, string>>(variables: T) => {
  const keys = Object.keys(variables) as (keyof T)[];
  const values = useCSSVariable(keys.map((key) => variables[key]));
  return keys.reduce(
    (result, key, index) => {
      result[key] = values[index]!;
      return result;
    },
    {} as { [K in keyof T]: string | number },
  );
};

export const useNavigationTheme = () => {
  const scheme = useColorScheme();

  const theme = useCSSVariables({
    primary: "--color-accent",
    surface: "--color-surface-primary",
    text: "--color-on-surface-primary",
    border: "--color-outline",
    notification: "--color-red-500",
  });

  return useMemo(() => {
    return {
      ...(scheme === "dark" ? NavigationDarkTheme : NavigationDefaultTheme),
      colors: {
        primary: theme.primary as string,
        background: theme.surface as string,
        card: theme.surface as string,
        text: theme.text as string,
        border: theme.border as string,
        notification: theme.notification as string,
      },
    } as Theme;
  }, [scheme, theme]);
};

export const useTabPressEffect = (callback: () => void) => {
  const route = useRoute();
  return useFocusEffect(
    useCallback(() => {
      const listener = Emitter.addListener(EventType.TabPress, (target) => {
        if (route.name === target) callback();
      });
      return () => listener.remove();
    }, [route.name, callback]),
  );
};

export const useSetNavigationOptions = (options: object) => {
  const navigation = useNavigation();
  useLayoutEffect(() => {
    navigation.setOptions(options);
  }, [navigation, options]);
};

export const useShareLink = () => {
  const theme = useTheme();
  return (url: URL | string) =>
    Share.share({ message: url.toString() }, { tintColor: theme.colors.primary });
};

export const useOpenLink = () => {
  const theme = useTheme();
  const [enabledInAppBrowser] = useSetting(SettingsKey.LinkUseInAppBrowser);
  return (url: URL | string) => {
    if (enabledInAppBrowser) {
      WebBrowser.openBrowserAsync(url.toString(), {
        controlsColor: theme.colors.primary,
        dismissButtonStyle: "close",
        enableBarCollapsing: true,
        presentationStyle: WebBrowser.WebBrowserPresentationStyle.OVER_FULL_SCREEN,
      });
    } else {
      Linking.openURL(url.toString());
    }
  };
};

export const useLinkThumbnail = (url?: URL): URL | undefined => {
  const { data: thumbnail } = useQuery({
    queryKey: ["thumbnail", url?.toString()],
    queryFn: () => fetchLinkThumbnail(url!),
    enabled: url && url.protocol === "https:",
    throwOnError: false,
    staleTime: Infinity,
  });
  return thumbnail?.protocol === "https:" ? thumbnail : undefined;
};

export const usePushItem = (): ((id: number, feed?: Feed, index?: number) => void) => {
  const navigation = useNavigation<any>();
  const isFocused = useIsFocused();
  return (id: number, feed?: Feed, index?: number) =>
    isFocused && navigation.push("Item", { item: id, feed: feed ?? "", index: index ?? "" });
};

export const usePushProfile = (): ((username: string) => void) => {
  const navigation = useNavigation<any>();
  const isFocused = useIsFocused();
  return (username: string) => isFocused && navigation.push("Profile", { username });
};
