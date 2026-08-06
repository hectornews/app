import { type FlashListRef } from "@shopify/flash-list";

import { useSearchQuery } from "~/client/hooks";
import type { Item, Search } from "~/client/models";
import { ItemList } from "~/components";

export default function List({
  ref,
  tag,
  params,
}: {
  ref: React.Ref<FlashListRef<Item>>;
  tag: Search.Tag;
  params: Omit<Search.Params, "tag">;
}) {
  const queryItems = useSearchQuery({ ...params, tag });
  const { data: items = [] } = queryItems;
  return (
    <ItemList
      ref={ref}
      items={items}
      infiniteQuery={queryItems}
      initialScrollIndex={0}
      onEndReachedThreshold={1}
    />
  );
}
