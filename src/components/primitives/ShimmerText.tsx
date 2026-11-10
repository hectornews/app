import { useEffect } from "react";
import { Text, type TextProps } from "react-native";
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import MaskedView from "@react-native-masked-view/masked-view";

import { useColorVariables } from "~/utils";

export default function ShimmerText({
  duration = 1000,
  baseColor: _baseColor,
  highlightColor: _highlightColor,
  children,
  onLayout,
  ...props
}: TextProps & {
  duration?: number;
  baseColor?: string;
  highlightColor?: string;
}) {
  const colors = useColorVariables();
  const baseColor = _baseColor ?? colors.ghostOnSurface;
  const highlightColor = _highlightColor ?? colors.secondaryOnSurface;

  const width = useSharedValue(0);
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.set(withRepeat(withTiming(1, { duration, easing: Easing.linear }), -1, false));
    return () => cancelAnimation(progress);
  }, [progress, duration]);

  // sweep the gradient band from fully off the left edge to fully off the right edge
  const bandStyle = useAnimatedStyle(() => ({
    width: width.get(),
    transform: [{ translateX: (progress.get() * 2 - 1) * width.get() }],
  }));

  const linearGradient = `linear-gradient(90deg, ${baseColor}, ${highlightColor}, ${baseColor})`;

  return (
    <MaskedView
      maskElement={
        <Text {...props} style={[props.style, { color: "black" }]}>
          {children}
        </Text>
      }>
      <Text
        {...props}
        style={[props.style, { color: baseColor }]}
        onLayout={(event) => {
          width.set(event.nativeEvent.layout.width);
          onLayout?.(event);
        }}>
        {children}
      </Text>
      <Animated.View
        className="absolute inset-0" // absolute fill
        style={[bandStyle, { experimental_backgroundImage: linearGradient }]}
      />
    </MaskedView>
  );
}
