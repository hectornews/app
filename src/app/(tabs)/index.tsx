import { useMemo, useRef, useState } from "react";
import { Platform } from "react-native";
import PagerView from "react-native-pager-view";
import {
  clamp,
  useAnimatedScrollHandler,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { type FlashListRef } from "@shopify/flash-list";

import type { Story } from "~/client/models";
import { useSetNavigationOptions, useTabPressEffect } from "~/hooks";
import { Feed, FEEDS, Filter, Header, List } from "~/screens/homefeed";
import { HEIGHT as HEADER_HEIGHT } from "~/screens/homefeed/Header";

export default function HomeScreen() {
  const [feed, setFeed] = useState<Feed>(Feed.Top);
  const [filter, setFilter] = useState<Filter>(Filter.All);

  const pager = useRef<PagerView>(null);
  const lists = useRef<Record<Feed, FlashListRef<Story> | null>>({
    [Feed.Top]: null,
    [Feed.New]: null,
    [Feed.Best]: null,
    [Feed.Ask]: null,
    [Feed.Show]: null,
    [Feed.Job]: null,
  });

  const offset = useSharedValue(0);
  const delta = useSharedValue(0);

  const handleAnimatedListScroll = useAnimatedScrollHandler({
    onScroll: (event) => {
      const current = event.contentOffset.y + HEADER_HEIGHT;
      const diff = current - offset.get();
      delta.set(current <= 0 ? 0 : clamp(delta.get() + diff, 0, HEADER_HEIGHT));
      offset.set(current);
    },
    // snap header to be either fully visible or not at all
    onEndDrag: (event) => {
      if (offset.get() <= HEADER_HEIGHT) {
        delta.set(withTiming(0, { duration: 200 }));
      } else {
        const velocity = event.velocity?.y ?? 0;
        const hide = Math.abs(velocity) > 200 ? velocity > 0 : delta.get() >= HEADER_HEIGHT / 2;
        delta.set(withTiming(hide ? HEADER_HEIGHT : 0, { duration: 200 }));
      }
    },
  });

  useTabPressEffect(() => {
    lists.current[feed]?.scrollToOffset({
      offset: Platform.OS === "ios" ? -HEADER_HEIGHT : 0,
      animated: true,
    });
  });

  useSetNavigationOptions({
    header: () => (
      <Header
        feed={feed}
        filter={filter}
        delta={delta}
        onFeedChange={(feed) => {
          setFeed(feed); // immediate update
          const p = FEEDS.indexOf(feed);
          pager.current?.setPageWithoutAnimation(p);
        }}
        onFilterChange={setFilter}
      />
    ),
  });

  return (
    <PagerView
      ref={pager}
      style={{ flex: 1 }}
      scrollEnabled={false}
      onPageSelected={({ nativeEvent: { position } }) => {
        setFeed(FEEDS[position]);
      }}>
      {useMemo(
        () =>
          FEEDS.map((f) => (
            <List
              ref={(ref) => {
                lists.current[f] = ref;
              }}
              key={f}
              feed={f}
              filter={filter}
              active={feed === f}
              onAnimatedScroll={Platform.select({ ios: handleAnimatedListScroll })}
            />
          )),
        [feed, filter, handleAnimatedListScroll],
      )}
    </PagerView>
  );
}
