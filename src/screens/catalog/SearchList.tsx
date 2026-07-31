import { useSearchQuery, type Search } from "~/client";
import { ItemList } from "~/components";

export default function SearchList({
  tag,
  params,
}: {
  tag: Search.Tag;
  params: Omit<Search.Params, "tag">;
}) {
  const queryItems = useSearchQuery({ ...params, tag });
  const { data: items = [] } = queryItems;
  return (
    <ItemList
      items={items}
      infiniteQuery={queryItems}
      initialScrollIndex={0}
      onEndReachedThreshold={1}
    />
  );
}
