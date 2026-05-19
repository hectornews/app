import { ActivityIndicator, Platform, type ActivityIndicatorProps } from "react-native";

import { useCSSVariables } from "~/hooks";

export default function Spinner(props: ActivityIndicatorProps) {
  const colors = useCSSVariables({
    ios: "--color-on-surface-ghost",
    android: "--color-accent",
  });
  return (
    <ActivityIndicator
      color={Platform.select({
        ios: colors.ios as string,
        android: colors.android as string,
      })}
      {...props}
    />
  );
}
