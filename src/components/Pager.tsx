import React, { useImperativeHandle, useRef } from "react";
import { Pressable, View } from "react-native";
import PagerView, { type PagerViewProps } from "react-native-pager-view";
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  type SharedValue,
} from "react-native-reanimated";

import { useColorVariables, useMergedProps } from "~/utils";

export type PagerHandle = {
  offsetX: SharedValue<number>;
  getPagerView: () => PagerView;
};

export default function Pager({
  ref,
  children,
  ...props
}: PagerViewProps & { ref: React.Ref<PagerHandle> }) {
  const pager = useRef<PagerView>(null);
  const offsetX = useSharedValue(0);

  props = useMergedProps(props, {
    onPageScroll: ({ nativeEvent: { position, offset } }) => {
      offsetX.set(position + offset);
    },
  });

  useImperativeHandle(ref, () => ({
    offsetX,
    getPagerView: () => pager.current!,
  }));

  return (
    <PagerView ref={pager} {...props}>
      {children}
    </PagerView>
  );
}

PagerHeader.HEIGHT = 38;
Pager.Header = PagerHeader;

function PagerHeader<T extends string>({
  ref,
  labels,
  onValueChange,
}: {
  ref: React.RefObject<PagerHandle | null>;
  labels: Record<T, string>;
  onValueChange: (value: T) => void;
}) {
  const pager = ref.current!;
  const keys = Object.keys(labels) as T[];

  const layouts = useSharedValue<Record<T, { x: number; width: number }>>(
    keys.reduce(
      (value, k) => ({ ...value, [k]: { x: 0, width: 0 } }),
      {} as Record<T, { x: number; width: number }>,
    ),
  );

  const indicatorStyle = useAnimatedStyle(() => {
    const lo = Math.floor(pager.offsetX.get());
    const hi = Math.min(lo + 1, keys.length - 1);
    const delta = pager.offsetX.get() - lo;

    const from = layouts.get()[keys[lo]!];
    const to = layouts.get()[keys[hi]!];

    return {
      transform: [{ translateX: from.x + (to.x - from.x) * delta + 18 }],
      width: from.width + (to.width - from.width) * delta - 36,
    };
  });

  return (
    <View
      className="grow flex-row items-stretch justify-around"
      style={{ height: PagerHeader.HEIGHT }}>
      {keys.map((key, index) => (
        <Pressable
          key={key}
          className="grow items-center justify-center"
          onLayout={({ nativeEvent: { layout } }) => {
            layouts.modify((value) => {
              "worklet";
              value[key] = layout;
              return value;
            });
          }}
          onPress={() => onValueChange(key)}>
          <PagerHeaderLabel ref={ref} index={index} label={labels[key]} />
        </Pressable>
      ))}
      <Animated.View
        className="border-accent absolute bottom-0 left-0 border-b-2"
        style={indicatorStyle}
      />
    </View>
  );
}

const PagerHeaderLabel = ({
  ref,
  index,
  label,
}: {
  ref: React.RefObject<PagerHandle | null>;
  index: number;
  label: string;
}) => {
  const pager = ref.current!;
  const colors = useColorVariables();
  const astyle = useAnimatedStyle(() => {
    const progress = Math.max(0, 1 - Math.abs(pager.offsetX.get() - index));
    const colorsRange = [colors.ghostOnSurface, colors.primaryOnSurface];
    return { color: interpolateColor(progress, [0, 1], colorsRange) };
  });
  return (
    <Animated.Text className="text-base font-medium" style={astyle}>
      {label}
    </Animated.Text>
  );
};
