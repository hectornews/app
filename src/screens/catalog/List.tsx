import { type FlashListRef } from "@shopify/flash-list";

import { useSearchQuery } from "~/client/hooks";
import type { Item, Search } from "~/client/models";
import { ItemList } from "~/components";

export type ListRef = FlashListRef<Item>;

export default function List({
  ref,
  tag,
  params,
}: {
  ref: React.Ref<ListRef>;
  tag: Search.Tag;
  params: Omit<Search.Params, "tag">;
}) {
  const query = useSearchQuery({ ...params, tag });
  const { data: items = [] } = query;
  return <ItemList ref={ref} query={query} items={items} />;
}
