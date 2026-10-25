import { type FlashListRef } from "@shopify/flash-list";

import { Search, type Item } from "~/client/models";
import { ItemList } from "~/components";
import { useSearchQuery } from "~/query/client";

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
  const query = useSearchQuery({
    tag,
    query: params.query,
    author: params.author,
    // always sort by date and show all time ranges for comments
    sort: tag === Search.Tag.Story ? params.sort : Search.Sort.Date,
    range: tag === Search.Tag.Story ? params.range : Search.DateRange.All,
  });
  const { data: items = [] } = query;
  return <ItemList ref={ref} query={query} items={items} />;
}
