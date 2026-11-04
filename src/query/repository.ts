import { useRef, useState } from "react";
import {
  keepPreviousData,
  notifyManager,
  onlineManager,
  useMutation,
  useQueries,
  useQuery,
} from "@tanstack/react-query";

import client from "~/client";
import { type FeedItem, type Item } from "~/client/models";
import { useUser } from "~/store/auth";
import {
  getListMeta,
  ListKey,
  useRepository,
  type CachedListItem,
  type ListFilters,
  type ListItem,
  type ListPagination,
} from "~/store/repository";
import { useDebouncedCallback } from "~/utils";

import { queryClient, queryKeys } from ".";
import {
  batchQueryFilters,
  listQueryFilters,
  useInfiniteQuery,
  type ListQueryResult,
} from "./utils";

const unreadBookmarksQueryFilters = () =>
  listQueryFilters(queryKeys.repository(ListKey.Bookmarks), (params) => !!params.unread);

export const useClearReadsMutation = () => {
  const repo = useRepository();
  return useMutation({
    mutationFn: async () => await repo.clearReads(),
    onSuccess: (_data, _variables, _result, { client }) => {
      client.invalidateQueries({ queryKey: queryKeys.repository(ListKey.Reads) });
      client.invalidateQueries(
        listQueryFilters(queryKeys.repository(ListKey.Bookmarks), (params) => !!params.unread),
      );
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
    networkMode: "always",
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
  const repo = useRepository();
  const queryKey = queryKeys.repository(key, user?.username);
  return useMutation({
    mutationFn: async (value: boolean) => {
      await fn(item, value);
      if (!value) return;
      // cache the item if already loaded so that it is available offline
      // as `useListItemsQuery` will not fetch items already in the query cache
      const data = queryClient.getQueryData<Item | null>(queryKeys.item(item));
      if (data) {
        repo.cacheItems([data]).catch((error) => {
          console.error(`[repository] failed to cache ${item}:`, error);
        });
      }
    },
    onSuccess: (_data, value, _result, { client }) => {
      // only invalidate whole list queries when toggling on to let users
      // have the chance to undo the action, otherwise the item will disappear from the list immediately
      if (value) {
        client.invalidateQueries({ queryKey: [...queryKey], exact: true });
        client.invalidateQueries(listQueryFilters(queryKey));
      }
      // unread bookmarks depend on reads so they are kept in sync both ways
      if (key === ListKey.Reads) client.invalidateQueries(unreadBookmarksQueryFilters());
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
        $value.current = !!queryClient.getQueryData([...queryKey, item]);
      }
      await Promise.all([
        queryClient.cancelQueries({ queryKey: [...queryKey], exact: true }),
        queryClient.cancelQueries({ queryKey: [...queryKey, item], exact: true }),
        queryClient.cancelQueries(batchQueryFilters(queryKey, item)),
      ]);
      const previous = queryClient.getQueryData([...queryKey, item]);
      queryClient.setQueryData([...queryKey, item], value); // optimistic update
      return { previous };
    },
    onError: (_error, _variables, onMutateResult) => {
      // rollback the optimistic update if fails
      queryClient.setQueryData([...queryKey, item], onMutateResult?.previous);
    },
    onSuccess: async (done, value, _onMutateResult) => {
      if (!done) return;
      await toggleFn(item, value);
      queryClient.invalidateQueries({ queryKey: [...queryKey], exact: true });
      queryClient.invalidateQueries({ queryKey: [...queryKey, item], exact: true });
      queryClient.invalidateQueries(batchQueryFilters(queryKey, item));
    },
  });
};

export const useToggleFavoriteMutation = (item: number) => {
  const repo = useRepository();
  return useDebouncedOptimisticToggleMutation(
    {
      key: ListKey.Favorites,
      mutationFn: async (value) => await client.favorite(item, value),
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
      mutationFn: async (value) => await client.vote(item, value ? "up" : "un"),
      toggleFn: repo.toggleUpvote,
    },
    item,
  );
};

type ListItemsQueryFn<T> = (pagination: ListPagination) => Promise<T[]>;
type FilteredListItemsQueryFn<T> = (
  filters: ListFilters,
  pagination: ListPagination,
) => Promise<T[]>;

function useListItemsQuery<T extends CachedListItem>(options: {
  key: ListKey;
  fn: ListItemsQueryFn<T>;
}): ListQueryResult<FeedItem[]>;
function useListItemsQuery<T extends CachedListItem>(
  options: {
    key: ListKey;
    fn: FilteredListItemsQueryFn<T>;
  },
  filters: ListFilters,
): ListQueryResult<FeedItem[]>;
function useListItemsQuery<T extends CachedListItem>(
  options: {
    key: ListKey;
    fn: ListItemsQueryFn<T> | FilteredListItemsQueryFn<T>;
  },
  filters?: ListFilters,
): ListQueryResult<FeedItem[]> {
  const { key, fn } = options;

  const [initial, setInitial] = useState(true);

  const user = useUser();
  const repo = useRepository();
  const queryKey = queryKeys.repository(key, user?.username);

  const queryList = useInfiniteQuery({
    queryKey: Object.keys(filters ?? {}).length > 0 ? [...queryKey, filters] : [...queryKey],
    queryFn: async ({ pageParam }) => {
      const pagination: ListPagination = { cursor: pageParam };
      const items = await (filters
        ? (fn as FilteredListItemsQueryFn<T>)(filters, pagination)
        : (fn as ListItemsQueryFn<T>)(pagination));
      notifyManager.batch(() =>
        items.forEach(({ cached, ...item }) => {
          queryClient.setQueryData([...queryKey, item.item], item);
          const itemQueryKey = queryKeys.item(item.item);
          if (cached && queryClient.getQueryData(itemQueryKey) === undefined) {
            queryClient.setQueryData(itemQueryKey, cached);
            queryClient.invalidateQueries({
              queryKey: itemQueryKey,
              exact: true,
              refetchType: "none",
            });
          }
        }),
      );
      return items;
    },
    initialPageParam: 0,
    getNextPageParam: (lastPage) => lastPage[lastPage.length - 1]?.id,
    placeholderData: keepPreviousData,
    select: (data) => data.pages.flat(),
    refetchOnMount: true,
    networkMode: "always",
  });
  const { data: items = [] } = queryList;

  const queriesForItems = useQueries({
    queries: items.map(({ item, cached }) => ({
      queryKey: queryKeys.item(item),
      queryFn: async (): Promise<FeedItem | null> => {
        try {
          // `Firebase.fetchFeedItem` is generally faster than `Algolia.fetchItem`
          // this also helps avoid hitting the Algolia rate limit as Firebase does not have one
          return await client.fetchFeedItem(item).then((data) => {
            // keep the offline cache up-to-date whenever the item is fetched
            if (data) {
              repo.cacheItems([data]).catch((error) => {
                console.error(`[repository] failed to cache ${item}:`, error);
              });
            }
            return data;
          });
        } catch (error) {
          // fallback to showing the cached copy if fetching fails online
          if (cached) return cached;
          throw error;
        }
      },
      refetchOnMount: true,
    })),
    combine: (results) => {
      // ignore queries that are paused while offline without a cached copy
      const settled = results.filter((result) => !(result.isPending && result.isPaused));
      return {
        isError: settled.some((result) => result.isError),
        isPending: settled.some((result) => result.isPending),
        isSuccess: settled.every((result) => result.isSuccess),
        data: settled.map((result) => result.data).filter((item) => !!item),
        refetch: () => Promise.all(results.map((result) => result.refetch())),
      };
    },
  });

  return {
    data: queriesForItems.data ?? [],
    isError: queryList.isError || queriesForItems.isError,
    isPending: queryList.isPending || queriesForItems.isPending,
    isSuccess: queryList.isSuccess && queriesForItems.isSuccess,
    hasNextPage: queryList.hasNextPage,
    isFetchingNextPage: queryList.isFetchingNextPage || (!initial && queriesForItems.isPending),
    refetch: () =>
      queryList.refetch().then(() => {
        if (onlineManager.isOnline()) {
          queriesForItems.refetch();
        }
      }),
    fetchNextPage: () => {
      setInitial(false);
      return queryList.fetchNextPage();
    },
  } as const;
}

export const useReadListItemsQuery = (filters: Pick<ListFilters, "search"> = {}) => {
  const repo = useRepository();
  return useListItemsQuery({ key: ListKey.Reads, fn: repo.listReads }, filters);
};

export const useBookmarkListItemsQuery = (filters: ListFilters = {}) => {
  const repo = useRepository();
  return useListItemsQuery({ key: ListKey.Bookmarks, fn: repo.listBookmarks }, filters);
};
