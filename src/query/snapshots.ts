import { onlineManager, type Query } from "@tanstack/react-query";
import * as z from "zod";

import client from "~/client";
import { Comment, isItemStory, Story, type Item } from "~/client/models";
import { ListKey } from "~/store/repository";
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
  private static pending = new Map<number, Promise<boolean | undefined>>();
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

  public static async update(data: Snapshot): Promise<boolean> {
    return await snapshots.update(this.dump(data));
  }

  private static async fetch(id: number): Promise<Snapshot | true | undefined> {
    // reuse fresh data in the query cache if available
    const _story = queryClient.getQueryData<Item | null>(queryKeys.item(id));
    const _comments = queryClient.getQueryData<Comment[]>(queryKeys.itemComments(id));
    if (_comments && isItemStory(_story) && !isStoryFromSnapshot(_story)) {
      return { story: _story, comments: _comments };
    }
    if (!onlineManager.isOnline()) return true;

    const story = await client.fetchItem(id, Story);
    if (story === null) return undefined; // not found
    if (story.type === "job") return true;
    const comments = story.children
      ? await client.getComments(story)
      : await client.fetchComments(story.id);
    return { story, comments };
  }

  public static async save(id: number): Promise<boolean | undefined> {
    const pending = this.pending.get(id);
    if (pending) return pending;
    const promise = (async (): Promise<boolean | undefined> => {
      const data = await this.fetch(id);
      if (data === undefined) return undefined; // prune
      if (data === true) return false; // skip
      await this.put(data);
      return true;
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
      const missing: number[] = [];
      console.debug(`[snapshots] syncing ${targets.length} bookmarks:`, targets);
      await Promise.all(
        Array(2)
          .fill(targets.values())
          .map(async (queue) => {
            for (const id of queue) {
              const result = await this.save(id).catch((error) => {
                console.error(`[snapshots] failed to save ${id}:`, error);
                return true;
              });
              if (result === undefined) missing.push(id);
            }
          }),
      );
      console.debug(`[snapshots] synced ${targets.length - missing.length} bookmarks`);
      if (missing.length > 0) {
        await snapshots.deleteTargets(missing);
        queryClient.invalidateQueries({ queryKey: queryKeys.repository(ListKey.Bookmarks) });
        console.debug(`[snapshots] pruned ${missing.length} missing bookmarks:`, missing);
      }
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
