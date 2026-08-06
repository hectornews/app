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
  ListKey,
  useRepository,
  type ListItem,
  type RepositoryPagination,
} from "~/store/repository";

import $client from "./$client";
import $worker from "./$worker";
import { Tag } from "./models";
import type { Feed, Item, Search, Submission } from "./models";

const BATCH_SIZE = 10;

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
  const { refetch, ...result } = _useInfiniteQuery(options, client);
  return {
    ...result,
    refetch: async (...args) => {
      client.setQueryData(options.queryKey, (data) => {
        const { pages, pageParams } = data as InfiniteData<unknown>;
        return {
          pages: pages.slice(0, 1),
          pageParams: pageParams.slice(0, 1),
        } as any;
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
    onSettled: (_data, _error) => {
      client.invalidateQueries({
        queryKey: ["submissions", { tag: Tag.Stories, username: user?.username }],
      });
    },
  });
};

export const useProfileQuery = (username: string) =>
  useQuery({
    queryKey: ["profile", username],
    queryFn: async () => await $client.fetchProfile(username),
    enabled: username !== "",
  });

export const useFeedItemsQuery = (feed?: Feed | "discover") => {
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
  });

  return { queryFeed, queryItems } as const;
};

export const useSearchQuery = (params: Search.Params) =>
  useInfiniteQuery({
    queryKey: ["search", params],
    queryFn: async ({ pageParam }) => {
      const next = $client.search(params);
      const response = await next(pageParam);
      clientBatchSetQueryData(response.results);
      return response;
    },
    initialPageParam: 0,
    getNextPageParam: (lastPage, _allPages, lastPageParam) =>
      lastPageParam + 1 < lastPage.pages ? lastPageParam + 1 : undefined,
    select: (data) => data.pages.flatMap((page) => page.results),
  });

export const useSubmissionsQuery = (tag: Tag, username: string) =>
  useInfiniteQuery({
    queryKey: ["submissions", { username, tag }],
    queryFn: async ({ pageParam }) => {
      const next = $client.listSubmissionItems(tag, username);
      const response = await next(pageParam);
      clientBatchSetQueryData(response.results);
      return response;
    },
    initialPageParam: 0,
    getNextPageParam: (lastPage, _allPages, lastPageParam) =>
      lastPageParam + 1 < lastPage.pages ? lastPageParam + 1 : undefined,
    select: (data) => data.pages.flatMap((page) => page.results),
    enabled: username !== "",
  });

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

const useListItemsQuery = <T extends ListItem>(
  fn: (pagination: RepositoryPagination) => Promise<T[]>,
  key: string,
) => {
  const query = useInfiniteQuery({
    queryKey: [key],
    queryFn: async ({ pageParam }) => await fn({ cursor: pageParam }),
    initialPageParam: 0,
    getNextPageParam: (lastPage) => lastPage[lastPage.length - 1]?.id,
    placeholderData: keepPreviousData,
    refetchOnMount: true,
    select: (data) => data.pages.flatMap((page) => page),
  });
  const { data: ids = [] } = query;

  const queriesForItems = useQueries({
    queries: ids.map(({ item }) => ({
      queryKey: ["item", item],
      queryFn: async () => {
        // `Firebase.fetchFeedItem` is generally faster than `Algolia.fetchItem`
        // this also helps avoid hitting the Algolia rate limit as Firebase does not have one
        return await $client.fetchFeedItem(item);
      },
    })),
  });

  return { query, queriesForItems } as const;
};

export const useReadItemsQuery = () => {
  const repo = useRepository();
  return useListItemsQuery(repo.listReads, ListKey.Reads);
};

export const useBookmarkItemsQuery = () => {
  const repo = useRepository();
  return useListItemsQuery(repo.listBookmarks, ListKey.Bookmarks);
};
