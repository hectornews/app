import { type ReactNode } from "react";
import { Text, View, type TextProps, type ViewProps } from "react-native";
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
  ...props
}: {
  centered?: boolean;
} & TextProps) {
  return (
    <View className={cn(centered && "absolute inset-0 flex items-center justify-center")}>
      <Text className={cn("text-on-surface-primary text-2xl font-bold", className)} {...props}>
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

export default function TabHeader({ children, className, ...props }: ViewProps) {
  return (
    <View
      className={cn(
        "pt-safe border-b-hairline border-b-outline bg-surface-primary z-50 w-full",
        className,
      )}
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
