import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";

import Pager, { type PagerHandle } from "~/components/Pager";
import type { TabScreenProps } from "~/navigation";
import { PreferencesKey, usePreference } from "~/store/preferences";
import { useSetNavigationOptions, useTabLongPressEffect, useTabPressEffect } from "~/utils";
import { Filter } from "~/utils/filter";

import Header, { type HeaderHandle } from "./Header";
import List, { type ListRef } from "./List";
import { Tab } from "./utils";

const MemoizedPager = React.memo(Pager);

export default function LibraryScreen({ route, navigation }: TabScreenProps<"Library">) {
  const { tab: _tab } = route.params;

  const $header = useRef<HeaderHandle>(null);
  const $pager = useRef<PagerHandle>(null);
  const $lists = useRef<Record<Tab, ListRef | null>>({
    [Tab.Bookmarks]: null,
    [Tab.History]: null,
  });

  const [tab, setTab] = usePreference(PreferencesKey.TabLibrary);

  const [_params, _setParams] = useState<Record<Tab, { search: string; filter?: Filter }>>({
    [Tab.Bookmarks]: { search: "", filter: Filter.All },
    [Tab.History]: { search: "", filter: undefined },
  });
  const setParams = (update: Partial<(typeof _params)[typeof tab]>) =>
    _setParams((old) => ({ ...old, [tab]: { ...old[tab], ...update } }));
  const params = useMemo(() => _params[tab], [_params, tab]);

  const handleTabChange = useCallback(
    (value: Tab) => {
      setTab(value);
      const page = Object.values(Tab).indexOf(value);
      const ref = $pager.current?.getPagerView();
      ref?.setPageWithoutAnimation(page);
    },
    [setTab],
  );

  // update pager when tab in route params changes
  useEffect(() => {
    handleTabChange(_tab);
  }, [handleTabChange, _tab]);

  useSetNavigationOptions({
    header: () => (
      <Header
        ref={$header}
        tab={tab}
        filter={params.filter}
        search={params.search}
        onTabChange={(value) => {
          // @ts-expect-error - not typed to accept params for the current route
          navigation.setParams({ tab: value }); // update active tab shown in drawer
        }}
        onFilterChange={(value) => setParams({ filter: value })}
        onSearchChange={(value) => setParams({ search: value })}
      />
    ),
  });

  useTabPressEffect(() => {
    const ref = $lists.current[tab];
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
      scrollEnabled={false}
      initialPage={Object.values(Tab).indexOf(tab)}>
      {useMemo(
        () =>
          Object.values(Tab).map((t) => (
            <List
              ref={(ref) => {
                $lists.current[t] = ref!;
              }}
              key={t}
              tab={t}
              filter={params.filter}
              search={params.search}
            />
          )),
        [params],
      )}
    </MemoizedPager>
  );
}
