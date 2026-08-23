import { type ReactNode } from "react";
import { Text, View, type TextProps, type ViewProps } from "react-native";
import { useNavigation, useTheme } from "@react-navigation/native";
import { ArrowLeftIcon, XIcon } from "lucide-react-native";

import { useColorVariables } from "~/utils";

import { Touchable } from "./primitives";

StackHeader.HEIGHT = 52;

StackHeader.BackButton = function StackHeaderBackButton({ pop = false }: { pop?: boolean }) {
  const navigation = useNavigation<any>();
  const colors = useColorVariables();
  const Icon = pop ? XIcon : ArrowLeftIcon;
  return (
    <Touchable
      hitSlop={{
        top: 8,
        bottom: 8,
        left: 16,
        right: 8,
      }}
      activeScale={0.8}
      onPress={() => (pop ? navigation.pop() : navigation.goBack())}
      className="items-center justify-center">
      <Icon size={26} color={colors.secondaryOnSurface} />
    </Touchable>
  );
};

StackHeader.Title = function StackHeaderTitle({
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
        className={cn("text-xl font-medium", className)}
        style={[{ color: theme.colors.text }, style]}
        {...props}>
        {children}
      </Text>
    </View>
  );
};

StackHeader.Content = function StackHeaderContent({ children }: { children: ReactNode }) {
  return (
    <View
      className="flex-row items-center justify-between px-4"
      style={{ height: StackHeader.HEIGHT }}>
      {children}
    </View>
  );
};

StackHeader.LeftGroup = function StackHeaderLeftGroup({ children }: { children: ReactNode }) {
  return <View className="grow flex-row items-center gap-2">{children}</View>;
};

StackHeader.RightActions = function StackHeaderRightActions({ children }: { children: ReactNode }) {
  return <View className="flex-row items-center gap-2.5">{children}</View>;
};

export default function StackHeader({ children, className, style, ...props }: ViewProps) {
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
        <StackHeader.Content>
          <StackHeader.LeftGroup>
            <StackHeader.BackButton />
          </StackHeader.LeftGroup>
          <StackHeader.Title centered={true}>{children}</StackHeader.Title>
        </StackHeader.Content>
      ) : (
        children
      )}
    </View>
  );
}
