import { type SQLiteDatabase } from "expo-sqlite";
import { atom, useAtomValue } from "jotai";

import { Story, type FeedItem, type Item } from "~/client/models";

import { $user } from "./auth";
import database from "./storage/database";

const DEFAULT_LIMIT = 15;

export type ListPagination = {
  limit?: number;
  cursor?: number;
};

export type ListFilters = {
  search?: string;
  unread?: boolean;
};

export type ListItem = { id: number; item: number };
export type ReadItem = ListItem;
export type BookmarkItem = ListItem;
export type FavoriteItem = ListItem & { owner: string };
export type UpvoteItem = ListItem & { owner: string; timestamp: number | null };

export type CachedListItem = ListItem & { cached: FeedItem | null };

export const ListKey = {
  Reads: "reads",
  Bookmarks: "bookmarks",
  Favorites: "favorites",
  Upvotes: "upvotes",
} as const;
// eslint-disable-next-line @typescript-eslint/no-redeclare
export type ListKey = (typeof ListKey)[keyof typeof ListKey];

const SCOPED_LIST_KEYS = [ListKey.Favorites, ListKey.Upvotes] as const;
export type ScopedListKey = (typeof SCOPED_LIST_KEYS)[number];

type ListMeta = { scoped: false; owner: null } | { scoped: true; owner: string | null };
type ScopedListMeta = Exclude<ListMeta, { scoped: false }>;

const isScopedList = (key: ListKey): key is ScopedListKey => SCOPED_LIST_KEYS.includes(key as any);

export function getListMeta(key: ScopedListKey, user?: string): ScopedListMeta;
export function getListMeta(key: ListKey, user?: string): ListMeta;
export function getListMeta(key: ListKey, user?: string): ListMeta {
  if (isScopedList(key)) return { scoped: true, owner: user ?? null };
  return { scoped: false, owner: null };
}

export default class Repository {
  constructor(
    private db: SQLiteDatabase,
    private user?: string,
  ) {}

  private getCheckedListMeta(key: ScopedListKey): ScopedListMeta & { owner: string };
  private getCheckedListMeta(key: ListKey): ListMeta;
  private getCheckedListMeta(key: ListKey): ListMeta {
    if (isScopedList(key) && !this.user) throw new Error(`user is not set for scoped list ${key}`);
    return getListMeta(key, this.user);
  }

  public async clearReads(): Promise<void> {
    await this.db.runAsync(`DELETE FROM ${ListKey.Reads};`);
    await this.pruneCachedItems();
  }

  public cacheItems = async (items: Item[]): Promise<void> => {
    const dump = (item: Item): string | null => {
      const { children: _children, ...data } = item as Item & { children?: unknown };
      const { success, data: story } = Story.safeParse(data);
      return success ? JSON.stringify(story) : null;
    };
    const rows = items
      .map((item) => ({ id: item.id, data: dump(item) }))
      .filter((row): row is { id: number; data: string } => !!row.data);
    if (rows.length === 0) return;
    await this.db.runAsync(
      `INSERT INTO items (id, data, timestamp) VALUES
      ${rows.map((_, i) => `($id${i}, $data${i}, $now)`).join(", ")}
      ON CONFLICT (id) DO UPDATE SET
        data = excluded.data,
        timestamp = excluded.timestamp;`,
      {
        $now: Date.now(),
        ...Object.fromEntries(
          rows.flatMap((row, i) => [
            [`$id${i}`, row.id],
            [`$data${i}`, row.data],
          ]),
        ),
      },
    );
  };

  private pruneCachedItems = async (): Promise<void> => {
    await this.db.runAsync(
      `DELETE FROM items WHERE id NOT IN (
        SELECT item FROM ${ListKey.Reads} UNION
        SELECT item FROM ${ListKey.Bookmarks}
      );`,
    );
  };

