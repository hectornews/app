import { useMemo, useState } from "react";

import { Search, useSearchQuery } from "~/client";
import { ItemList } from "~/components";
import { Header } from "~/screens/catalog";
import { useSetNavigationOptions } from "~/utils";

const AUTHOR_REGEXP = /^@([a-zA-Z0-9_-]{2,15})(\s|$)/; // must be at the start of the query

export default function CatalogScreen() {
  const [params, setParams] = useState<Search.Params>({
    query: "",
    author: "",
    tag: Search.Tag.Story,
    sort: Search.Sort.Popularity,
    range: Search.DateRange.Week,
  });

  const _params = useMemo(() => {
    let author = "";
    let query = params.query.trim();
    const matchAuthor = query.match(AUTHOR_REGEXP);
    if (matchAuthor) {
      author = matchAuthor[1] ?? "";
      query = query.replace(AUTHOR_REGEXP, "").trim();
    }
    return {
      query,
      author,
      tag: params.tag,
      sort: params.sort,
      range: params.range,
    };
  }, [params]);

  const queryItems = useSearchQuery(_params);
  const { data: items = [] } = queryItems;

  // const queryProfile = useProfileQuery(_params.author);
  // const { data: profile } = queryProfile;

  useSetNavigationOptions({
    header: () => <Header params={params} onParamsChange={setParams} />,
  });

  return (
    <ItemList
      items={items}
      infiniteQuery={queryItems}
      initialScrollIndex={0}
      onEndReachedThreshold={1}
    />
  );
}
