import { Touchable, type TouchableProps } from "react-native-gesture-handler";
import * as Haptics from "expo-haptics";
import { withUniwind } from "uniwind";

import { useMergedProps } from "~/utils";

const StyledTouchable = withUniwind(Touchable);

export default function StyledTouchableHaptics({
  haptics,
  ...props
}: TouchableProps & { haptics?: Haptics.ImpactFeedbackStyle }) {
  props = useMergedProps(props, {
    onPress: () => {
      if (haptics !== undefined) {
        Haptics.impactAsync(haptics);
      }
    },
  });
  return <StyledTouchable animationDuration={{ in: 100, out: 150 }} {...props} />;
}
