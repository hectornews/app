import React, { useMemo, useRef, useState } from "react";
import { type FlashListRef } from "@shopify/flash-list";

import { Search, type Item } from "~/client/models";
import Pager, { type PagerHandle } from "~/components/Pager";
import { Header, List } from "~/screens/catalog";
import { type HeaderHandle } from "~/screens/catalog/Header";
import { useSetNavigationOptions, useTabLongPressEffect, useTabPressEffect } from "~/utils";

const AUTHOR_REGEXP = /^@([a-zA-Z0-9_-]{2,15})(\s|$)/; // must be at the start of the query

const TAGS = [Search.Tag.Story, Search.Tag.Comment] as const;

const MemoizedPager = React.memo(Pager);

export default function CatalogScreen() {
  const [index, setIndex] = useState(0);
  const tag = useMemo(() => TAGS[index], [index]);

  const $header = useRef<HeaderHandle>(null);
  const $pager = useRef<PagerHandle>(null);
  const $lists = useRef<Record<Search.Tag, FlashListRef<Item> | null>>({
    [Search.Tag.Story]: null,
    [Search.Tag.Comment]: null,
  });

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

  const handleTagChange = (index: number, _tag: Search.Tag) => {
    const ref = $pager.current?.getPagerView();
    ref?.setPage(index);
    setIndex(index);
  };

  useSetNavigationOptions({
    header: () => (
      <Header
        ref={$header}
        $pager={$pager}
        tag={tag}
        params={_params}
        onTagChange={handleTagChange}
        onParamsChange={setParams}
      />
    ),
  });

  useTabPressEffect(() => {
    const ref = $lists.current[tag];
    ref?.scrollToTop({ animated: true });
  });

  useTabLongPressEffect(() => {
    const ref = $header.current?.getInputRef();
    ref?.focus();
  });

  return (
    <MemoizedPager
      ref={$pager}
      style={{ flex: 1 }}
      onPageSelected={({ nativeEvent: { position } }) => {
        setIndex(position);
      }}>
      {useMemo(
        () =>
          TAGS.map((t) => (
            <List
              ref={(ref) => {
                $lists.current[t] = ref!;
              }}
              key={t}
              tag={t}
              params={params}
            />
          )),
        [params],
      )}
    </MemoizedPager>
  );
}
