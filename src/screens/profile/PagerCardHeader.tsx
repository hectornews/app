import React, { useImperativeHandle, type ReactNode } from "react";
import Animated, {
  clamp,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  type SharedValue,
} from "react-native-reanimated";
import { atom, useAtom, type Atom } from "jotai";

import { Tag } from "~/client/models";
import Pager, { type PagerHandle } from "~/components/Pager";

import { type ListHandle } from "./List";

const MemoizedPagerHeader = React.memo<typeof Pager.Header<Tag>>(Pager.Header);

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
  $lists,
  value,
  onValueChange,
}: {
  children: ReactNode;
  ref: React.Ref<PagerCardHeaderHandle>;
  $pager: React.RefObject<PagerHandle | null>;
  $lists: React.RefObject<Record<Tag, ListHandle | null>>;
  value: Tag;
  onValueChange: (index: number, value: Tag) => void;
}) {
  const $cardHeight = atom(0);
  const [cardHeight, setCardHeight] = useAtom($cardHeight);
  const height = cardHeight + Pager.Header.HEIGHT;

  const list = $lists.current[value];

  const deltaY = useSharedValue(0);

  useImperativeHandle($header, () => ({
    $cardHeight,
    deltaY,
  }));

  useAnimatedReaction(
    () => ({ tag: value, offsetY: list?.offsetY.get() ?? 0 }),
    (current, previous) => {
      if (previous?.tag !== current.tag) return;
      const diff = current.offsetY - previous.offsetY; // diff > 0 means scrolling down
      if (diff > 0 || current.offsetY + height < cardHeight) {
        deltaY.set(clamp(deltaY.get() + diff, 0, cardHeight));
      }
    },
  );

  const topCardStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -deltaY.get() }],
  }));

  const pagerHeaderStyle = useAnimatedStyle(() => ({
    top: cardHeight,
    transform: [{ translateY: -deltaY.get() }],
  }));

  return (
    <>
      <Animated.View
        style={topCardStyle}
        className="absolute top-0 right-0 left-0 z-10"
        onLayout={({ nativeEvent: { layout } }) => setCardHeight(layout.height)}>
        {children}
      </Animated.View>
      <Animated.View
        style={pagerHeaderStyle}
        className="bg-surface-primary border-b-hairline border-b-outline absolute right-0 left-0 z-20">
        <MemoizedPagerHeader
          ref={$pager}
          labels={TAG_LABELS}
          value={value}
          onValueChange={onValueChange}
        />
      </Animated.View>
    </>
  );
}
