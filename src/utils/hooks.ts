import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Linking, Share, useColorScheme } from "react-native";
import {
  DarkTheme as NavigationDarkTheme,
  DefaultTheme as NavigationDefaultTheme,
  useFocusEffect,
  useIsFocused,
  useNavigation,
  useNavigationState,
  useRoute,
  useTheme,
  type NavigationState,
  type PartialState,
  type Theme,
} from "@react-navigation/native";
import { useMutation, useQuery } from "@tanstack/react-query";
import * as WebBrowser from "expo-web-browser";
import { Uniwind, useCSSVariable } from "uniwind";

import type { Feed } from "~/client/models";
import { Emitter, EventType } from "~/event";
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
  return keys.reduce((result, key, index) => {
    result[key] = values[index]! as R[keyof T];
    return result;
  }, {} as R);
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
  } as const;
  const normalized = (Object.keys(extend ?? []) as (keyof T)[]).reduce((result, key) => {
    result[key] = `--color-${extend![key]}` as T[keyof T];
    return result;
  }, {} as T);
  return useCSSVariables<typeof variables & T>({ ...variables, ...(normalized satisfies T) });
};

export const useNavigationTheme = () => {
  const scheme = useColorScheme();
  const colors = useColorVariables();
  return useMemo(() => {
    return {
      ...(scheme === "dark" ? NavigationDarkTheme : NavigationDefaultTheme),
      colors: {
        primary: colors.accent,
        background: colors.primarySurface,
        card: colors.primarySurface,
        text: colors.primaryOnSurface,
        border: colors.outline,
        notification: Uniwind.getCSSVariable("--color-red-500")! as string,
      },
    } as Theme;
  }, [scheme, colors]);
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
    if (route.name === "Tabs") return { name: "Home", params: undefined }; // FIXME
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

export const usePushItem = (): ((params: { id: number; feed?: Feed; index?: number }) => void) => {
  const navigation = useNavigation<any>();
  const isFocused = useIsFocused();
  return (params: { id: number; feed?: Feed; index?: number }) =>
    isFocused && navigation.push("Item", params);
};

export const usePushProfile = (): ((username: string) => void) => {
  const navigation = useNavigation<any>();
  const isFocused = useIsFocused();
  return (username: string) => isFocused && navigation.push("Profile", { username });
};

export const useOptimisticToggle = <TVariables>({
  value,
  onToggle,
  mutationFn,
  getVariables,
}: {
  value: boolean; // the current committed (server-confirmed) boolean state
  onToggle: (value: boolean) => void; // local optimistic setter — called immediately on toggle and on rollback
  mutationFn: (variables: TVariables) => Promise<unknown>;
  getVariables: (next: boolean) => TVariables; // derives mutation variables from the next intended boolean value
}): {
  isPending: boolean;
  mutate: (next?: boolean, options?: { onError?: (error: Error) => void }) => void;
} => {
  const DEBOUNCE_MS = 500;

  // Tracks the value as it was when the current burst began, so we can
  // detect a net-zero change and skip the network call entirely.
  const committed = useRef(value);

  // Keep current value accessible inside the debounce callback without
  // re-creating the timer every render.
  const current = useRef(value);

  const timer = useRef<number | null>(null);
  const [isPending, setIsPending] = useState(false);

  const { mutate: _mutate } = useMutation({
    mutationFn,
    onMutate: () => {
      // mark the new committed value right as the request goes out
      committed.current = current.current;
    },
    onError: () => {
      // roll back to what was committed before the burst
      onToggle(committed.current);
      current.current = committed.current;
    },
    onSettled: () => setIsPending(false),
  });

  const mutate = useCallback(
    (next?: boolean, { onError }: { onError?: (error: Error) => void } = {}) => {
      // flip from the current optimistic value if no explicit target is given
      next = next ?? !current.current;

      // apply optimistically right away
      onToggle(next);
      current.current = next;

      // clear any pending debounce timer — we'll restart it
      if (timer.current !== null) {
        clearTimeout(timer.current);
      } else {
        // first toggle in this burst: snapshot the pre-burst committed value.
        committed.current = !next; // inverse of the first optimistic step
        setIsPending(true);
      }

      timer.current = setTimeout(() => {
        timer.current = null;

        const final = current.current;
        const previous = committed.current;

        // net-zero burst — the value is back to where we started, skip the call
        if (final === previous) return setIsPending(false);

        _mutate(getVariables(final), { onError });
      }, DEBOUNCE_MS);
    },
    [DEBOUNCE_MS, onToggle, getVariables, _mutate],
  );

  return { mutate, isPending };
};
