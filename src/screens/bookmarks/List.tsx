import { useMemo } from "react";
import { Text } from "react-native";
import type { FlashListRef } from "@shopify/flash-list";
import Fuse from "fuse.js";

import { useBookmarkListItemsQuery } from "~/client/hooks";
import type { FeedItem, Story } from "~/client/models";
import { ItemList } from "~/components";
import { useGetReadsQuery } from "~/store/repository";
import { Filter } from "~/utils/filter";

export default function List({
  ref,
  search,
  filter,
}: {
  ref: React.Ref<FlashListRef<Story>>;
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

  const fuse = useMemo(
    () =>
      new Fuse(filteredItems, {
        keys: ["title"],
        threshold: 0.45,
      }),
    [filteredItems],
  );

  const searchedItems = useMemo(() => {
    if (!search) return filteredItems;
    const results = fuse.search(search);
    return results.map((result) => result.item);
  }, [filteredItems, fuse, search]);

  return (
    <ItemList
      ref={ref}
      query={query}
      items={searchedItems}
      ListHeaderComponent={
        filter === Filter.Unread || search ? (
          <Text className="text-on-surface-ghost my-2.5 mr-4 text-center text-xs">
            {`— showing ${searchedItems.length} of ${allItems.length} items —`}
          </Text>
        ) : undefined
      }
    />
  );
}
