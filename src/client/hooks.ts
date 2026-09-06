import { useMemo, useRef, useState } from "react";
import { useIsFocused } from "@react-navigation/native";
import {
  useInfiniteQuery as _useInfiniteQuery,
  keepPreviousData,
  notifyManager,
  QueryClient,
  useMutation,
  useQueries,
  useQuery,
  type DefaultError,
  type InfiniteData,
  type QueryKey,
  type UseInfiniteQueryOptions,
  type UseInfiniteQueryResult,
} from "@tanstack/react-query";
import * as z from "zod";

import { useUser } from "~/store/auth";
import {
  getListScope,
  ListKey,
  useRepository,
  type ListItem,
  type ListPagination,
} from "~/store/repository";
import { useDebouncedCallback } from "~/utils";

import $client from "./$client";
import $worker from "./$worker";
import {
  ProfileList,
  Tag,
  type Feed,
  type FeedItem,
  type Item,
  type Search,
  type Submission,
} from "./models";

const BATCH_SIZE = 10;

export type ListQueryResult<T> = {
  data: T;
  isError: boolean;
  isPending: boolean;
  isSuccess: boolean;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  refetch: () => Promise<unknown>;
  fetchNextPage: () => Promise<unknown>;
};

export const client = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      refetchOnMount: false,
      refetchOnReconnect: false,
      refetchOnWindowFocus: false,
      staleTime: Infinity,
      throwOnError: (error, query) => {
        console.error(
          `[query:${query.queryHash}]`,
          `${error.name}: ${error instanceof z.ZodError ? z.prettifyError(error) : error.message}`,
        );
        return false;
      },
    },
  },
});

const clientBatchSetQueryData = <T extends { id: number }>(items: T[]) => {
  notifyManager.batch(() => items.forEach((item) => client.setQueryData(["item", item.id], item)));
};

export const useInfiniteQuery = <
  TQueryFnData = unknown,
  TError = DefaultError,
  TData = InfiniteData<TQueryFnData>,
  TQueryKey extends QueryKey = QueryKey,
  TPageParam = unknown,
>(
  options: UseInfiniteQueryOptions<TQueryFnData, TError, TData, TQueryKey, TPageParam>,
): UseInfiniteQueryResult<TData, TError> => {
  const { refetch, ...query } = _useInfiniteQuery(options, client);
  return {
    ...query,
    refetch: async (...args) => {
      // optimize by discarding all pages except the first one so that
      // dependent queries only refetch the first page of data instead of all pages
      // `pageParams` is reset to an empty array to avoid keeping it stale
      client.setQueryData(options.queryKey, (data) => {
        if (data === undefined) return undefined;
        const { pages } = data as InfiniteData<TData, TPageParam>;
        return { pages: pages.slice(0, 1), pageParams: [] } as any;
      });
      return await refetch(...args);
    },
  } as const;
};

export const useCommentMutation = () => {
  const user = useUser();
  return useMutation({
    mutationFn: async ({ id, text }: { id: number; text: string }) =>
      await $client.comment(id, text),
    onSettled: (_data, _error, { id }) => {
      client.invalidateQueries({ queryKey: ["item", id] });
      client.invalidateQueries({
        queryKey: ["submissions", { tag: Tag.Comments, username: user?.username }],
      });
    },
  });
};