  private listCachedItems = async (
    key: Exclude<ListKey, ScopedListKey>,
    filters: ListFilters = {},
    pagination: ListPagination = {},
  ): Promise<CachedListItem[]> => {
    const parse = (data: string | null): FeedItem | null => {
      if (!data) return null;
      const { success, data: story } = Story.safeParse(JSON.parse(data));
      return success ? story : null;
    };
    const escapeLikeTerm = (value: string): string =>
      value.replace(/[\\%_]/g, (char) => `\\${char}`);

    const terms = filters.search?.trim().split(/\s+/).filter(Boolean) ?? [];
    const rows = await this.db.getAllAsync<ListItem & { data: string | null }>(
      `SELECT l.id, l.item, items.data FROM ${key} l
      LEFT JOIN items ON items.id = l.item WHERE l.id < $cursor
      ${terms.map((_, i) => `AND json_extract(items.data, '$.title') LIKE $term${i} ESCAPE '\\'`).join("\n")}
      ${filters.unread ? `AND NOT EXISTS (SELECT 1 FROM ${ListKey.Reads} r WHERE r.item = l.item)` : ``}
      ORDER BY l.id DESC LIMIT $limit;`,
      {
        $cursor: pagination.cursor || Number.MAX_SAFE_INTEGER,
        $limit: pagination.limit || DEFAULT_LIMIT,
        ...Object.fromEntries(terms.map((term, i) => [`$term${i}`, `%${escapeLikeTerm(term)}%`])),
      },
    );
    return rows.map(({ data, ...row }) => ({ ...row, cached: parse(data) }));
  };

  private list = async <T extends ListItem>(
    key: ListKey,
    pagination: ListPagination = {},
  ): Promise<T[]> => {
    const { scoped, owner } = this.getCheckedListMeta(key);
    return await this.db.getAllAsync<T>(
      `SELECT * FROM ${key}
      WHERE (
        id < $cursor
        ${scoped ? `AND owner = $owner` : ``}
      )
      ORDER BY id DESC
      LIMIT $limit;`,
      {
        $owner: owner,
        $cursor: pagination.cursor || Number.MAX_SAFE_INTEGER,
        $limit: pagination.limit || DEFAULT_LIMIT,
      },
    );
  };

  public listReads = async (
    filters: ListFilters = {},
    pagination: ListPagination = {},
  ): Promise<CachedListItem[]> => {
    return await this.listCachedItems(ListKey.Reads, filters, pagination);
  };

  public listBookmarks = async (
    filters: ListFilters = {},
    pagination: ListPagination = {},
  ): Promise<CachedListItem[]> => {
    return await this.listCachedItems(ListKey.Bookmarks, filters, pagination);
  };

  public listFavorites = async (pagination: ListPagination = {}): Promise<FavoriteItem[]> => {
    return await this.list<FavoriteItem>(ListKey.Favorites, pagination);
  };

  public listUpvotes = async (pagination: ListPagination = {}): Promise<UpvoteItem[]> => {
    return await this.list<UpvoteItem>(ListKey.Upvotes, pagination);
  };

  private get = async <T extends ListItem>(
    key: ListKey,
    items: number[],
  ): Promise<Map<number, T>> => {
    const { scoped, owner } = this.getCheckedListMeta(key);
    const rows = await this.db.getAllAsync<T>(
      `SELECT * FROM ${key}
      WHERE item IN (${items.map((_, i) => `$${i}`).join(", ")})
      ${scoped ? `AND owner = $owner` : ``};`,
      {
        $owner: owner,
        ...Object.fromEntries(items.map((item, i) => [`$${i}`, item])),
      },
    );
    return new Map(rows.map((row) => [row.item, row]));
  };

  public getReads = async (items: number[]): Promise<Map<number, ReadItem>> => {
    return await this.get<ReadItem>(ListKey.Reads, items);
  };

  public getBookmarks = async (items: number[]): Promise<Map<number, BookmarkItem>> => {
    return await this.get<BookmarkItem>(ListKey.Bookmarks, items);
  };

