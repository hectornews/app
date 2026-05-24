import { useCallback, useMemo, useState } from "react";
import { useMMKVObject } from "react-native-mmkv";
import { useIsFocused } from "@react-navigation/native";
import {
  useInfiniteQuery as _useInfiniteQuery,
  keepPreviousData,
  QueryClient,
  queryOptions,
  useMutation,
  useQueries,
  useQuery,
  type DefaultError,
  type InfiniteData,
  type QueryKey,
  type UseInfiniteQueryOptions,
  type UseInfiniteQueryResult,
} from "@tanstack/react-query";
import { useAtomValue } from "jotai";
import * as z from "zod";

import { $user, StorageKey, useFavoriteToggle, useUpvoteToggle } from "~/store";
import { useOptimisticToggle } from "~/utils";

import $client from "./client";
import { Tag } from "./models";
import type { Feed, Item, ProfileList, Search, Submission, Vote } from "./models";
import $worker from "./worker";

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

const useInfiniteQuery = <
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
  };
};

export const useFavoriteMutation = (id: number) => {
  const [value, toggle] = useFavoriteToggle(id);
  const optimistic = useOptimisticToggle<{ value?: boolean }>({
    value,
    onToggle: toggle,
    mutationFn: ({ value }) => $client.favorite(id, value),
    getVariables: (next) => ({ value: next }),
  });
  return { ...optimistic, value };
};

export const useVoteMutation = (id: number) => {
  const [value, toggle, upvote] = useUpvoteToggle(id);
  const { mutate: _mutate, ...optimistic } = useOptimisticToggle<{ how: Vote }>({
    value,
    onToggle: toggle,
    mutationFn: ({ how }) => $client.vote(id, how),
    getVariables: (next) => ({ how: next ? "up" : "un" }),
  });

  const [now] = useState(() => Date.now());

  const expired = useMemo(() => {
    if (upvote === undefined) return false;
    if (upvote.$timestamp === undefined) return true;
    return now - upvote.$timestamp >= 60 * 60 * 1000; // 1 hour grace period
  }, [upvote, now]);

  const mutate = useCallback(
    (...params: Parameters<typeof _mutate>) => {
      if (expired) return;
      return _mutate(...params);
    },
    [_mutate, expired],
  );

  return { ...optimistic, mutate, value, expired };
};

export const useCommentMutation = () => {
  const user = useAtomValue($user);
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
  const user = useAtomValue($user);
  return useMutation({
    mutationFn: async (sub: Submission) => await $client.submit(sub),
    onSettled: (_data, _error) => {
      client.invalidateQueries({
        queryKey: ["submissions", { tag: Tag.Stories, username: user?.username }],
      });
    },
  });
};

export const useProfileQuery = (username: string) => {
  return useQuery({
    queryKey: ["profile", username],
    queryFn: async () => await $client.fetchProfile(username),
    enabled: username !== "",
  });
};

export const useFeedItemsQuery = (feed?: Feed | "discover") => {
  const queryFeed = useQuery({
    queryKey: ["feed", feed],
    queryFn: async () => {
      if (feed === "discover") {
        return await $worker.fetchDiscoverFeed();
      }
      return await $client.fetchFeed(feed!);
    },
    enabled: feed !== undefined,
  });
  const { data: ids = [] } = queryFeed;

  const queryItems = useInfiniteQuery({
    queryKey: ["feed", feed, ids],
    queryFn: async ({ pageParam, client }) => {
      const _ids = ids.slice(pageParam, pageParam + BATCH_SIZE);
      const items = await Promise.all(
        _ids.map(async (id) => {
          const item = await $client.fetchFeedItem(id);
          if (item !== null) client.setQueryData(["item", item.id], item);
          return item;
        }),
      );
      return items.filter((item) => item !== null);
    },
    initialPageParam: 0,
    getNextPageParam: (_lastPage, _allPages, lastPageParam) =>
      lastPageParam < ids.length ? lastPageParam + BATCH_SIZE : undefined,
    enabled: ids.length > 0,
    placeholderData: keepPreviousData,
  });

  return { queryFeed, queryItems };
};

