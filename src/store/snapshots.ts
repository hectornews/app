import { type SQLiteDatabase } from "expo-sqlite";

import { COMMENTING_PERIOD } from "~/utils";

import { ListKey } from "./repository";
import database from "./storage/database";

export type Snapshot = {
  item: number;
  story: string; // JSON
  comments: string; // JSON
  story_created_at: number;
  timestamp: number;
};

export class Snapshots {
  constructor(private db: SQLiteDatabase) {}

  public getStory = async (item: number): Promise<Pick<Snapshot, "story" | "timestamp"> | null> => {
    return await this.db.getFirstAsync<Pick<Snapshot, "story" | "timestamp">>(
      `SELECT story, timestamp FROM snapshots WHERE item = $item;`,
      { $item: item },
    );
  };

  public get = async (
    item: number,
  ): Promise<Pick<Snapshot, "story" | "comments" | "timestamp"> | null> => {
    return await this.db.getFirstAsync<Pick<Snapshot, "story" | "comments" | "timestamp">>(
      `SELECT story, comments, timestamp FROM snapshots WHERE item = $item;`,
      { $item: item },
    );
  };

  public put = async (snapshot: Omit<Snapshot, "timestamp">): Promise<void> => {
    await this.db.runAsync(
      `INSERT OR REPLACE INTO snapshots
      (item, story, comments, story_created_at, timestamp) VALUES
      ($item, $story, $comments, $story_created_at, $timestamp);`,
      {
        $item: snapshot.item,
        $story: snapshot.story,
        $comments: snapshot.comments,
        $story_created_at: snapshot.story_created_at,
        $timestamp: Date.now(),
      },
    );
  };

  public update = async (
    snapshot: Omit<Snapshot, "timestamp">,
    key: ListKey = ListKey.Bookmarks,
  ): Promise<boolean> => {
    const { changes } = await this.db.runAsync(
      `INSERT INTO snapshots
      (item, story, comments, story_created_at, timestamp)
      SELECT $item, $story, $comments, $story_created_at, $timestamp
      WHERE EXISTS (SELECT 1 FROM ${key} WHERE item = $item)
      ON CONFLICT (item) DO UPDATE SET
        story = excluded.story,
        story_created_at = excluded.story_created_at,
        comments = CASE
          WHEN snapshots.timestamp < snapshots.story_created_at + $period THEN excluded.comments
          ELSE snapshots.comments
        END,
        timestamp = excluded.timestamp;`,
      {
        $item: snapshot.item,
        $story: snapshot.story,
        $comments: snapshot.comments,
        $story_created_at: snapshot.story_created_at,
        $timestamp: Date.now(),
        $period: COMMENTING_PERIOD,
      },
    );
    return changes > 0;
  };

  public prune = async (key: ListKey = ListKey.Bookmarks): Promise<void> => {
    await this.db.runAsync(
      `DELETE FROM snapshots
      WHERE item NOT IN (SELECT item FROM ${key});`,
    );
  };

  public deleteTargets = async (
    items: number[],
    key: ListKey = ListKey.Bookmarks,
  ): Promise<void> => {
    if (items.length === 0) return;
    const placeholders = items.map((_, i) => `$${i + 1}`).join(", ");
    const params = Object.fromEntries(items.map((item, i) => [`$${i + 1}`, item]));
    await this.db.withExclusiveTransactionAsync(async (tx) => {
      await tx.runAsync(`DELETE FROM ${key} WHERE item IN (${placeholders});`, params);
      await tx.runAsync(`DELETE FROM snapshots WHERE item IN (${placeholders});`, params);
    });
  };

  public listTargets = async (key: ListKey = ListKey.Bookmarks): Promise<number[]> => {
    const rows = await this.db.getAllAsync<{ item: number }>(
      `SELECT b.item FROM ${key} b
      LEFT JOIN snapshots s ON s.item = b.item
      WHERE s.item IS NULL OR s.timestamp < s.story_created_at + $period
      ORDER BY b.id DESC;`,
      { $period: COMMENTING_PERIOD },
    );
    return rows.map((row) => row.item);
  };
}

export default new Snapshots(database);
