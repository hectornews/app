import { memo, useMemo, useRef, useState } from "react";
import { useAnimatedReaction, withTiming } from "react-native-reanimated";

import Pager, { type PagerHandle } from "~/components/Pager";
import { FeedList, Header } from "~/screens/homefeed";
import { type FeedListHandle } from "~/screens/homefeed/FeedList";
import { useSetNavigationOptions, useTabPressEffect } from "~/utils";
import { Feed } from "~/utils/feeds";
import { Filter } from "~/utils/filter";

const MemoizedPager = memo(Pager);

const FEEDS: Feed[] = Object.values(Feed);

export default function HomeScreen() {
  const [index, setIndex] = useState(0);
  const [filter, setFilter] = useState<Filter>(Filter.All);

  const feed = useMemo(() => FEEDS[index], [index]);

  const pager = useRef<PagerHandle>(null);
  const lists = useRef<Record<Feed, FeedListHandle | null>>(
    FEEDS.reduce(
      (value, feed) => ({ ...value, [feed]: null }),
      {} as Record<Feed, FeedListHandle | null>,
    ),
  );

  const list = lists.current[feed];
  const handle = pager.current;

  // immediately show header when switching feeds
  useAnimatedReaction(
    () => handle?.offsetX.get(),
    () => {
      if ((list?.deltaY.get() ?? 0) > 0) {
        list?.deltaY.set(withTiming(0, { duration: 200 }));
      }
    },
  );

  const handleFeedChange = (feed: Feed) => {
    const i = FEEDS.indexOf(feed);
    const ref = pager.current?.getPagerView();
    ref?.setPage(i);
    setIndex(i);
  };

  useTabPressEffect(() => {
    const list = lists.current[feed];
    const ref = list?.getFlashListRef();
    ref?.scrollToOffset({
      offset: -Header.HEIGHT,
      animated: true,
    });
  });

  useSetNavigationOptions({
    header: () => (
      <Header
        feed={feed}
        filter={filter}
        pager={pager}
        lists={lists}
        onFeedChange={handleFeedChange}
        onFilterChange={setFilter}
      />
    ),
  });

  return (
    <MemoizedPager
      ref={pager}
      style={{ flex: 1 }}
      onPageSelected={({ nativeEvent: { position } }) => {
        setIndex(position);
      }}>
      {useMemo(
        () =>
          FEEDS.map((f) => (
            <FeedList
              ref={(ref) => {
                lists.current[f] = ref!;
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