  public getFavorites = async (items: number[]): Promise<Map<number, FavoriteItem>> => {
    return await this.get<FavoriteItem>(ListKey.Favorites, items);
  };

  public getUpvotes = async (items: number[]): Promise<Map<number, UpvoteItem>> => {
    return await this.get<UpvoteItem>(ListKey.Upvotes, items);
  };

  private toggle = async (key: ListKey, item: number, value: boolean): Promise<void> => {
    const params = { $item: item };
    if (value) {
      await this.db.runAsync(`INSERT OR REPLACE INTO ${key} (item) VALUES ($item);`, params);
    } else {
      await this.db.runAsync(`DELETE FROM ${key} WHERE item = $item;`, params);
      await this.pruneCachedItems();
    }
  };

  public toggleRead = async (item: number, value: boolean): Promise<void> => {
    await this.toggle(ListKey.Reads, item, value);
  };

  public toggleBookmark = async (item: number, value: boolean): Promise<void> => {
    await this.toggle(ListKey.Bookmarks, item, value);
  };

  public toggleFavorite = async (item: number, value: boolean): Promise<void> => {
    const { owner } = this.getCheckedListMeta(ListKey.Favorites);
    const params = { $item: item, $owner: owner };
    if (value) {
      await this.db.runAsync(
        `INSERT OR IGNORE INTO ${ListKey.Favorites}
        (item, owner) VALUES
        ($item, $owner);`,
        params,
      );
    } else {
      await this.db.runAsync(
        `DELETE FROM ${ListKey.Favorites}
        WHERE item = $item AND owner = $owner;`,
        params,
      );
    }
  };

  public toggleUpvote = async (item: number, value: boolean): Promise<void> => {
    const { owner } = this.getCheckedListMeta(ListKey.Upvotes);
    const params = { $item: item, $owner: owner };
    if (value) {
      await this.db.runAsync(
        `INSERT OR IGNORE INTO ${ListKey.Upvotes}
        (item, owner, timestamp) VALUES
        ($item, $owner, $timestamp);`,
        { ...params, $timestamp: Date.now() },
      );
    } else {
      await this.db.runAsync(
        `DELETE FROM ${ListKey.Upvotes}
        WHERE item = $item AND owner = $owner;`,
        params,
      );
    }
  };

  public async syncScopedList(key: ScopedListKey, items: number[]): Promise<void> {
    const BATCH_SIZE = 100;

    const { owner } = this.getCheckedListMeta(key);

    await this.db.withExclusiveTransactionAsync(async (tx) => {
      await tx.runAsync(`CREATE TEMP TABLE IF NOT EXISTS sync_${key} (item INTEGER PRIMARY KEY);`);

      for (let offset = 0; offset < items.length; offset += BATCH_SIZE) {
        const batch = items.slice(offset, offset + BATCH_SIZE);
        const values = batch.map((_, i) => `($${i})`).join(", ");
        await tx.runAsync(
          `INSERT OR REPLACE INTO sync_${key} (item) VALUES ${values};`,
          Object.fromEntries(batch.map((item, i) => [`$${i}`, item])),
        );
      }

      await tx.runAsync(
        `DELETE FROM ${key} WHERE owner = $owner
        AND item NOT IN (SELECT item FROM sync_${key});`,
        { $owner: owner },
      );
      if (key === ListKey.Upvotes) {
        await tx.runAsync(
          `INSERT OR IGNORE INTO ${key} (item, timestamp, owner)
          SELECT item, NULL, $owner FROM sync_${key};`,
          { $owner: owner },
        );
      }
      if (key === ListKey.Favorites) {
        await tx.runAsync(
          `INSERT OR IGNORE INTO ${key} (item, owner)
          SELECT item, $owner FROM sync_${key};`,
          { $owner: owner },
        );
      }
      await tx.runAsync(`DROP TABLE sync_${key};`);
    });
  }
}

export const $repository = atom((get) => {
  const username = get($user)?.username;
  return new Repository(database, username);
});

export const useRepository = () => useAtomValue($repository);
