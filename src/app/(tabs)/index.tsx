import { useEffect, useMemo, useRef, useState } from "react";
import { useAnimatedReaction, withTiming } from "react-native-reanimated";
import { useNavigation, useRoute } from "@react-navigation/native";

import Pager, { type PagerHandle } from "~/components/Pager";
import type { TabScreenProps } from "~/navigation";
import { FeedList, Header } from "~/screens/homefeed";
import { type FeedListHandle } from "~/screens/homefeed/FeedList";
import { useSetNavigationOptions, useTabPressEffect } from "~/utils";
import { FEEDS, type Feed } from "~/utils/feeds";
import { Filter } from "~/utils/filter";

export default function HomeScreen() {
  const route = useRoute<TabScreenProps<"Home">["route"]>();
  const navigation = useNavigation<TabScreenProps<"Home">["navigation"]>();

  const [index, setIndex] = useState(0);
  const [filter, setFilter] = useState<Filter>(Filter.All);

  const feed = useMemo(() => FEEDS[index], [index]);

  const pager = useRef<PagerHandle>(null);
  const lists = useRef<Record<Feed, FeedListHandle>>(
    FEEDS.reduce((value, feed) => ({ ...value, [feed]: null }), {} as Record<Feed, FeedListHandle>),
  );

  const list = lists.current[feed];
  const handle = pager.current;

  // immediately show header when switching feeds
  useAnimatedReaction(
    () => handle?.offsetX.get(),
    () => {
      if (list.deltaY.get() > 0) {
        list.deltaY.set(withTiming(0, { duration: 200 }));
      }
    },
  );

  const handleFeedChange = (feed: Feed) => {
    const i = FEEDS.indexOf(feed);
    const ref = pager.current?.getPagerView();
    ref?.setPage(i);
    setIndex(i);
  };

  // set feed on navigation param change
  useEffect(() => {
    const feed = route.params?.feed;
    if (feed) handleFeedChange(feed);
  }, [route.params]);

  // set navigation params on feed change
  useEffect(() => {
    navigation.setParams({ feed });
  }, [navigation, feed]);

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
    <Pager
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
    </Pager>
  );
}
