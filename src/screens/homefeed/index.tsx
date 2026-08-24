import React, { useMemo, useRef, useState } from "react";

import Pager, { type PagerHandle } from "~/components/Pager";
import { type HeaderHandle } from "~/screens/homefeed/Header";
import { type ListHandle } from "~/screens/homefeed/List";
import { useSetNavigationOptions, useTabPressEffect } from "~/utils";
import { Feed } from "~/utils/feeds";
import { Filter } from "~/utils/filter";

import Header from "./Header";
import List from "./List";

const FEEDS: readonly Feed[] = Object.values(Feed);

const MemoizedPager = React.memo(Pager);

export default function HomeScreen() {
  const [feed, setFeed] = useState<Feed>(Feed.Top);
  const [filter, setFilter] = useState<Filter>(Filter.All);

  const $header = useRef<HeaderHandle>(null);
  const $pager = useRef<PagerHandle>(null);
  const $lists = useRef<Record<Feed, ListHandle | null>>(
    FEEDS.reduce(
      (value, feed) => ({ ...value, [feed]: null }),
      {} as Record<Feed, ListHandle | null>,
    ),
  );

  const handleFeedChange = (index: number) => {
    const ref = $pager.current?.getPagerView();
    ref?.setPage(index);
  };

  useSetNavigationOptions({
    header: () => (
      <Header
        ref={$header}
        $pager={$pager}
        $lists={$lists}
        feed={feed}
        filter={filter}
        onFeedChange={handleFeedChange}
        onFilterChange={setFilter}
      />
    ),
  });

  useTabPressEffect(() => {
    const list = $lists.current[feed];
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
        setFeed(FEEDS[position]);
      }}>
      {useMemo(
        () =>
          FEEDS.map((f) => (
            <List
              ref={(ref) => {
                $lists.current[f] = ref!;
              }}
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
