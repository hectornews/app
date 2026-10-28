import { useMemo } from "react";
import { useIsFocused } from "@react-navigation/native";
import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import type * as z from "zod";

import $client from "~/client";
import type {
  CommentSubmission,
  Feed,
  FeedItem,
  Item,
  ProfileList,
  Search,
  Story,
  StorySubmission,
} from "~/client/models";
import { isItemStory, Tag } from "~/client/models";
import $worker from "~/client/worker";
import { useUser } from "~/store/auth";

import { $queryClient, queryKeys } from ".";
import Snapshots, { type SnapshotResult } from "./snapshots";
import { batchSetItemQueryData, useInfiniteQuery, type ListQueryResult } from "./utils";

const BATCH_SIZE = 10;

export const useCommentMutation = () => {
  const user = useUser();
  return useMutation({
    mutationFn: async (sub: CommentSubmission) => {
      if (__DEV__) {
        await new Promise((resolve) => setTimeout(resolve, 2000));
        return console.debug("[client] submit:", sub);
      }
      await $client.comment(sub);
    },
    onSettled: (_data, _error, { id }) => {
      $queryClient.invalidateQueries({ queryKey: queryKeys.item(id) });
      $queryClient.invalidateQueries({
        queryKey: queryKeys.submissions({ tag: Tag.Comments, username: user!.username }),
      });
    },
  });
};

export const useSubmitMutation = () => {
  const user = useUser();
  return useMutation({
    mutationFn: async (sub: StorySubmission) => {
      if (__DEV__) {
        await new Promise((resolve) => setTimeout(resolve, 2000));
        return console.debug("[client] submit:", sub);
      }
      await $client.submit(sub);
    },
    onSettled: () => {
      $queryClient.invalidateQueries({
        queryKey: queryKeys.submissions({ tag: Tag.Stories, username: user!.username }),
      });
    },
  });
};

export const useProfileQuery = (username?: string) =>
  useQuery({
    queryKey: queryKeys.profile(username),
    queryFn: async () => await $client.fetchProfile(username!),
    enabled: !!username,
  });

export const useFeedItemsQuery = (feed?: Feed): ListQueryResult<FeedItem[]> => {
  const queryFeed = useQuery({
    queryKey: queryKeys.feed(feed),
    queryFn: async () => await $client.fetchFeed(feed!),
    enabled: !!feed,
  });
  const { data: ids = [] } = queryFeed;

  const queryItems = useInfiniteQuery({
    queryKey: queryKeys.items(ids),
    queryFn: async ({ pageParam }) => {
      const _ids = ids.slice(pageParam, pageParam + BATCH_SIZE);
      const _items = await Promise.all(_ids.map(async (id) => await $client.fetchFeedItem(id)));
      const items = _items.filter((item) => !!item);
      batchSetItemQueryData(items);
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
    queryKey: queryKeys.search(params),
    queryFn: async ({ pageParam }) => {
      const response = await next(pageParam);
      batchSetItemQueryData(response.results);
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
    queryKey: queryKeys.submissions(params),
    queryFn: async ({ pageParam }) => {
      const response = await next(pageParam);
      batchSetItemQueryData(response.results);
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
    queryKey: queryKeys.item(id),
    queryFn: async () =>
      await Snapshots.fetchWithFallback(
        async () => await $client.fetchItem(id!, schema),
        async () => (await Snapshots.getStory(id!)) as T | null,
      ),
    select: (result) => result.data,
    enabled: !!id,
    subscribed: isFocused,
    networkMode: "always",
  });
};

export const useCommentsQuery = (item?: Item) =>
  useQuery({
    queryKey: queryKeys.itemComments(item?.id),
    queryFn: async () => {
      if (item!.type === "job") return { data: [] };
      return await Snapshots.fetchWithFallback(
        async () => {
          const comments = item!.children
            ? await $client.getComments(item!)
            : await $client.fetchComments(item!.id);
          const cached = $queryClient.getQueryData<SnapshotResult<Item | null>>(
            queryKeys.item(item!.id),
          );
          if (isItemStory(cached?.data) && !Snapshots.has(cached)) {
            Snapshots.update({ story: cached.data, comments })
              .then(() => console.debug(`[snapshots] updated ${item!.id}`))
              .catch((error) => console.error(`[snapshots] failed to update ${item!.id}:`, error));
          }
          return comments;
        },
        async () => await Snapshots.getComments(item!.id),
      );
    },
    select: (result) => result.data,
    enabled: !!item,
    networkMode: "always",
  });

export const useStorySummaryQuery = (story?: Story) =>
  useQuery({
    queryKey: queryKeys.itemSummary(story?.id),
    queryFn: async () => await $worker.fetchStorySummary(story!),
    enabled: !!story,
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
  const { list, tag, username } = params;

  const next = useMemo(() => {
    return $client.listProfileListItems(list, tag, username);
  }, [list, tag, username]);

  return useInfiniteQuery({
    queryKey: queryKeys.profilelist(list, { tag, username }),
    queryFn: async ({ pageParam }) => {
      const response = await next(pageParam);
      batchSetItemQueryData(response.results);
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
