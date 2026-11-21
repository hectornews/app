import { Platform } from "react-native";
import { Touchable, type TouchableProps } from "react-native-gesture-handler";
import * as Haptics from "expo-haptics";
import { withUniwind } from "uniwind";

import { useMergedProps } from "~/utils";

const StyledTouchable = withUniwind(Touchable);

export default function StyledTouchableHaptics({
  ios_haptics,
  ...props
}: TouchableProps & { ios_haptics?: Haptics.ImpactFeedbackStyle }) {
  props = useMergedProps(props, {
    className: "shrink",
    onPress: () => {
      if (ios_haptics !== undefined && Platform.OS === "ios") {
        Haptics.impactAsync(ios_haptics);
      }
    },
  });
  return <StyledTouchable animationDuration={{ in: 100, out: 150 }} {...props} />;
}
