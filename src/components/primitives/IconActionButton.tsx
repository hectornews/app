import type { ColorValue } from "react-native";
import { type TouchableProps } from "react-native-gesture-handler";
import { useIsFocused } from "@react-navigation/native";
import { type ImpactFeedbackStyle } from "expo-haptics";
import { type LucideIcon } from "lucide-react-native";

import { useColorVariables } from "~/utils";

import Touchable from "./Touchable";

export default function IconActionButton({
  Icon,
  size = 20,
  color,
  ios_haptics,
  disabled,
  disabledWhenScreenNotFocused = true,
  ...props
}: {
  Icon: LucideIcon;
  size?: number;
  color?: ColorValue;
  ios_haptics?: ImpactFeedbackStyle;
  disabledWhenScreenNotFocused?: boolean;
} & Omit<TouchableProps, "children">) {
  const isFocused = useIsFocused();
  const colors = useColorVariables();
  return (
    <Touchable
      activeScale={0.8}
      ios_haptics={ios_haptics}
      disabled={disabledWhenScreenNotFocused ? !isFocused || disabled : disabled}
      {...props}>
      <Icon size={size} color={color ?? colors.secondaryOnSurface} />
    </Touchable>
  );
}
