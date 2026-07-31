import { memo, useMemo, useRef, useState } from "react";

import { Search } from "~/client";
import Pager, { type PagerHandle } from "~/components/Pager";
import { Header, SearchList } from "~/screens/catalog";
import { useSetNavigationOptions } from "~/utils";

const AUTHOR_REGEXP = /^@([a-zA-Z0-9_-]{2,15})(\s|$)/; // must be at the start of the query

const TAGS = [Search.Tag.Story, Search.Tag.Comment] as const;

const MemoizedPager = memo(Pager);

export default function CatalogScreen() {
  const pager = useRef<PagerHandle>(null);

  const [_params, setParams] = useState<Omit<Search.Params, "tag">>({
    query: "",
    author: "",
    sort: Search.Sort.Popularity,
    range: Search.DateRange.Week,
  });

  const params = useMemo(() => {
    let author = "";
    let query = _params.query.trim();
    const matchAuthor = query.match(AUTHOR_REGEXP);
    if (matchAuthor) {
      author = matchAuthor[1] ?? "";
      query = query.replace(AUTHOR_REGEXP, "").trim();
    }
    return {
      query,
      author,
      sort: _params.sort,
      range: _params.range,
    };
  }, [_params]);

  const handleTagChange = (tag: Search.Tag) => {
    const i = TAGS.indexOf(tag);
    const ref = pager.current?.getPagerView();
    ref?.setPage(i);
  };

  useSetNavigationOptions({
    header: () => (
      <Header
        pager={pager}
        params={_params}
        onParamsChange={setParams}
        onTagChange={handleTagChange}
      />
    ),
  });

  return (
    <MemoizedPager ref={pager} style={{ flex: 1 }}>
      {useMemo(() => TAGS.map((t) => <SearchList key={t} tag={t} params={params} />), [params])}
    </MemoizedPager>
  );
}
