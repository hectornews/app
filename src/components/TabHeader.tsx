import { type ReactNode } from "react";
import { Text, View, type TextProps, type ViewProps } from "react-native";
import { useTheme } from "@react-navigation/native";
import { MenuIcon } from "lucide-react-native";

import { useDrawer } from "./Drawer";
import { IconActionButton } from "./primitives";

TabHeader.HEIGHT = 52;

TabHeader.DrawerButton = function TabHeaderDrawerButton() {
  const drawer = useDrawer();
  return <IconActionButton Icon={MenuIcon} size={22} hitSlop={8} onPress={() => drawer.open()} />;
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
