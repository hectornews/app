import { useCallback, useMemo, useSyncExternalStore } from "react";
import { hashKey, onlineManager, type Query, type QueryKey } from "@tanstack/react-query";
import * as z from "zod";

import client from "~/client";
import { Comment, isItemStory, Story, type Item } from "~/client/models";
import snapshots from "~/store/snapshots";

import { queryClient, queryKeys } from ".";

type Snapshot = { story: Story; comments: Comment[] };

// query data is wrapped so that the marker survives structural sharing regardless of the data type
// (object identity is lost when data is merged, and arrays are rebuilt by index)
export type SnapshotResult<T = unknown> = { data: T; __snapshot?: true };

export default class Snapshots {
  private static pending = new Map<number, Promise<void>>();
  private static syncing?: Promise<void>;

  public static has(result: unknown): boolean {
    return (
      typeof result === "object" &&
      result !== null &&
      (result as SnapshotResult).__snapshot === true
    );
  }

  public static async getStory(id: number): Promise<Story | null> {
    const snapshot = await snapshots.getStory(id);
    if (!snapshot) return null;
    return Story.parse(JSON.parse(snapshot.story));
  }

  public static async getComments(id: number): Promise<Comment[] | null> {
    const snapshot = await snapshots.getComments(id);
    if (!snapshot?.comments) return null;
    return z.array(Comment).parse(JSON.parse(snapshot.comments));
  }

  private static dump(data: Snapshot) {
    const { children, ...story } = data.story as Story & { children?: unknown };
    const comments = data.comments.map(({ children, ...comment }) => comment);
    return {
      item: story.id,
      story: JSON.stringify(story),
      comments: JSON.stringify(comments),
      story_created_at: new Date(story.created_at).getTime(),
    };
  }

  public static async put(data: Snapshot): Promise<void> {
    await snapshots.put(this.dump(data));
  }

  public static async update(data: Snapshot): Promise<void> {
    await snapshots.update(this.dump(data));
  }

  private static async fetch(id: number): Promise<Snapshot | null> {
    // reuse fresh data in the query cache if available
    const _story = queryClient.getQueryData<SnapshotResult<Item | null>>(queryKeys.item(id));
    const _comments = queryClient.getQueryData<SnapshotResult<Comment[]>>(
      queryKeys.itemComments(id),
    );
    if (_story && _comments && !this.has(_story) && !this.has(_comments)) {
      if (isItemStory(_story.data)) return { story: _story.data, comments: _comments.data };
    }
    if (!onlineManager.isOnline()) return null;

    const story = await client.fetchItem(id, Story);
    if (!story || story.type === "job") return null;
    const comments = story.children
      ? await client.getComments(story)
      : await client.fetchComments(story.id);
    return { story, comments };
  }

  public static async save(id: number): Promise<void> {
    const pending = this.pending.get(id);
    if (pending) return pending;
    const promise = (async () => {
      const data = await this.fetch(id);
      if (data) await this.put(data);
    })().finally(() => this.pending.delete(id));
    this.pending.set(id, promise);
    return promise;
  }

  public static sync(): Promise<void> {
    if (this.syncing) return this.syncing;
    return (this.syncing = (async () => {
      await snapshots.prune();
      if (!onlineManager.isOnline()) return;
      const targets = await snapshots.listTargets();
      await Promise.all(
        Array.from({ length: 2 }, async () => {
          for (let id = targets.shift(); id !== undefined; id = targets.shift()) {
            await this.save(id).catch((error) =>
              console.error(`[snapshots] failed to save ${id}:`, error),
            );
          }
        }),
      );
    })()
      .catch((error) => console.error("[snapshots] failed to sync:", error))
      .finally(() => (this.syncing = undefined)));
  }

  public static async fetchWithFallback<T>(
    fetcher: () => Promise<T>,
    fallback: () => Promise<T | null>,
  ): Promise<SnapshotResult<T>> {
    const _fallback = async (): Promise<SnapshotResult<T> | null> => {
      const data = await fallback().catch(() => null);
      return data === null ? null : { data, __snapshot: true };
    };
    if (!onlineManager.isOnline()) {
      const result = await _fallback();
      if (result) return result;
    }
    try {
      return { data: await fetcher() };
    } catch (error) {
      const result = await _fallback();
      if (result) return result;
      throw error;
    }
  }
}

export const useIsQuerySnapshot = (queryKey: QueryKey): boolean => {
  const queryHash = useMemo(() => hashKey(queryKey), [queryKey]);
  const queryCache = queryClient.getQueryCache();
  const subscribe = useCallback(
    (onChange: () => void) =>
      queryCache.subscribe((event) => {
        if (event.query.queryHash === queryHash) onChange();
      }),
    [queryCache, queryHash],
  );
  return useSyncExternalStore(subscribe, () =>
    Snapshots.has(queryCache.get(queryHash)?.state.data),
  );
};

onlineManager.subscribe((online) => {
  if (!online) return;
  const predicate = (query: Query) => Snapshots.has(query.state.data);
  queryClient.removeQueries({ predicate, type: "inactive" });
  queryClient.invalidateQueries({ predicate, type: "active" });
});
