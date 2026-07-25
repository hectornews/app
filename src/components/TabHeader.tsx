import { type ReactNode } from "react";
import { Text, View } from "react-native";
import { useTheme } from "@react-navigation/native";
import { MenuIcon } from "lucide-react-native";

import { useColorVariables } from "~/utils";

import { useDrawer } from "./Drawer";
import { Touchable } from "./primitives";

TabHeader.HEIGHT = 52;

const TabHeaderMenuButton = () => {
  const drawer = useDrawer();
  const colors = useColorVariables();
  return (
    <Touchable hitSlop={8} activeScale={0.9} onPress={() => drawer.open()}>
      <MenuIcon size={22} color={colors.secondaryOnSurface} />
    </Touchable>
  );
};

export default function TabHeader({ children }: { children: string | ReactNode }) {
  const theme = useTheme();
  return (
    <View
      className="pt-safe border-b-hairline z-50 w-full"
      style={{
        borderColor: theme.colors.border,
        backgroundColor: theme.colors.card,
      }}>
      <View className="flex-row items-center gap-2.5 px-4" style={{ height: TabHeader.HEIGHT }}>
        <TabHeaderMenuButton />
        {typeof children === "string" ? (
          <Text className="text-3xl font-bold" style={{ color: theme.colors.text }}>
            {children}
          </Text>
        ) : (
          children
        )}
      </View>
    </View>
  );
}
