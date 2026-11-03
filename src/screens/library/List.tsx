import type { FlashListRef } from "@shopify/flash-list";

import type { Story } from "~/client/models";
import { ItemList } from "~/components";
import { useBookmarkListItemsQuery, useReadListItemsQuery } from "~/query/repository";
import { Filter } from "~/utils/filter";

import { Tab } from "./utils";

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
  const query = useBookmarkListItemsQuery({ search, unread: filter === Filter.Unread });
  return (
    <ItemList<Story>
      ref={ref}
      query={query}
      items={query.data}
      extraItemProps={() => ({ hideBookmark: true })}
    />
  );
}

function HistoryList({ ref, search }: { ref: React.Ref<ListRef>; search: string }) {
  const query = useReadListItemsQuery({ search });
  return (
    <ItemList<Story>
      ref={ref}
      query={query}
      items={query.data}
      extraItemProps={() => ({ dimRead: false })}
    />
  );
}