export const useSubmitMutation = () => {
  const user = useUser();
  return useMutation({
    mutationFn: async (sub: Submission) => await $client.submit(sub),
    onSettled: () => {
      client.invalidateQueries({
        queryKey: ["submissions", { tag: Tag.Stories, username: user?.username }],
      });
    },
  });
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
  const { queryKey } = getListScope(key, user?.username);

  const $value = useRef<boolean>(undefined); // baseline of current value
  const _mutationFn = useDebouncedCallback(async (value: boolean) => {
    const current = $value.current;
    $value.current = undefined;
    if (value === current) return;
    return await mutationFn(value);
  }, 750);

  return useMutation({
    mutationFn: async (value: boolean) => await _mutationFn(value),
    onMutate: async (value) => {
      if ($value.current === undefined) {
        $value.current = !!client.getQueryData([...queryKey, item]);
      }
      await Promise.all([
        client.cancelQueries({ queryKey: [...queryKey], exact: true }),
        client.cancelQueries({ queryKey: [...queryKey, item], exact: true }),
        client.cancelQueries({
          queryKey: [...queryKey],
          predicate: ({ queryKey: _queryKey }) => {
            const keyParam = _queryKey.at(-1);
            return (
              _queryKey.length === queryKey.length + 1 &&
              Array.isArray(keyParam) &&
              keyParam.includes(item)
            );
          },
        }),
      ]);
      const previous = client.getQueryData([...queryKey, item]);
      client.setQueryData([...queryKey, item], value); // optimistic update
      return { previous };
    },
    onError: (_error, _variables, onMutateResult) => {
      // rollback the optimistic update if fails
      if (onMutateResult !== undefined) {
        client.setQueryData([...queryKey, item], onMutateResult?.previous);
      }
    },
    onSuccess: async (_data, value, _onMutateResult) => {
      await toggleFn(item, value);
      client.invalidateQueries({ queryKey: [...queryKey], exact: true });
      client.invalidateQueries({ queryKey: [...queryKey, item], exact: true });
      client.invalidateQueries({
        queryKey: [...queryKey],
        predicate: ({ queryKey: _queryKey }) => {
          const keyParam = _queryKey.at(-1);
          return (
            _queryKey.length === queryKey.length + 1 &&
            Array.isArray(keyParam) &&
            keyParam.includes(item)
          );
        },
      });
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

export const useProfileQuery = (username?: string) =>
  useQuery({
    queryKey: ["profile", username],
    queryFn: async () => await $client.fetchProfile(username!),
    enabled: !!username,
  });

export const useFeedItemsQuery = (feed?: Feed | "discover"): ListQueryResult<FeedItem[]> => {
  const queryFeed = useQuery({
    queryKey: ["feed", feed],
    queryFn: async () => {
      return feed === "discover"
        ? await $worker.fetchDiscoverFeed()
        : await $client.fetchFeed(feed!);
    },
    enabled: feed !== undefined,
  });
  const { data: ids = [] } = queryFeed;

  const queryItems = useInfiniteQuery({
    queryKey: ["items", ids],
    queryFn: async ({ pageParam }) => {
      const _ids = ids.slice(pageParam, pageParam + BATCH_SIZE);
      const _items = await Promise.all(_ids.map(async (id) => await $client.fetchFeedItem(id)));
      const items = _items.filter((item) => item !== null);
      clientBatchSetQueryData(items);
      return items;
    },
    initialPageParam: 0,
    getNextPageParam: (_lastPage, _allPages, lastPageParam) =>
      lastPageParam < ids.length ? lastPageParam + BATCH_SIZE : undefined,
    enabled: ids.length > 0,
    placeholderData: keepPreviousData,
    select: (data) => data.pages.flat() ?? [],
  });

  return {
    data: queryItems.data ?? [],
    isError: queryFeed.isError || queryItems.isError,
    isPending: queryFeed.isPending || queryItems.isPending,
    isSuccess: queryFeed.isSuccess && queryItems.isSuccess,
    hasNextPage: queryItems.hasNextPage,
    isFetchingNextPage: queryItems.isFetchingNextPage,
    refetch: () => queryFeed.refetch().then(() => queryItems.refetch()),
    fetchNextPage: queryItems.fetchNextPage,
  };
};

export const useSearchQuery = (params: Search.Params) => {
  const next = useMemo(() => $client.search(params), [params]);
  return useInfiniteQuery({
    queryKey: ["search", params],
    queryFn: async ({ pageParam }) => {
      const response = await next(pageParam);
      clientBatchSetQueryData(response.results);
      return response;
    },
    initialPageParam: 0,
    getNextPageParam: (lastPage, _allPages, lastPageParam) =>
      lastPageParam + 1 < lastPage.pages ? lastPageParam + 1 : undefined,
    select: (data) => data.pages.flatMap((page) => page.results),
  });
};

export const useSubmissionsQuery = (params: { tag: Tag; username: string }, enabled?: boolean) => {
  const { tag, username } = params;
  const next = useMemo(() => $client.listSubmissionItems(tag, username), [tag, username]);
  return useInfiniteQuery({
    queryKey: ["submissions", params],
    queryFn: async ({ pageParam }) => {
      const response = await next(pageParam);
      clientBatchSetQueryData(response.results);
      return response;
    },
    initialPageParam: 0,
    getNextPageParam: (lastPage, _allPages, lastPageParam) =>
      lastPageParam + 1 < lastPage.pages ? lastPageParam + 1 : undefined,
    select: (data) => data.pages.flatMap((page) => page.results),
    enabled,
  });
};

export const useItemQuery = <T extends Item>(schema: z.ZodType<T>, id?: number) => {
  const isFocused = useIsFocused();
  return useQuery({
    queryKey: ["item", id],
    queryFn: async () => await $client.fetchItem(id!, schema),
    enabled: id !== undefined,
    subscribed: isFocused,
  });
};

export const useCommentsQuery = (item?: Item) =>
  useQuery({
    queryKey: ["item", item?.id, "comments"],
    queryFn: async () => {
      if (item!.type === "job") return [];
      return item!.children === undefined
        ? await $client.fetchComments(item!.id)
        : await $client.getComments(item!);
    },
    enabled: item !== undefined,
  });

export const useStorySummaryQuery = (id?: number) =>
  useQuery({
    queryKey: ["item", id, "summary"],
    queryFn: async () => await $worker.fetchStorySummary(id!),
    enabled: id !== undefined,
    staleTime: 0,
  });

export const useProfileListItemsQuery = (
  params: {
    list: ProfileList;
    tag: Tag;
    username: string;
  },
  enabled?: boolean,
) => {
  const user = useUser();

  const { list, tag, username } = params;
  if (list === ProfileList.Upvoted && user?.username !== username) {
    throw new Error("cannot view upvoted list of other users");
  }

  const next = useMemo(() => {
    const { list, tag, username } = params;
    return $client.listProfileListItems(list, tag, username);
  }, [params]);

  return useInfiniteQuery({
    queryKey: [list, { tag, username }],
    queryFn: async ({ pageParam }) => {
      const response = await next(pageParam);
      clientBatchSetQueryData(response.results);
      return response;
    },
    initialPageParam: 0,
    getNextPageParam: (lastPage, _allPages, lastPageParam) =>
      lastPage.more ? lastPageParam + 1 : undefined,
    placeholderData: keepPreviousData,
    select: (data) => data.pages.flatMap((page) => page.results),
    enabled,
  });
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
  const { queryKey } = getListScope(key, user?.username);

  const queryList = useInfiniteQuery({
    queryKey: [...queryKey],
    queryFn: async ({ pageParam }) => {
      const items = await fn({ cursor: pageParam });
      notifyManager.batch(() =>
        items.forEach((item) => client.setQueryData([...queryKey, item.item], item)),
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
      queryKey: ["item", item],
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
