import {
  useInfiniteQuery as _useInfiniteQuery,
  notifyManager,
  type DefaultError,
  type InfiniteData,
  type QueryFilters,
  type QueryKey,
  type UseInfiniteQueryOptions,
  type UseInfiniteQueryResult,
} from "@tanstack/react-query";

import { isCommentAlive, isItemStory, type Item } from "~/client/models";
import { isPlainObject } from "~/utils";

import { queryClient, queryKeys } from ".";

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

export const selectInfiniteItems = <T extends Item>(data: InfiniteData<{ results: T[] }>): T[] =>
  data.pages
    .flatMap((page) => page.results)
    .filter((item) => isItemStory(item) || !isCommentAlive(item));

export const batchSetItemQueryData = <T extends { id: number }>(items: T[]) => {
  notifyManager.batch(() =>
    items.forEach((item) => queryClient.setQueryData(queryKeys.item(item.id), item)),
  );
};

export const batchSetPartialItemQueryData = <T extends { id: number }>(items: T[]) => {
  notifyManager.batch(() =>
    items.forEach((item) => {
      const queryKey = queryKeys.item(item.id);
      // also replaces `null` left by items that were previously not found
      if (!queryClient.getQueryData(queryKey)) {
        queryClient.setQueryData(queryKey, item);
        // mark as stale so that `useItemQuery` fetches the full item on mount
        queryClient.invalidateQueries({ queryKey, exact: true, refetchType: "none" });
      }
    }),
  );
};

export const batchQueryFilters = (queryKey: QueryKey, item: number): QueryFilters => ({
  queryKey: [...queryKey],
  predicate: ({ queryKey: _queryKey }) => {
    const param = _queryKey.at(-1);
    return _queryKey.length === queryKey.length + 1 && Array.isArray(param) && param.includes(item);
  },
});

export const listQueryFilters = (
  queryKey: QueryKey,
  predicate: (params: Record<string, unknown>) => boolean = () => true,
): QueryFilters => ({
  queryKey: [...queryKey],
  predicate: ({ queryKey: _queryKey }) => {
    const param = _queryKey.at(-1);
    return (
      _queryKey.length === queryKey.length + 1 &&
      isPlainObject(param) &&
      predicate(param as Record<string, unknown>)
    );
  },
});

export const useInfiniteQuery = <
  TQueryFnData = unknown,
  TError = DefaultError,
  TData = InfiniteData<TQueryFnData>,
  TQueryKey extends QueryKey = QueryKey,
  TPageParam = unknown,
>(
  options: UseInfiniteQueryOptions<TQueryFnData, TError, TData, TQueryKey, TPageParam>,
): UseInfiniteQueryResult<TData, TError> => {
  const { refetch, ...query } = _useInfiniteQuery(options, queryClient);
  return {
    ...query,
    refetch: async (...args) => {
      // optimize by discarding all pages except the first one so that
      // dependent queries only refetch the first page of data instead of all pages
      // `pageParams` is reset to an empty array to avoid keeping it stale
      queryClient.setQueryData(options.queryKey, (data) => {
        if (data === undefined) return undefined;
        const { pages } = data as InfiniteData<TData, TPageParam>;
        return { pages: pages.slice(0, 1), pageParams: [] } as any;
      });
      return await refetch(...args);
    },
  } as const;
};
