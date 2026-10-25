import { useRef, useState } from "react";
import {
  keepPreviousData,
  notifyManager,
  useMutation,
  useQueries,
  useQuery,
  type InfiniteData,
} from "@tanstack/react-query";
import { atom, useAtomValue } from "jotai";
import { withAtomEffect } from "jotai-effect";

import $client from "~/client";
import { ProfileList, Tag, type FeedItem } from "~/client/models";
import { $user, useUser } from "~/store/auth";
import {
  $repository,
  getListMeta,
  ListKey,
  useRepository,
  type ListItem,
  type ListPagination,
  type ScopedListKey,
} from "~/store/repository";
import { useDebouncedCallback } from "~/utils";

import { $queryClient, queryKeys } from ".";
import { batchQueryFilters, useInfiniteQuery, type ListQueryResult } from "./utils";

const ProfileListKey = {
  [ProfileList.Favorites]: ListKey.Favorites,
  [ProfileList.Upvoted]: ListKey.Upvotes,
} as const satisfies Record<ProfileList, ScopedListKey>;

export const useClearReadsMutation = () => {
  const repo = useRepository();
  return useMutation({
    mutationFn: async () => await repo.clearReads(),
    onSuccess: (_data, _variables, _result, { client }) => {
      client.invalidateQueries({ queryKey: queryKeys.repository(ListKey.Reads) });
    },
  });
};

const useGetItemsQuery = <
  Items extends number | number[],
  TQueryFnData extends Map<number, ListItem>,
  TQueryData = Items extends number
    ? TQueryFnData extends Map<number, infer T>
      ? T | null
      : never
    : TQueryFnData,
>(
  {
    key,
    fn,
  }: {
    key: ListKey;
    fn: (items: number[]) => Promise<TQueryFnData>;
  },
  items: Items,
) => {
  const user = useUser();
  const { scoped } = getListMeta(key, user?.username);
  const queryKey = queryKeys.repository(key, user?.username);
  const ids: number[] = Array.isArray(items) ? items : [items];
  return useQuery({
    queryKey: [...queryKey, items],
    queryFn: async ({ client }) => {
      const map = await fn(ids);
      ids.forEach((item) => client.setQueryData([...queryKey, item], map.get(item) ?? null));
      return (Array.isArray(items) ? map : (map.get(items) ?? null)) as TQueryData;
    },
    enabled: ids.length > 0 && (scoped ? !!user : true),
  });
};

export const useGetReadsQuery = <Items extends number | number[]>(items: Items) => {
  const repo = useRepository();
  return useGetItemsQuery({ key: ListKey.Reads, fn: repo.getReads }, items);
};

export const useGetBookmarksQuery = <Items extends number | number[]>(items: Items) => {
  const repo = useRepository();
  return useGetItemsQuery({ key: ListKey.Bookmarks, fn: repo.getBookmarks }, items);
};

export const useGetFavoritesQuery = <Items extends number | number[]>(items: Items) => {
  const repo = useRepository();
  return useGetItemsQuery({ key: ListKey.Favorites, fn: repo.getFavorites }, items);
};

export const useGetUpvotesQuery = <Items extends number | number[]>(items: Items) => {
  const repo = useRepository();
  return useGetItemsQuery({ key: ListKey.Upvotes, fn: repo.getUpvotes }, items);
};

const useToggleItemMutation = (
  {
    key,
    fn,
  }: {
    key: ListKey;
    fn: (item: number, value: boolean) => Promise<void>;
  },
  item: number,
) => {
  const user = useUser();
  const queryKey = queryKeys.repository(key, user?.username);
  return useMutation({
    mutationFn: async (value: boolean) => await fn(item, value),
    onSuccess: (_data, value, _result, { client }) => {
      // only invalidate whole list queries when toggling on to let users
      // have the chance to undo the action, otherwise the item will disappear from the list immediately
      if (value) client.invalidateQueries({ queryKey: [...queryKey], exact: true });
      // invalidate the specific item query
      client.invalidateQueries({ queryKey: [...queryKey, item], exact: true });
      // invalidate batch queries that include this specific item
      client.invalidateQueries(batchQueryFilters(queryKey, item));
    },
  });
};

export const useToggleReadMutation = (item: number) => {
  const repo = useRepository();
  return useToggleItemMutation({ key: ListKey.Reads, fn: repo.toggleRead }, item);
};

export const useToggleBookmarkMutation = (item: number) => {
  const repo = useRepository();
  return useToggleItemMutation({ key: ListKey.Bookmarks, fn: repo.toggleBookmark }, item);
};

