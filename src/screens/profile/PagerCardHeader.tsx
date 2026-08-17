import React, { useImperativeHandle, useRef, type ReactNode } from "react";
import { View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  type SharedValue,
} from "react-native-reanimated";
import { atom, useAtom, type Atom } from "jotai";

import { Tag } from "~/client/models";
import Pager, { type PagerHandle } from "~/components/Pager";

const TAG_LABELS = {
  [Tag.Stories]: "Stories",
  [Tag.Comments]: "Comments",
};

export type PagerCardHeaderHandle = {
  $cardHeight: Atom<number>;
  deltaY: SharedValue<number>;
};

export default function PagerCardHeader({
  children,
  ref: $header,
  $pager,
  value,
  onValueChange,
}: {
  children: ReactNode;
  ref: React.Ref<PagerCardHeaderHandle>;
  $pager: React.RefObject<PagerHandle | null>;
  value: Tag;
  onValueChange: (value: Tag, index: number) => void;
}) {
  const ref = useRef<View>(null);

  const $cardHeight = atom(0);
  const [cardHeight, setCardHeight] = useAtom($cardHeight);

  const deltaY = useSharedValue(-Infinity);

  const topCardStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -deltaY.get() }],
  }));
  const pagerHeaderStyle = useAnimatedStyle(() => ({
    top: cardHeight,
    transform: [{ translateY: -deltaY.get() }],
  }));

  useImperativeHandle($header, () => ({
    $cardHeight,
    deltaY,
  }));

  return (
    <View ref={ref}>
      <Animated.View
        style={topCardStyle}
        className="absolute top-0 right-0 left-0 z-10"
        onLayout={({ nativeEvent: { layout } }) => setCardHeight(layout.height)}>
        {children}
      </Animated.View>
      <Animated.View
        style={pagerHeaderStyle}
        className="bg-surface-primary border-b-hairline border-b-outline absolute right-0 left-0 z-20">
        <Pager.Header
          ref={$pager}
          labels={TAG_LABELS}
          value={value}
          onValueChange={onValueChange}
        />
      </Animated.View>
    </View>
  );
}
