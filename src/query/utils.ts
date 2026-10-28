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

import { $queryClient, queryKeys } from ".";
import { type SnapshotResult } from "./snapshots";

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

export const batchSetItemQueryData = <T extends { id: number }>(items: T[]) => {
  notifyManager.batch(() =>
    items.forEach((item) =>
      $queryClient.setQueryData(queryKeys.item(item.id), {
        data: item,
      } satisfies SnapshotResult<T>),
    ),
  );
};

export const batchQueryFilters = (queryKey: QueryKey, item: number): QueryFilters => ({
  queryKey: [...queryKey],
  predicate: ({ queryKey: _queryKey }) => {
    const keyParam = _queryKey.at(-1);
    return (
      _queryKey.length === queryKey.length + 1 && Array.isArray(keyParam) && keyParam.includes(item)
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
  const { refetch, ...query } = _useInfiniteQuery(options, $queryClient);
  return {
    ...query,
    refetch: async (...args) => {
      // optimize by discarding all pages except the first one so that
      // dependent queries only refetch the first page of data instead of all pages
      // `pageParams` is reset to an empty array to avoid keeping it stale
      $queryClient.setQueryData(options.queryKey, (data) => {
        if (data === undefined) return undefined;
        const { pages } = data as InfiniteData<TData, TPageParam>;
        return { pages: pages.slice(0, 1), pageParams: [] } as any;
      });
      return await refetch(...args);
    },
  } as const;
};
