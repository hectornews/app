import React, { useMemo, useRef, useState } from "react";
import { View } from "react-native";

import { useProfileQuery } from "~/client/hooks";
import { Tag } from "~/client/models";
import { QueryState } from "~/components/";
import Pager, { type PagerHandle } from "~/components/Pager";
import { useUser } from "~/store/auth";
import { useSetNavigationOptions } from "~/utils";

import List, { type ListHandle } from "./List";
import LoginCard from "./LoginCard";
import PagerCardHeader, { type PagerCardHeaderHandle } from "./PagerCardHeader";
import ProfileCard from "./ProfileCard";
import StackHeader from "./StackHeader";
import TabHeader from "./TabHeader";

const MemoizedPager = React.memo(Pager);

const TAGS = [Tag.Stories, Tag.Comments] as const;

export default function Screen({ username }: { username?: string }) {
  const user = useUser();

  const query = useProfileQuery(username ?? user?.username);
  const { data: profile } = query;

  const $header = useRef<PagerCardHeaderHandle>(null);
  const $pager = useRef<PagerHandle>(null);
  const $lists = useRef<Record<Tag, ListHandle | null>>({
    [Tag.Stories]: null,
    [Tag.Comments]: null,
  });

  const [index, setIndex] = useState(0);
  const tag = useMemo(() => TAGS[index], [index]);

  const handleTagChange = (index: number, _tag: Tag) => {
    const ref = $pager.current?.getPagerView();
    ref?.setPage(index);
  };

  useSetNavigationOptions({
    header: () => (username ? <StackHeader username={profile?.id ?? username} /> : <TabHeader />),
  });

  const memoizedLists = useMemo(
    () =>
      TAGS.map((t) => (
        <List
          key={t}
          ref={(ref) => {
            $lists.current[t] = ref;
          }}
          $header={$header}
          tag={t}
          profile={profile!}
          active={t === tag}
        />
      )),
    [profile, tag],
  );

  if (!username && !user) return <LoginCard />;
  if (!profile) return <QueryState query={query} />;

  return (
    <View className="flex-1">
      <PagerCardHeader ref={$header} $pager={$pager} value={tag} onValueChange={handleTagChange}>
        <ProfileCard profile={profile} />
      </PagerCardHeader>
      <MemoizedPager
        ref={$pager}
        style={{ flex: 1 }}
        onPageSelected={({ nativeEvent: { position } }) => {
          setIndex(position);
        }}>
        {memoizedLists}
      </MemoizedPager>
    </View>
  );
}
