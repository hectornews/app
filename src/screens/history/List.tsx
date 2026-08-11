import { useMemo } from "react";
import { Text } from "react-native";
import type { FlashListRef } from "@shopify/flash-list";
import Fuse from "fuse.js";

import { useReadListItemsQuery } from "~/client/hooks";
import type { Story } from "~/client/models";
import { ItemList } from "~/components";

export default function List({
  ref,
  search,
}: {
  ref: React.Ref<FlashListRef<Story>>;
  search: string;
}) {
  const query = useReadListItemsQuery();
  const { data: allItems = [] } = query;

  const fuse = useMemo(
    () =>
      new Fuse(allItems, {
        keys: ["title"],
        threshold: 0.45,
      }),
    [allItems],
  );

  const searchedItems = useMemo(() => {
    if (!search) return allItems;
    const results = fuse.search(search);
    return results.map((result) => result.item);
  }, [allItems, fuse, search]);

  return (
    <ItemList
      ref={ref}
      query={query}
      items={searchedItems}
      ListHeaderComponent={
        search ? (
          <Text className="text-on-surface-ghost my-2.5 mr-4 text-center text-xs">
            {`— showing ${searchedItems.length} of ${allItems.length} items —`}
          </Text>
        ) : undefined
      }
      extraItemProps={() => ({ dimRead: false })}
    />
  );
}
