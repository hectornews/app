import { type ReactNode } from "react";
import { Text, View } from "react-native";
import { useNavigation, useTheme } from "@react-navigation/native";
import { ArrowLeftIcon } from "lucide-react-native";

import { useColorVariables } from "~/utils";

import { PressableScale } from "./primitives";

StackHeader.HEIGHT = 52;

const StackHeaderBackButton = () => {
  const navigation = useNavigation();
  const colors = useColorVariables();
  return (
    <PressableScale
      hitSlop={{
        top: 8,
        bottom: 8,
        left: 16,
        right: 8,
      }}
      activeScale={0.8}
      onPress={() => navigation.goBack()}
      className="items-center justify-center">
      <ArrowLeftIcon size={26} color={colors.secondaryOnSurface} />
    </PressableScale>
  );
};

const StackHeaderTitle = ({ children, centered }: { children: string; centered?: boolean }) => {
  const theme = useTheme();
  return (
    <View className={cn(centered && "absolute inset-0 flex items-center justify-center")}>
      <Text className="text-xl font-medium" style={{ color: theme.colors.text }}>
        {children}
      </Text>
    </View>
  );
};

export default function StackHeader({
  children,
  centered = true,
  Actions,
}: {
  children: string;
  centered?: boolean;
  Actions?: ReactNode;
}) {
  const theme = useTheme();
  return (
    <View
      className="border-b-hairline pt-safe z-50 w-full"
      style={{
        borderColor: theme.colors.border,
        backgroundColor: theme.colors.card,
      }}>
      <View
        className="flex-row items-center justify-between px-4"
        style={{ height: StackHeader.HEIGHT }}>
        <View className={cn("grow flex-row items-center", !centered && "gap-2")}>
          <StackHeaderBackButton />
          <StackHeaderTitle centered={centered}>{children}</StackHeaderTitle>
        </View>
        <View className="flex-row items-center gap-2.5">{Actions}</View>
      </View>
    </View>
  );
}
