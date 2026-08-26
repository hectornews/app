import { useMemo } from "react";
import { Text } from "react-native";
import type { FlashListRef } from "@shopify/flash-list";

import { useBookmarkListItemsQuery, useReadListItemsQuery } from "~/client/hooks";
import type { FeedItem, Story } from "~/client/models";
import { ItemList } from "~/components";
import { useGetReadsQuery } from "~/store/repository";
import { useFuseSearch } from "~/utils";
import { Filter } from "~/utils/filter";

import { Tab } from "./tab";

export type ListRef = FlashListRef<Story>;

export default function List({
  ref,
  tab,
  search,
  filter = Filter.All,
}: {
  ref: React.Ref<ListRef>;
  tab: Tab;
  search: string;
  filter?: Filter;
}) {
  if (tab === Tab.Bookmarks) return <BookmarksList ref={ref} search={search} filter={filter} />;
  if (tab === Tab.History) return <HistoryList ref={ref} search={search} />;
}

function BookmarksList({
  ref,
  search,
  filter,
}: {
  ref: React.Ref<ListRef>;
  search: string;
  filter: Filter;
}) {
  const query = useBookmarkListItemsQuery();
  const { data: allItems = [] } = query;

  const { data: reads } = useGetReadsQuery(allItems.map((item) => item.id));

  const filteredItems = useMemo(() => {
    let items: FeedItem[] = allItems;
    if (filter === Filter.Unread) {
      items = items.filter((item) => !reads?.has(item.id));
    }
    return items;
  }, [allItems, reads, filter]);

  const searchedItems = useFuseSearch(filteredItems, search);

  return (
    <ItemList<Story>
      ref={ref}
      query={query}
      items={searchedItems}
      ListHeaderComponent={
        filter === Filter.Unread || search ? (
          <Counter shown={searchedItems.length} total={filteredItems.length} />
        ) : undefined
      }
      extraItemProps={() => ({ hideBookmark: true })}
    />
  );
}

function HistoryList({ ref, search }: { ref: React.Ref<ListRef>; search: string }) {
  const query = useReadListItemsQuery();
  const { data: allItems = [] } = query;

  const searchedItems = useFuseSearch(allItems, search);

  return (
    <ItemList<Story>
      ref={ref}
      query={query}
      items={searchedItems}
      ListHeaderComponent={
        search ? <Counter shown={searchedItems.length} total={allItems.length} /> : undefined
      }
      extraItemProps={() => ({ dimRead: false })}
    />
  );
}

const Counter = ({ shown, total }: { shown: number; total: number }) => (
  <Text className="text-on-surface-ghost my-2.5 mr-4 text-center text-xs">
    {`— showing ${shown} of ${total} items —`}
  </Text>
);