export const useSearchQuery = (params: Search.Params) =>
  useInfiniteQuery({
    queryKey: ["search", params],
    queryFn: async ({ pageParam }) => {
      // ignore type checking error for `params`
      // should be assumed as checked previously
      const next = $client.search(params as any);
      const response = await next(pageParam);
      response.results.forEach((item) => {
        client.setQueryData(["item", item.id], item);
      });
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
      response.results.forEach((item) => {
        client.setQueryData(["item", item.id], item);
      });
      return response;
    },
    initialPageParam: 0,
    getNextPageParam: (lastPage, _allPages, lastPageParam) =>
      lastPageParam + 1 < lastPage.pages ? lastPageParam + 1 : undefined,
    select: (data) => data.pages.flatMap((page) => page.results),
    enabled: username !== "",
  });

const useStoreListQuery = (key: StorageKey) => {
  const [ids = []] = useMMKVObject<number[]>(key);
  return useInfiniteQuery({
    queryKey: [key, ids],
    queryFn: async ({ pageParam, client }) => {
      const _ids = ids.slice(pageParam, pageParam + BATCH_SIZE);
      const items = await Promise.all(
        _ids.map(async (id) => {
          // `fetchFeedItem` (from Firebase) is generally faster than `fetchItem` (from Algolia)
          // this also helps avoid hitting the Algolia rate limit as Firebase does not have one
          const item = await $client.fetchFeedItem(id);
          if (item !== null) client.setQueryData(["item", item.id], item);
          return item;
        }),
      );
      return items.filter((item) => item !== null);
    },
    initialPageParam: 0,
    getNextPageParam: (_lastPage, _allPages, lastPageParam) =>
      lastPageParam < ids.length - 1 ? lastPageParam + BATCH_SIZE : undefined,
    placeholderData: keepPreviousData,
    refetchOnMount: true,
  });
};

export const useReadsQuery = () => useStoreListQuery(StorageKey.Reads);
export const useBookmarksQuery = () => useStoreListQuery(StorageKey.Bookmarks);

const useProfileListQuery = (list: ProfileList, tag: Tag, username: string) =>
  useInfiniteQuery({
    queryKey: [list, { tag, username }],
    queryFn: async ({ pageParam }) => {
      const next = $client.listProfileListItems(list, tag, username);
      // do not put into invidiual item into cache because they are incomplete
      return await next(pageParam);
    },
    initialPageParam: 0,
    getNextPageParam: (lastPage, _allPages, lastPageParam) =>
      lastPage.more ? lastPageParam + 1 : undefined,
    select: (data) => data.pages.flatMap((page) => page.results),
    enabled: username !== "",
  });

export const useFavoritesQuery = (tag: Tag, username: string) =>
  useProfileListQuery("favorites", tag, username);
export const useUpvotesQuery = (tag: Tag, username: string) =>
  useProfileListQuery("upvoted", tag, username);

const useProfileListSyncQuery = (list: ProfileList) => {
  const user = useAtomValue($user);

  const queryProfileListSyncOptions = (tag: Tag) =>
    queryOptions({
      queryKey: [list, "@sync", { tag, username: user?.username }],
      queryFn: async () => {
        const next = $client.listProfileListItems(list, tag, user?.username ?? "");
        const responses = [];
        let page = 0;
        let more = true;
        while (more) {
          const response = await next(page);
          responses.push(response);
          more = response.more;
          page++;
        }
        client.setQueryData([list, { tag, username: user?.username }], {
          pages: responses,
          pageParams: Array.from({ length: page }, (_, i) => i),
        });
        return responses.flatMap(({ results }) => results.map((item) => item.id));
      },
      enabled: user !== null,
      staleTime: Infinity,
      refetchOnMount: "always",
      refetchOnWindowFocus: "always",
    });

  return useQueries({
    queries: [queryProfileListSyncOptions("stories"), queryProfileListSyncOptions("comments")],
    combine: ([stories, comments]) => ({
      stories,
      comments,
      data: [...(stories.data ?? []), ...(comments.data ?? [])],
      isSuccess: stories.isSuccess && comments.isSuccess,
    }),
  });
};

export const useFavoritesSyncQuery = () => useProfileListSyncQuery("favorites");
export const useUpvotesSyncQuery = () => useProfileListSyncQuery("upvoted");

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
      if (item!.children === undefined) {
        return await $client.fetchComments(item!.id);
      }
      return await $client.getComments(item!);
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
