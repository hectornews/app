import { useRef, useState } from "react";
import { type FlashListRef } from "@shopify/flash-list";

import type { Story } from "~/client/models";
import { Header, List } from "~/screens/bookmarks";
import { type HeaderHandle } from "~/screens/bookmarks/Header";
import { useSetNavigationOptions, useTabLongPressEffect, useTabPressEffect } from "~/utils";
import { Filter } from "~/utils/filter";

export default function BookmarksScreen() {
  const header = useRef<HeaderHandle>(null);
  const list = useRef<FlashListRef<Story>>(null);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>(Filter.All);

  useSetNavigationOptions({
    header: () => (
      <Header
        ref={header}
        filter={filter}
        search={search}
        onFilterChange={setFilter}
        onSearchChange={setSearch}
      />
    ),
  });

  useTabPressEffect(() => {
    list.current?.scrollToTop({ animated: true });
  });

  useTabLongPressEffect(() => {
    const ref = header.current?.getInputRef();
    ref?.focus();
  });

  return <List ref={list} search={search} filter={filter} />;
}
