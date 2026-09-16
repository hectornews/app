import { type TouchableProps } from "react-native-gesture-handler";
import { type ImpactFeedbackStyle } from "expo-haptics";
import { type LucideIcon } from "lucide-react-native";

import { useColorVariables } from "~/utils";

import Touchable from "./Touchable";

export default function IconToggleButton({
  Icon,
  size = 20,
  color,
  active,
  ios_activeHaptics,
  ...props
}: {
  Icon: LucideIcon;
  size?: number;
  color: string;
  active: boolean;
  ios_activeHaptics?: ImpactFeedbackStyle;
} & Omit<TouchableProps, "children">) {
  const colors = useColorVariables();
  return (
    <Touchable
      activeOpacity={0.75}
      ios_haptics={!active ? ios_activeHaptics : undefined}
      {...props}>
      <Icon
        size={size}
        color={active ? color : colors.secondaryOnSurface}
        fill={active ? color : "transparent"}
      />
    </Touchable>
  );
}
