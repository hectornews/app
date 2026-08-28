import { type TouchableProps } from "react-native-gesture-handler";
import { type ImpactFeedbackStyle } from "expo-haptics";
import { type LucideIcon } from "lucide-react-native";

import { useColorVariables } from "~/utils";

import Touchable from "./Touchable";

export default function IconActionButton({
  Icon,
  size = 20,
  haptics,
  ...props
}: {
  Icon: LucideIcon;
  size?: number;
  haptics?: ImpactFeedbackStyle;
} & Omit<TouchableProps, "children">) {
  const colors = useColorVariables();
  return (
    <Touchable activeScale={0.8} haptics={haptics} {...props}>
      <Icon size={size} color={colors.secondaryOnSurface} />
    </Touchable>
  );
}