const useDebouncedOptimisticToggleMutation = (
  {
    key,
    mutationFn,
    toggleFn,
  }: {
    key: ListKey;
    mutationFn: (value: boolean) => Promise<void>;
    toggleFn: (id: number, value: boolean) => Promise<void>;
  },
  item: number,
) => {
  const user = useUser();
  const queryKey = queryKeys.repository(key, user?.username);

  const $value = useRef<boolean>(null); // baseline of current value
  const _mutationFn = useDebouncedCallback(async (value: boolean) => {
    const current = $value.current;
    $value.current = null;
    if (value !== current) await mutationFn(value);
    return true;
  }, 750);

  // FIXME: still got some flickering issues

  return useMutation({
    mutationFn: async (value: boolean) => await _mutationFn(value),
    onMutate: async (value) => {
      if ($value.current === null) {
        $value.current = !!$queryClient.getQueryData([...queryKey, item]);
      }
      await Promise.all([
        $queryClient.cancelQueries({ queryKey: [...queryKey], exact: true }),
        $queryClient.cancelQueries({ queryKey: [...queryKey, item], exact: true }),
        $queryClient.cancelQueries(batchQueryFilters(queryKey, item)),
      ]);
      const previous = $queryClient.getQueryData([...queryKey, item]);
      $queryClient.setQueryData([...queryKey, item], value); // optimistic update
      return { previous };
    },
    onError: (_error, _variables, onMutateResult) => {
      // rollback the optimistic update if fails
      $queryClient.setQueryData([...queryKey, item], onMutateResult?.previous);
    },
    onSuccess: async (done, value, _onMutateResult) => {
      if (!done) return;
      await toggleFn(item, value);
      $queryClient.invalidateQueries({ queryKey: [...queryKey], exact: true });
      $queryClient.invalidateQueries({ queryKey: [...queryKey, item], exact: true });
      $queryClient.invalidateQueries(batchQueryFilters(queryKey, item));
    },
  });
};

export const useToggleFavoriteMutation = (item: number) => {
  const repo = useRepository();
  return useDebouncedOptimisticToggleMutation(
    {
      key: ListKey.Favorites,
      mutationFn: async (value) => await $client.favorite(item, value),
      toggleFn: repo.toggleFavorite,
    },
    item,
  );
};

export const useToggleUpvoteMutation = (item: number) => {
  const repo = useRepository();
  return useDebouncedOptimisticToggleMutation(
    {
      key: ListKey.Upvotes,
      mutationFn: async (value) => await $client.vote(item, value ? "up" : "un"),
      toggleFn: repo.toggleUpvote,
    },
    item,
  );
};

const useListItemsQuery = <T extends ListItem>({
  key,
  fn,
}: {
  key: ListKey;
  fn: (pagination: ListPagination) => Promise<T[]>;
}): ListQueryResult<FeedItem[]> => {
  const [initial, setInitial] = useState(true);

  const user = useUser();
  const queryKey = queryKeys.repository(key, user?.username);

  const queryList = useInfiniteQuery({
    queryKey: [...queryKey],
    queryFn: async ({ pageParam }) => {
      const items = await fn({ cursor: pageParam });
      notifyManager.batch(() =>
        items.forEach((item) => $queryClient.setQueryData([...queryKey, item.item], item)),
      );
      return items;
    },
    initialPageParam: 0,
    getNextPageParam: (lastPage) => lastPage[lastPage.length - 1]?.id,
    placeholderData: keepPreviousData,
    refetchOnMount: true,
    select: (data) => data.pages.flat(),
  });
  const { data: ids = [] } = queryList;

  const queriesForItems = useQueries({
    queries: ids.map(({ item }) => ({
      queryKey: queryKeys.item(item),
      queryFn: async () => {
        // `Firebase.fetchFeedItem` is generally faster than `Algolia.fetchItem`
        // this also helps avoid hitting the Algolia rate limit as Firebase does not have one
        return await $client.fetchFeedItem(item);
      },
    })),
    combine: (results) => ({
      isError: results.some((result) => result.isError),
      isPending: results.some((result) => result.isPending),
      isSuccess: results.every((result) => result.isSuccess),
      data: results.map((result) => result.data).filter((item) => !!item),
      refetch: () => Promise.all(results.map((result) => result.refetch())),
    }),
  });

  return {
    data: queriesForItems.data ?? [],
    isError: queryList.isError || queriesForItems.isError,
    isPending: queryList.isPending || queriesForItems.isPending,
    isSuccess: queryList.isSuccess && queriesForItems.isSuccess,
    hasNextPage: queryList.hasNextPage,
    isFetchingNextPage: queryList.isFetchingNextPage || (!initial && queriesForItems.isPending),
    refetch: () => queryList.refetch().then(() => queriesForItems.refetch()),
    fetchNextPage: () => {
      setInitial(false);
      return queryList.fetchNextPage();
    },
  } as const;
};

export const useReadListItemsQuery = () => {
  const repo = useRepository();
  return useListItemsQuery({ key: ListKey.Reads, fn: repo.listReads });
};

export const useBookmarkListItemsQuery = () => {
  const repo = useRepository();
  return useListItemsQuery({ key: ListKey.Bookmarks, fn: repo.listBookmarks });
};

const $syncProfileLists = withAtomEffect(atom(false), (get, set) => {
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
          const response = await next(page++);
          response.results.forEach((item) => ids.add(item.id));
          // pre-populate the query cache because why waste the opportunity
          $queryClient.setQueryData(
            queryKeys.profilelist(list, { tag, username: user.username }),
            (data: InfiniteData<typeof response, number>) =>
              ({
                ...data,
                pages: [...(data?.pages ?? []), response],
                pageParams: [...(data?.pageParams ?? []), page],
              }) satisfies InfiniteData<typeof response, number>,
          );
          more = response.more;
        }
        return ids;
      }),
    );
    return new Set([...stories, ...comments]);
  };

  (async () => {
    try {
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
    } finally {
      set($syncProfileLists, true);
    }
  })();
});

export const useSyncProfileListsEffect = () => useAtomValue($syncProfileLists);
