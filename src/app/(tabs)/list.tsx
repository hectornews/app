import React, { useMemo, useRef, useState } from "react";
import { Alert } from "react-native";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { type FlashListRef } from "@shopify/flash-list";

import type { Story } from "~/client/models";
import Pager, { type PagerHandle } from "~/components/Pager";
import { type TabScreenProps } from "~/navigation";
import { Header, List, Tab, type HeaderHandle } from "~/screens/list";
import { PreferencesKey, usePreference } from "~/store/preferences";
import { useClearReadsMutation } from "~/store/repository";
import { useSetNavigationOptions, useTabLongPressEffect, useTabPressEffect } from "~/utils";
import { Filter } from "~/utils/filter";

const MemoizedPager = React.memo(Pager);

export default function ListScreen({ route }: TabScreenProps<"List">) {
  const navigation = useNavigation<TabScreenProps<"List">["navigation"]>();

  const $header = useRef<HeaderHandle>(null);
  const $pager = useRef<PagerHandle>(null);
  const $lists = useRef<Record<Tab, FlashListRef<Story> | null>>({
    [Tab.Bookmarks]: null,
    [Tab.History]: null,
  });

  const [tab, setTab] = usePreference(PreferencesKey.TabList);

  const [_params, _setParams] = useState<Record<Tab, { search: string; filter?: Filter }>>({
    [Tab.Bookmarks]: { search: "", filter: Filter.All },
    [Tab.History]: { search: "", filter: undefined },
  });
  const setParams = (update: Partial<(typeof _params)[typeof tab]>) =>
    _setParams((old) => ({ ...old, [tab]: { ...old[tab], ...update } }));
  const params = useMemo(() => _params[tab], [_params, tab]);

  const { mutate: clearReads } = useClearReadsMutation();

  const handleClearHistory = () => {
    Alert.alert("Clear Reading History", "Are you sure you want to clear your reading history?", [
      {
        text: "Cancel",
        style: "cancel",
      },
      {
        text: "Clear",
        style: "destructive",
        onPress: () => clearReads(),
      },
    ]);
  };

  const handleTabChange = (value: Tab) => {
    setTab(value);
    const page = Object.values(Tab).indexOf(value);
    const ref = $pager.current?.getPagerView();
    ref?.setPageWithoutAnimation(page);
  };

  useFocusEffect(() => {
    if (route.params?.tab) {
      handleTabChange(route.params.tab);
    }
  });

  useSetNavigationOptions({
    header: () => (
      <Header
        ref={$header}
        tab={tab}
        filter={params.filter}
        search={params.search}
        onTabChange={(value) => {
          handleTabChange(value);
          // @ts-expect-error - not typed to accept params for the current route
          navigation.setParams({ tab: value });
        }}
        onFilterChange={(value) => setParams({ filter: value })}
        onSearchChange={(value) => setParams({ search: value })}
        onClearHistory={handleClearHistory}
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
    <MemoizedPager ref={$pager} style={{ flex: 1 }} scrollEnabled={false}>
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
