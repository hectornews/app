import { useEffect, useMemo, useRef, useState } from "react";
import PagerView from "react-native-pager-view";
import {
  clamp,
  useAnimatedScrollHandler,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useNavigation, useRoute } from "@react-navigation/native";
import { type FlashListRef } from "@shopify/flash-list";

import { type Story } from "~/client";
import type { TabScreenProps } from "~/navigation";
import { Header, List } from "~/screens/homefeed";
import { HEIGHT as HEADER_HEIGHT } from "~/screens/homefeed/Header";
import { useSetNavigationOptions, useTabPressEffect } from "~/utils";
import { Feed, FEEDS } from "~/utils/feeds";
import { Filter } from "~/utils/filter";

export default function HomeScreen() {
  const [feed, setFeed] = useState<Feed>(Feed.Top);
  const [filter, setFilter] = useState<Filter>(Filter.All);

  const pager = useRef<PagerView>(null);
  const lists = useRef<Partial<Record<Feed, FlashListRef<Story> | null>>>({});

  // FIXME: manage these individually per page instead of shared across all pages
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
      offset: -HEADER_HEIGHT,
      animated: true,
    });
  });

  const handleFeedChange = (feed: Feed) => {
    setFeed(feed);
    const p = FEEDS.indexOf(feed);
    pager.current?.setPageWithoutAnimation(p);
  };

  useSetNavigationOptions({
    header: () => (
      <Header
        feed={feed}
        filter={filter}
        delta={delta}
        onFeedChange={handleFeedChange}
        onFilterChange={setFilter}
      />
    ),
  });

  const route = useRoute<TabScreenProps<"Home">["route"]>();
  const navigation = useNavigation<TabScreenProps<"Home">["navigation"]>();

  // set feed on navigation param change
  useEffect(() => {
    const feed = route.params?.feed;
    if (feed) handleFeedChange(feed);
  }, [route.params]);

  // set navigation params on feed change
  useEffect(() => {
    navigation.setParams({ feed });
  }, [navigation, feed]);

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
              onAnimatedScroll={handleAnimatedListScroll}
            />
          )),
        [feed, filter, handleAnimatedListScroll],
      )}
    </PagerView>
  );
}
