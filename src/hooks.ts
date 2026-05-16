import { useMemo } from "react";
import { useColorScheme } from "react-native";
import {
  DarkTheme as NavigationDarkTheme,
  DefaultTheme as NavigationDefaultTheme,
} from "@react-navigation/native";
import type { ClassValue } from "clsx";
import { useCSSVariable, useResolveClassNames } from "uniwind";

export const useClassNameStyle = (...inputs: ClassValue[]) => {
  return useResolveClassNames(cn(...inputs));
};

type VariableToCamelCase<S extends string> = S extends `--${infer Rest}`
  ? VariableToCamelCase<Rest>
  : S extends `-${infer Rest}`
    ? VariableToCamelCase<Rest>
    : S extends `${infer Head}-${infer Tail}`
      ? `${Head}${Capitalize<VariableToCamelCase<Tail>>}`
      : S;

type UseStyleVariables<T extends string[]> = {
  [K in T[number] as VariableToCamelCase<K>]: string | number;
};

export const useThemeVariables = <T extends string[]>(...variables: T): UseStyleVariables<T> => {
  const values = useCSSVariable(variables as string[]);
  return variables.reduce(
    (result, variable, index) => {
      const key = variable.replace(/^--/, "").replace(/-+/g, " ").camelcase();
      result[key] = values[index]!;
      return result;
    },
    {} as Record<string, string | number>,
  ) as UseStyleVariables<T>;
};

export const useNavigationTheme = () => {
  const scheme = useColorScheme();

  const theme = useThemeVariables(
    "--color-surface-primary",
    "--color-on-surface-primary",
    "--color-outline",
    "--color-accent",
    "--color-red-500",
  );

  return useMemo(() => {
    return {
      ...(scheme === "dark" ? NavigationDarkTheme : NavigationDefaultTheme),
      colors: {
        primary: theme.colorAccent as string,
        background: theme.colorSurfacePrimary as string,
        card: theme.colorSurfacePrimary as string,
        text: theme.colorOnSurfacePrimary as string,
        border: theme.colorOutline as string,
        notification: theme.colorRed500 as string,
      },
    };
  }, [scheme, theme]);
};
