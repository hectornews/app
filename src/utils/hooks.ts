import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Keyboard, Linking, Platform, Share } from "react-native";
import {
  DarkTheme as NavigationDarkTheme,
  DefaultTheme as NavigationDefaultTheme,
  useFocusEffect,
  useNavigation,
  useNavigationState,
  useRoute,
  useTheme,
  type NavigationState,
  type PartialState,
  type Theme,
} from "@react-navigation/native";
import { useQuery } from "@tanstack/react-query";
import * as WebBrowser from "expo-web-browser";
import Fuse from "fuse.js";
import { atom, useAtomValue, type Atom } from "jotai";
import { useCSSVariable, useUniwind } from "uniwind";

import { Emitter, EventType } from "~/event";
import type { RootStackParamList, RootStackScreenProps } from "~/navigation";
import { SettingsKey, useSetting } from "~/store/settings";

import { fetchLinkThumbnail } from "./utils";

export const useMergedProps = <T extends Record<string, any>>(
  ...allProps: (T | null | undefined)[]
): T =>
  useMemo(() => {
    const merged: any = {};
    for (const props of allProps) {
      if (!props) continue;
      for (const [key, value] of Object.entries(props)) {
        if (value === undefined || value === null) continue;
        switch (key) {
          case "className":
            merged.className = cn(merged.className, value);
            break;
          case "style":
            if (!Array.isArray(merged.style)) merged.style = [];
            merged.style.push(...(Array.isArray(value) ? value : [value]));
            break;
          default:
            if (typeof value === "function" && /^on[A-Z]/.test(key)) {
              const existing = merged[key] as ((...args: unknown[]) => void) | undefined;
              merged[key] = existing
                ? (...args: unknown[]) => {
                    existing(...args);
                    value(...args);
                  }
                : value;
            } else {
              merged[key] = value;
            }
        }
      }
    }
    return merged satisfies T;
  }, [allProps]);

export const useCSSVariables = <
  T extends Record<string, string>,
  R extends Record<keyof T, string | number> = { [K in keyof T]: string },
>(
  variables: T,
): R => {
  const keys = Object.keys(variables) as (keyof T)[];
  const values = useCSSVariable(keys.map((key) => variables[key]));
  return useMemo(
    () =>
      keys.reduce((result, key, index) => {
        result[key] = values[index]! as R[keyof T];
        return result;
      }, {} as R),
    [keys, values],
  );
};

export const useColorVariables = <T extends Record<string, string>>(extend?: T) => {
  const variables = {
    // @layer theme
    accent: "--color-accent",
    primarySurface: "--color-surface-primary",
    secondarySurface: "--color-surface-secondary",
    tertiarySurface: "--color-surface-tertiary",
    primaryOnSurface: "--color-on-surface-primary",
    secondaryOnSurface: "--color-on-surface-secondary",
    ghostOnSurface: "--color-on-surface-ghost",
    outline: "--color-outline",
    // @theme static
    iconBookmark: "--color-icon-bookmark",
    iconFavorite: "--color-icon-favorite",
    // inline
    iconDestructive: "--color-red-500",
  } as const;
  const normalized = (Object.keys(extend ?? []) as (keyof T)[]).reduce((result, key) => {
    result[key] = `--color-${extend![key]}` as T[keyof T];
    return result;
  }, {} as T);
  return useCSSVariables<typeof variables & T>({ ...variables, ...(normalized satisfies T) });
};

