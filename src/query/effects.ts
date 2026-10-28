import { type InfiniteData } from "@tanstack/react-query";
import { atom, useAtomValue } from "jotai";
import { withAtomEffect } from "jotai-effect";

import $client from "~/client";
import { ProfileList, Tag } from "~/client/models";
import { $user } from "~/store/auth";
import { $repository, ListKey, type ScopedListKey } from "~/store/repository";

import { $queryClient, queryKeys } from ".";
import Snapshots from "./snapshots";

const ProfileListKey = {
  [ProfileList.Favorites]: ListKey.Favorites,
  [ProfileList.Upvoted]: ListKey.Upvotes,
} as const satisfies Record<ProfileList, ScopedListKey>;

export const $syncProfileLists = withAtomEffect(atom(false), (get, set) => {
  const user = get($user); // sync when user changes
  if (!user || __DEV__) {
    if (user) console.debug("[repository] skipped profile list sync in development mode");
    return void set($syncProfileLists, true);
  }
  const repo = get($repository);

  const fetchProfileListIds = async (list: ProfileList): Promise<Set<number>> => {
    const [stories, comments] = await Promise.all(
      [Tag.Stories, Tag.Comments].map(async (tag) => {
        const ids = new Set<number>();
        const next = $client.listProfileListItems(list, tag, user.username);
        let page = 0;
        let more = true;
        while (more) {
          const response = await next(page);
          response.results.forEach((item) => ids.add(item.id));
          // prefill the query cache because why waste the opportunity
          $queryClient.setQueryData(
            queryKeys.profilelist(list, { tag, username: user.username }),
            (data?: InfiniteData<typeof response, number>) => {
              // start over on the first page to drop previously cached pages
              const prev = page === 0 ? undefined : data;
              return {
                pages: [...(prev?.pages ?? []), response],
                pageParams: [...(prev?.pageParams ?? []), page],
              } satisfies InfiniteData<typeof response, number>;
            },
          );
          more = response.more;
          page++;
        }
        return ids;
      }),
    );
    return new Set([...stories, ...comments]);
  };

  (async () => {
    const [upvoted, favorites] = await Promise.all([
      fetchProfileListIds(ProfileList.Upvoted),
      fetchProfileListIds(ProfileList.Favorites),
    ]);
    // execute sequentially to avoid deadlocks on the database transaction
    for (const [list, ids] of Object.entries({
      [ProfileList.Upvoted]: upvoted,
      [ProfileList.Favorites]: favorites,
    })) {
      await repo.syncScopedList(ProfileListKey[list as ProfileList], [...ids]);
    }
  })()
    .catch((error) => console.error("[repository] failed to sync profile lists:", error))
    .finally(() => set($syncProfileLists, true));
});

export const useSyncProfileListsEffect = () => useAtomValue($syncProfileLists);

export const $syncSnapshots = withAtomEffect(atom(false), (get, set) => {
  if (!get($syncProfileLists)) return;
  if (!get.peek($syncSnapshots)) {
    Snapshots.sync().finally(() => set($syncSnapshots, true));
  }
});

export const useSyncSnapshotsEffect = () => useAtomValue($syncSnapshots);
