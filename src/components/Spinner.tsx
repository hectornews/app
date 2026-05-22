import { ActivityIndicator, Platform, type ActivityIndicatorProps } from "react-native";

import { useColorVariables } from "~/hooks";

export default function Spinner(props: ActivityIndicatorProps) {
  const colors = useColorVariables();
  return (
    <ActivityIndicator
      color={Platform.select({
        ios: colors.ghostOnSurface,
        android: colors.accent,
      })}
      {...props}
    />
  );
}
