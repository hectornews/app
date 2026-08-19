import React, { useMemo, useRef, useState } from "react";
import { View } from "react-native";
import { useAnimatedReaction } from "react-native-reanimated";
import { runOnJS } from "react-native-worklets";

import { useProfileQuery } from "~/client/hooks";
import { Tag } from "~/client/models";
import { QueryState } from "~/components";
import Pager, { type PagerHandle } from "~/components/Pager";
import {
  Header,
  List,
  LoginCard,
  PagerCardHeader,
  ProfileCard,
  type ListHandle,
  type PagerCardHeaderHandle,
} from "~/screens/profile";
import { useUser } from "~/store/auth";
import { useOptionalAtomValue, useSetNavigationOptions } from "~/utils";

const MemoizedPager = React.memo(Pager);

const TAGS = [Tag.Stories, Tag.Comments] as const;

export default function ProfileScreen() {
  const user = useUser();
  const query = useProfileQuery(user?.username ?? "");
  const { data: profile } = query;

  const $header = useRef<PagerCardHeaderHandle>(null);
  const $pager = useRef<PagerHandle>(null);
  const $lists = useRef<Record<Tag, ListHandle | null>>({
    [Tag.Stories]: null,
    [Tag.Comments]: null,
  });

  // eslint-disable-next-line react-hooks/refs
  const header = $header.current;
  // eslint-disable-next-line react-hooks/refs
  const headerCardHeight = useOptionalAtomValue(header?.$cardHeight, 0);

  const [index, setIndex] = useState(0);
  const tag = useMemo(() => TAGS[index], [index]);

  const [collapsed, setCollapsed] = useState(false);

  useAnimatedReaction(
    () => header?.deltaY.get(),
    (current) => {
      if (current === undefined) return;
      runOnJS(setCollapsed)(current >= headerCardHeight);
    },
  );

  useSetNavigationOptions({
    header: () => <Header collapsed={collapsed} />,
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

  if (!user) return <LoginCard />;
  if (!profile) return <QueryState query={query} />;

  const handleTagChange = (_tag: Tag, index: number) => {
    const ref = $pager.current?.getPagerView();
    ref?.setPage(index);
  };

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
