import React, { useMemo, useRef, useState } from "react";
import { useAnimatedReaction, withTiming } from "react-native-reanimated";

import Pager, { type PagerHandle } from "~/components/Pager";
import { Header, List } from "~/screens/homefeed";
import { type HeaderHandle } from "~/screens/homefeed/Header";
import { type ListHandle } from "~/screens/homefeed/List";
import { useSetNavigationOptions, useTabPressEffect } from "~/utils";
import { Feed } from "~/utils/feeds";
import { Filter } from "~/utils/filter";

const MemoizedPager = React.memo(Pager);

const FEEDS: Feed[] = Object.values(Feed);

export default function HomeScreen() {
  const [index, setIndex] = useState(0);
  const [filter, setFilter] = useState<Filter>(Filter.All);

  const feed = useMemo(() => FEEDS[index], [index]);

  const $header = useRef<HeaderHandle>(null);
  const $pager = useRef<PagerHandle>(null);
  const $lists = useRef<Record<Feed, ListHandle | null>>(
    FEEDS.reduce(
      (value, feed) => ({ ...value, [feed]: null }),
      {} as Record<Feed, ListHandle | null>,
    ),
  );

  const header = $header.current;
  const pager = $pager.current;
  const list = $lists.current[feed];

  // immediately show header when switching feeds
  useAnimatedReaction(
    () => pager?.offsetX.get(),
    () => {
      if ((header?.deltaY.get() ?? 0) > 0) {
        header?.deltaY.set(withTiming(0, { duration: 200 }));
      }
    },
  );

  const handleFeedChange = (index: number, _feed: Feed) => {
    const ref = $pager.current?.getPagerView();
    ref?.setPage(index);
    setIndex(index);
  };

  useSetNavigationOptions({
    header: () => (
      <Header
        ref={$header}
        $pager={$pager}
        feed={feed}
        filter={filter}
        onFeedChange={handleFeedChange}
        onFilterChange={setFilter}
      />
    ),
  });

  useTabPressEffect(() => {
    const ref = list?.getFlashListRef();
    ref?.scrollToOffset({
      offset: -Header.HEIGHT,
      animated: true,
    });
  });

  return (
    <MemoizedPager
      ref={$pager}
      style={{ flex: 1 }}
      onPageSelected={({ nativeEvent: { position } }) => {
        setIndex(position);
      }}>
      {useMemo(
        () =>
          FEEDS.map((f) => (
            <List
              ref={(ref) => {
                $lists.current[f] = ref!;
              }}
              $header={$header}
              key={f}
              feed={f}
              filter={filter}
              active={feed === f}
            />
          )),
        [feed, filter],
      )}
    </MemoizedPager>
  );
}
