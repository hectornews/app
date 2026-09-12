import React, { useImperativeHandle, useMemo, type ReactNode } from "react";
import Animated, {
  clamp,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  type SharedValue,
} from "react-native-reanimated";
import { atom, useAtom, type Atom } from "jotai";
import { BookOpenTextIcon, ChevronDownIcon, MessageSquareTextIcon } from "lucide-react-native";

import { Tag, type Profile } from "~/client/models";
import { Menu } from "~/components";
import Pager, { type PagerHandle } from "~/components/Pager";
import { useUser } from "~/store/auth";
import { useColorVariables } from "~/utils";

import { type ListHandle } from "./List";
import { TabList } from "./tablist";

const MemoizedPagerHeader = React.memo<typeof Pager.Header<TabList>>(Pager.Header);

export type PagerCardHeaderHandle = {
  $cardHeight: Atom<number>;
  deltaY: SharedValue<number>;
};

export default function PagerCardHeader({
  children,
  ref: $header,
  $pager,
  $lists,
  profile,
  tablist,
  tag,
  onTabListChange,
  onTagChange,
}: {
  children: ReactNode;
  ref: React.Ref<PagerCardHeaderHandle>;
  $pager: React.RefObject<PagerHandle | null>;
  $lists: React.RefObject<Record<TabList, ListHandle | null>>;
  profile: Profile;
  tablist: TabList;
  tag: Tag;
  onTabListChange: (index: number, value: TabList) => void;
  onTagChange: (tag: Tag) => void;
}) {
  const user = useUser();

  const $cardHeight = useMemo(() => atom(0), []);
  const [cardHeight, setCardHeight] = useAtom($cardHeight);
  const height = cardHeight + Pager.Header.HEIGHT;

  const list = $lists.current[tablist];

  const deltaY = useSharedValue(0);

  useImperativeHandle($header, () => ({
    $cardHeight,
    deltaY,
  }));

  useAnimatedReaction(
    () => ({ tablist, offsetY: list?.offsetY.get() ?? 0 }),
    (current, previous) => {
      if (previous?.tablist !== current.tablist) return;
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

  const colors = useColorVariables();

  return (
    <>
      <Animated.View
        style={topCardStyle}
        className="bg-surface-primary absolute top-0 right-0 left-0 z-10"
        onLayout={({ nativeEvent: { layout } }) => setCardHeight(layout.height)}>
        {children}
      </Animated.View>
      <Animated.View
        style={pagerHeaderStyle}
        className="bg-surface-primary border-b-hairline border-b-outline absolute right-0 left-0 z-10 flex-row items-end">
        <MemoizedPagerHeader ref={$pager} value={tablist} onValueChange={onTabListChange}>
          <Pager.Header.Button label="Submissions" value={TabList.Submissions} />
          <Pager.Header.Button label="Favorites" value={TabList.Favorites} />
          {user?.username === profile.id && (
            <Pager.Header.Button label="Upvotes" value={TabList.Upvoted} />
          )}
        </MemoizedPagerHeader>
        <Menu>
          <Menu.Button className="mr-1.5 mb-1.5 size-7.5 rounded-lg">
            <ChevronDownIcon size={18} color={colors.secondaryOnSurface} />
          </Menu.Button>
          <Menu.Modal>
            <Menu.Item
              key={Tag.Stories}
              Icon={BookOpenTextIcon}
              label="Stories"
              checked={tag === Tag.Stories}
              onPress={() => onTagChange(Tag.Stories)}
            />
            <Menu.Item
              key={Tag.Comments}
              Icon={MessageSquareTextIcon}
              label="Comments"
              checked={tag === Tag.Comments}
              onPress={() => onTagChange(Tag.Comments)}
            />
          </Menu.Modal>
        </Menu>
      </Animated.View>
    </>
  );
}
