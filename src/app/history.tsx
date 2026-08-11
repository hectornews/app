import { useRef, useState } from "react";
import { type FlashListRef } from "@shopify/flash-list";

import type { Story } from "~/client/models";
import { Header, List } from "~/screens/history";
import { type HeaderHandle } from "~/screens/history/Header";
import { useSetNavigationOptions, useTabLongPressEffect, useTabPressEffect } from "~/utils";

export default function HistoryScreen() {
  const header = useRef<HeaderHandle>(null);
  const list = useRef<FlashListRef<Story>>(null);

  const [search, setSearch] = useState("");

  useSetNavigationOptions({
    header: () => <Header ref={header} search={search} onSearchChange={setSearch} />,
  });

  useTabPressEffect(() => {
    list.current?.scrollToTop({ animated: true });
  });

  useTabLongPressEffect(() => {
    const ref = header.current?.getInputRef();
    ref?.focus();
  });

  return <List ref={list} search={search} />;
}