export const useNavigationTheme = () => {
  const { theme } = useUniwind();
  const colors = useColorVariables();
  return useMemo(
    () =>
      ({
        ...(theme === "dark" ? NavigationDarkTheme : NavigationDefaultTheme),
        colors: {
          primary: colors.accent,
          background: colors.primarySurface,
          card: colors.primarySurface,
          text: colors.primaryOnSurface,
          border: colors.outline,
          // notification: "",
        },
      }) as Theme,
    [theme, colors],
  );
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

export const useTabLongPressEffect = (callback: () => void) => {
  const route = useRoute();
  return useFocusEffect(
    useCallback(() => {
      const listener = Emitter.addListener(EventType.TabLongPress, (target) => {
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

export const useCurrentRoute = () =>
  useNavigationState((state) => {
    if (!state) return { name: "Home", params: undefined };

    type Route = (NavigationState | PartialState<NavigationState>)["routes"][number];

    let route: Route = state.routes[state.index ?? 0];
    while (route.state?.routes) {
      const index: number = route.state.index ?? route.state.routes.length - 1;
      route = route.state.routes[index];
    }
    // handle default initial route
    if (route.name === "Tabs") return { name: "Home", params: undefined };
    return route;
  });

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
        presentationStyle: WebBrowser.WebBrowserPresentationStyle.AUTOMATIC,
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

export const useOpenItem = (): ((params: RootStackParamList["Item"]) => void) => {
  const route = useCurrentRoute();
  const navigation = useNavigation<RootStackScreenProps<any>["navigation"]>();
  return (params: RootStackParamList["Item"]) => {
    if (route.name === "Item") {
      const { id } = route.params as RootStackParamList["Item"];
      if (id === params.id) return navigation.replaceParams(params);
    }
    navigation.push("Item", params);
  };
};

export const usePushProfile = (): ((params: RootStackParamList["Profile"]) => void) => {
  const navigation = useNavigation<any>();
  return (params: RootStackParamList["Profile"]) => navigation.push("Profile", params);
};

export const useFuseSearch = <T extends { title: string }>(allItems: T[], search: string) => {
  const fuse = useMemo(
    () =>
      new Fuse(allItems, {
        keys: ["title"],
        threshold: 0.45,
      }),
    [allItems],
  );
  return useMemo(() => {
    if (!search) return allItems;
    const results = fuse.search(search);
    return results.map((result) => result.item);
  }, [allItems, fuse, search]);
};

export const useOptionalAtomValue = <T>(config: Atom<T> | undefined, initialValue: T): T => {
  const $noop = useMemo(() => atom<T>(initialValue), [initialValue]);
  return useAtomValue(config ?? $noop);
};

export const useCurrentTime = (refresh: number = 750) => {
  const [time, setTime] = useState(() => Date.now());

  useEffect(() => {
    const interval = setInterval(() => setTime(Date.now()), refresh);
    return () => clearInterval(interval);
  }, [refresh]);

  return time;
};

export const useDebouncedCallback = <T extends (...args: any[]) => any>(
  callback: T,
  debounce?: number,
): ((...args: Parameters<T>) => Promise<Awaited<ReturnType<T>> | undefined>) => {
  const $timeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const $resolve = useRef<((value: undefined) => void) | null>(null);

  useEffect(() => {
    return () => {
      if ($timeout.current !== null) {
        clearTimeout($timeout.current);
        $resolve.current?.(undefined);
      }
    };
  }, []);

  return (...args: Parameters<T>) =>
    new Promise((resolve, reject) => {
      if ($timeout.current !== null) {
        clearTimeout($timeout.current);
        $resolve.current?.(undefined);
      }
      $resolve.current = resolve;
      const invoke = async () => {
        $timeout.current = null;
        $resolve.current = null;
        try {
          resolve(await callback(...args));
        } catch (error) {
          reject(error);
        }
      };
      if (!debounce) return invoke();
      $timeout.current = setTimeout(invoke, debounce);
    });
};

export const useIsKeyboardVisible = () => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const showListener = Keyboard.addListener(
      Platform.select({ ios: "keyboardWillShow", android: "keyboardDidShow" })!,
      () => setVisible(true),
    );
    const hideListener = Keyboard.addListener(
      Platform.select({ ios: "keyboardWillHide", android: "keyboardDidHide" })!,
      () => setVisible(false),
    );
    return () => {
      showListener.remove();
      hideListener.remove();
    };
  }, []);

  return visible;
};
