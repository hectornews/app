import { Text, View } from "react-native";
import { useNavigation, useTheme } from "@react-navigation/native";
import { ArrowLeftIcon } from "lucide-react-native";

import { useColorVariables } from "~/utils";

import PressableScale from "./primitives/PressableScale";

export const DEFAULT_HEIGHT = 48;

export const HeaderBackButton = () => {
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

export const HeaderTitle = ({ title, centered }: { title: string; centered?: boolean }) => {
  const theme = useTheme();
  return (
    <View className={cn(centered && "absolute inset-0 flex items-center justify-center")}>
      <Text className="text-xl font-medium" style={{ color: theme.colors.text }}>
        {title}
      </Text>
    </View>
  );
};

export default function Header({
  title,
  titleCentered = true,
  height = DEFAULT_HEIGHT,
  Left,
}: {
  title: string;
  titleCentered?: boolean;
  height?: number;
  Left?: React.ReactNode;
}) {
  const theme = useTheme();
  return (
    <View
      className="border-b-hairline pt-safe w-full"
      style={{
        borderColor: theme.colors.border,
        backgroundColor: theme.colors.card,
      }}>
      <View className="flex-row items-center justify-between px-4 py-2.5" style={{ height }}>
        <View className={cn("grow flex-row items-center", !titleCentered && "gap-2")}>
          <HeaderBackButton />
          <HeaderTitle title={title} centered={titleCentered} />
        </View>
        {Left}
      </View>
    </View>
  );
}
