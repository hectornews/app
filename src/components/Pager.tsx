import React, { useImperativeHandle, useRef } from "react";
import { Pressable, Text, View } from "react-native";
import PagerView, { type PagerViewProps } from "react-native-pager-view";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  type SharedValue,
} from "react-native-reanimated";

import { useMergedProps } from "~/utils";

export type PagerHandle = {
  offsetX: SharedValue<number>;
  getPagerView: () => PagerView;
};

PagerHeader.HEIGHT = 36;
Pager.Header = PagerHeader;

function PagerHeader<K extends Record<T, string>, T extends string>({
  ref,
  labels,
  value,
  onValueChange,
}: {
  ref: React.RefObject<PagerHandle | null>;
  labels: K;
  value: T;
  onValueChange: (value: T) => void;
}) {
  const keys = Object.keys(labels) as T[];

  const layouts = useSharedValue<Record<T, { x: number; width: number }>>(
    keys.reduce(
      (value, k) => ({ ...value, [k]: { x: 0, width: 0 } }),
      {} as Record<T, { x: number; width: number }>,
    ),
  );

  const pager = ref.current!;

  const astyle = useAnimatedStyle(() => {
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
      {keys.map((key) => (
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
          <Text
            className={cn(
              "text-base font-medium",
              value === key ? "text-on-surface-primary" : "text-on-surface-secondary",
            )}>
            {labels[key]}
          </Text>
        </Pressable>
      ))}
      <Animated.View className="border-accent absolute bottom-0 left-0 border-b-2" style={astyle} />
    </View>
  );
}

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
