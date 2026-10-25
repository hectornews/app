import React, { useMemo, useRef, useState } from "react";
import { View } from "react-native";

import { Tag } from "~/client/models";
import { QueryState } from "~/components/";
import Pager, { type PagerHandle } from "~/components/Pager";
import type { RootStackScreenProps } from "~/navigation";
import { useProfileQuery } from "~/query/client";
import { useUser } from "~/store/auth";
import { useSetNavigationOptions } from "~/utils";

import List, { type ListHandle } from "./List";
import LoginCard from "./LoginCard";
import PagerCardHeader, { type PagerCardHeaderHandle } from "./PagerCardHeader";
import ProfileCard from "./ProfileCard";
import StackHeader from "./StackHeader";
import TabHeader from "./TabHeader";
import { TabList, useTabLists } from "./utils";

const MemoizedPager = React.memo(Pager);

export default function ProfileScreen({ route }: RootStackScreenProps<"Profile">) {
  const { username } = route.params ?? {};

  const user = useUser();

  const query = useProfileQuery(username ?? user?.username);
  const { data: profile } = query;

  const $header = useRef<PagerCardHeaderHandle>(null);
  const $pager = useRef<PagerHandle>(null);
  const $lists = useRef<Record<TabList, ListHandle | null>>({
    [TabList.Submissions]: null,
    [TabList.Favorites]: null,
    [TabList.Upvoted]: null,
  });

  const tablists = useTabLists(profile?.id === user?.username);
  const [tablist, setTabList] = useState<TabList>(TabList.Submissions);
  const [tag, setTag] = useState<Tag>(Tag.Stories);

  const handleListChange = (index: number) => {
    const ref = $pager.current?.getPagerView();
    ref?.setPage(index);
  };

  useSetNavigationOptions({
    header: () => (username ? <StackHeader username={profile?.id ?? username} /> : <TabHeader />),
  });

  const memoizedLists = useMemo(
    () =>
      tablists.map((l) => (
        <List
          key={l}
          ref={(ref) => {
            $lists.current[l] = ref;
          }}
          $header={$header}
          tablist={l}
          tag={tag}
          profile={profile!}
          active={l === tablist}
        />
      )),
    [tablists, tablist, tag, profile],
  );

  if (!username && !user) return <LoginCard />;
  if (!profile) return <QueryState query={query} />;

  return (
    <View className="-z-10 flex-1">
      <PagerCardHeader
        ref={$header}
        $pager={$pager}
        $lists={$lists}
        profile={profile}
        tablist={tablist}
        tag={tag}
        onTabListChange={handleListChange}
        onTagChange={setTag}>
        <ProfileCard profile={profile} />
      </PagerCardHeader>
      <MemoizedPager
        ref={$pager}
        style={{ flex: 1 }}
        onPageSelected={({ nativeEvent: { position } }) => {
          setTabList(tablists[position]);
        }}>
        {memoizedLists}
      </MemoizedPager>
    </View>
  );
}
