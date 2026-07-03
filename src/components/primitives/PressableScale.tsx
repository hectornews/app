import { Pressable, type PressableProps } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

import { useMergedProps } from "~/utils";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export default function PressableScale({
  activeScale = 0.9,
  duration = 100,
  style,
  children,
  ...props
}: PressableProps & {
  activeScale?: number;
  duration?: number;
  asChild?: boolean;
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
    <AnimatedPressable {...props} style={[astyle, style]}>
      {(state) => (typeof children === "function" ? children(state) : children)}
    </AnimatedPressable>
  );
}
