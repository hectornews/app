import { onlineManager, type Query } from "@tanstack/react-query";
import * as z from "zod";

import client from "~/client";
import { Comment, isItemStory, Story, type Item } from "~/client/models";
import snapshots from "~/store/snapshots";

import { queryClient, queryKeys } from ".";

type Snapshot = { story: Snapshotted<Story>; comments: Comment[] };

// the marker is a plain key on the story object so that it survives structural sharing,
// and it covers the whole snapshot: a marked story implies its cached comments are from the same snapshot
export type Snapshotted<T = unknown> = T & { __snapshot?: true };

export const isStoryFromSnapshot = (item: Story): boolean => {
  return (item as Snapshotted<Story>).__snapshot === true;
};

export default class Snapshots {
  private static pending = new Map<number, Promise<void>>();
  private static syncing?: Promise<void>;

  private static mark<T extends object>(item: T): Snapshotted<T> {
    return { ...item, __snapshot: true };
  }

  public static async get(id: number, comments: true): Promise<Snapshot | null>;
  public static async get(id: number, comments?: false): Promise<Pick<Snapshot, "story"> | null>;
  public static async get(
    id: number,
    comments: boolean = false,
  ): Promise<Snapshot | Pick<Snapshot, "story"> | null> {
    if (comments) {
      const snapshot = await snapshots.get(id);
      if (!snapshot?.comments) return null;
      return {
        story: this.mark(Story.parse(JSON.parse(snapshot.story))),
        comments: z.array(Comment).parse(JSON.parse(snapshot.comments)),
      };
    }
    const snapshot = await snapshots.getStory(id);
    if (!snapshot) return null;
    return { story: this.mark(Story.parse(JSON.parse(snapshot.story))) };
  }

  private static dump(data: Snapshot) {
    const { __snapshot, ...story } = data.story;
    delete (story as typeof story & { children?: unknown }).children;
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
    const _story = queryClient.getQueryData<Item | null>(queryKeys.item(id));
    const _comments = queryClient.getQueryData<Comment[]>(queryKeys.itemComments(id));
    if (_comments && isItemStory(_story) && !isStoryFromSnapshot(_story)) {
      return { story: _story, comments: _comments };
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
  ): Promise<T> {
    const _fallback = async () => await fallback().catch(() => null);
    if (!onlineManager.isOnline()) {
      const data = await _fallback();
      if (data !== null) return data;
    }
    try {
      return await fetcher();
    } catch (error) {
      const data = await _fallback();
      if (data !== null) return data;
      throw error;
    }
  }
}

onlineManager.subscribe((online) => {
  if (!online) return;
  const ids = new Set(
    queryClient
      .getQueryCache()
      .findAll({
        queryKey: ["item"],
        predicate: (q) => {
          const data = q.state.data as Item;
          return isItemStory(data) && isStoryFromSnapshot(data);
        },
      })
      .map((q) => q.queryKey[1] as number),
  );
  const predicate = (query: Query) => {
    const [, id] = query.queryKey;
    return typeof id === "number" && ids.has(id);
  };
  queryClient.removeQueries({ queryKey: ["item"], predicate, type: "inactive" });
  queryClient.invalidateQueries({ queryKey: ["item"], predicate, type: "active" });
});
