import { type ReactNode } from "react";
import { Text, View, type TextProps, type ViewProps } from "react-native";
import { useTheme } from "@react-navigation/native";
import { MenuIcon } from "lucide-react-native";

import { useColorVariables } from "~/utils";

import { useDrawer } from "./Drawer";
import { Touchable } from "./primitives";

TabHeader.HEIGHT = 52;

TabHeader.DrawerButton = function TabHeaderDrawerButton() {
  const drawer = useDrawer();
  const colors = useColorVariables();
  return (
    <Touchable hitSlop={8} activeScale={0.9} onPress={() => drawer.open()}>
      <MenuIcon size={22} color={colors.secondaryOnSurface} />
    </Touchable>
  );
};

TabHeader.Title = function TabHeaderTitle({
  children,
  centered = false,
  className,
  style,
  ...props
}: {
  centered?: boolean;
} & TextProps) {
  const theme = useTheme();
  return (
    <View className={cn(centered && "absolute inset-0 flex items-center justify-center")}>
      <Text
        className={cn("text-2xl font-bold", className)}
        style={[{ color: theme.colors.text }, style]}
        {...props}>
        {children}
      </Text>
    </View>
  );
};

TabHeader.Content = function TabHeaderContent({ children }: { children: ReactNode }) {
  return (
    <View className="flex-row items-center gap-2.5 px-4" style={{ height: TabHeader.HEIGHT }}>
      {children}
    </View>
  );
};

export default function TabHeader({ children, className, style, ...props }: ViewProps) {
  const theme = useTheme();
  return (
    <View
      className={cn("pt-safe border-b-hairline z-50 w-full", className)}
      style={[
        {
          borderColor: theme.colors.border,
          backgroundColor: theme.colors.card,
        },
        style,
      ]}
      {...props}>
      {typeof children === "string" ? (
        <TabHeader.Content>
          <TabHeader.DrawerButton />
          <TabHeader.Title>{children}</TabHeader.Title>
        </TabHeader.Content>
      ) : (
        children
      )}
    </View>
  );
}
