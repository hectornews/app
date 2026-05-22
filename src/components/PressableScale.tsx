import { Pressable, type PressableProps } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

import { useMergedProps } from "~/hooks";

export default function PressableScale({
  activeScale = 0.9,
  duration = 100,
  children,
  ...props
}: PressableProps & {
  activeScale?: number;
  duration?: number;
}) {
  props = useMergedProps(props, {
    onPressIn: () => scale.set(withTiming(activeScale, { duration })),
    onPressOut: () => scale.set(withTiming(1, { duration })),
  });

  const scale = useSharedValue(1);
  const astyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.get() }],
  }));

  return (
    <Pressable {...props}>
      {(state) => (
        <Animated.View style={astyle}>
          {typeof children === "function" ? children(state) : children}
        </Animated.View>
      )}
    </Pressable>
  );
}
