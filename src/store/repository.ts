import { useMemo } from "react";
import { useMutation, useQuery, type InfiniteData } from "@tanstack/react-query";
import { openDatabaseAsync, useSQLiteContext, type SQLiteDatabase } from "expo-sqlite";
import { atom, useAtomValue } from "jotai";
import { withAtomEffect } from "jotai-effect";

import $client from "~/client";
import { ProfileList, Tag } from "~/client/models";
import { $queryClient } from "~/client/utils";

import { $user, useUser } from "./auth";
import { DATABASE_NAME } from "./storage/database";

const DEFAULT_LIMIT = 15;

export type ListPagination = {
  limit?: number;
  cursor?: number;
};

export type ListItem = { id: number; item: number };
export type ReadItem = ListItem;
export type BookmarkItem = ListItem;
export type FavoriteItem = ListItem & { owner: string };
export type UpvoteItem = ListItem & { owner: string; timestamp: number | null };

export const ListKey = {
  Reads: "reads",
  Bookmarks: "bookmarks",
  Favorites: "favorites",
  Upvotes: "upvotes",
} as const;
// eslint-disable-next-line @typescript-eslint/no-redeclare
export type ListKey = (typeof ListKey)[keyof typeof ListKey];

const SCOPED_LIST_KEYS = [ListKey.Favorites, ListKey.Upvotes] as const;
type ScopedListKey = (typeof SCOPED_LIST_KEYS)[number];
const SCOPED_LIST_KEY_SET: ReadonlySet<ListKey> = new Set(SCOPED_LIST_KEYS);

const ProfileListKey = {
  [ProfileList.Favorites]: ListKey.Favorites,
  [ProfileList.Upvoted]: ListKey.Upvotes,
} as const satisfies Record<ProfileList, ScopedListKey>;

type ListMeta =
  | {
      scoped: false;
      owner: null;
      queryKey: readonly ["repository", string];
    }
  | {
      scoped: true;
      owner: string | null;
      queryKey: readonly ["repository", string, string | null];
    };
type ScopedListMeta = Exclude<ListMeta, { scoped: false }>;

const isScopedList = (key: ListKey): key is ScopedListKey => SCOPED_LIST_KEY_SET.has(key);

export function getListMeta(key: ScopedListKey, user?: string): ScopedListMeta;
export function getListMeta(key: ListKey, user?: string): ListMeta;
export function getListMeta(key: ListKey, user?: string): ListMeta {
  if (isScopedList(key)) {
    const owner = user ?? null;
    return { scoped: true, owner: owner, queryKey: ["repository", key, owner] };
  }
  return { scoped: false, owner: null, queryKey: ["repository", key] };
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
  }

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

  public listReads = async (pagination: ListPagination = {}): Promise<ReadItem[]> => {
    return await this.list<ReadItem>(ListKey.Reads, pagination);
  };

  public listBookmarks = async (pagination: ListPagination = {}): Promise<ReadItem[]> => {
    return await this.list<ReadItem>(ListKey.Bookmarks, pagination);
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
      WHERE item IN (${items.map((_, i) => `$${i + 1}`).join(", ")})
      ${scoped ? `AND owner = $owner` : ``};`,
      {
        $owner: owner,
        ...Object.fromEntries(items.map((item, i) => [`$${i + 1}`, item])),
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
    if (value)
      await this.db.runAsync(`INSERT OR IGNORE INTO ${key} (item) VALUES ($item);`, params);
    else await this.db.runAsync(`DELETE FROM ${key} WHERE item = $item;`, params);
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

  public async syncProfileList(list: ProfileList, items: number[]): Promise<void> {
    const BATCH_SIZE = 100;

    const key = ProfileListKey[list];
    const { owner } = this.getCheckedListMeta(key);

    await this.db.withExclusiveTransactionAsync(async (tx) => {
      await tx.runAsync(`CREATE TEMP TABLE IF NOT EXISTS sync_${key} (item INTEGER PRIMARY KEY);`);

      for (let offset = 0; offset < items.length; offset += BATCH_SIZE) {
        const batch = items.slice(offset, offset + BATCH_SIZE);
        const values = batch.map((_, i) => `($${i + 1})`).join(", ");
        await tx.runAsync(
          `INSERT OR REPLACE INTO sync_${key} (item) VALUES ${values};`,
          Object.fromEntries(batch.map((item, i) => [`$${i + 1}`, item])),
        );
      }

      await tx.runAsync(
        `DELETE FROM ${key} WHERE owner = $owner
        AND item NOT IN (SELECT item FROM sync_${key});`,
        { $owner: owner },
      );
      if (list === ProfileList.Upvoted) {
        await tx.runAsync(
          `INSERT OR IGNORE INTO ${key} (item, timestamp, owner)
          SELECT item, NULL, $owner FROM sync_${key};`,
          { $owner: owner },
        );
      } else {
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

export const useRepository = () => {
  const db = useSQLiteContext();
  const user = useUser();
  return useMemo(() => new Repository(db, user?.username), [db, user]);
};

export const useClearReadsMutation = () => {
  const repo = useRepository();
  return useMutation({
    mutationFn: async () => await repo.clearReads(),
    onSuccess: (_data, _variables, _result, { client }) => {
      client.invalidateQueries({ queryKey: ["repository", ListKey.Reads] });
    },
  });
};

const useGetItemsQuery = <
  Items extends number | number[],
  TQueryFnData extends Map<number, ListItem>,
  TQueryData = Items extends number
    ? TQueryFnData extends Map<number, infer T>
      ? T | null
      : never
    : TQueryFnData,
>(
  {
    key,
    fn,
  }: {
    key: ListKey;
    fn: (items: number[]) => Promise<TQueryFnData>;
  },
  items: Items,
) => {
  const user = useUser();
  const { scoped, queryKey } = getListMeta(key, user?.username);
  const ids: number[] = Array.isArray(items) ? items : [items];
  return useQuery({
    queryKey: [...queryKey, items],
    queryFn: async ({ client }) => {
      const map = await fn(ids);
      ids.forEach((item) => client.setQueryData([...queryKey, item], map.get(item) ?? null));
      return (Array.isArray(items) ? map : (map.get(items) ?? null)) as TQueryData;
    },
    enabled: ids.length > 0 && (scoped ? !!user : true),
  });
};

export const useGetReadsQuery = <Items extends number | number[]>(items: Items) => {
  const repo = useRepository();
  return useGetItemsQuery({ key: ListKey.Reads, fn: repo.getReads }, items);
};

export const useGetBookmarksQuery = <Items extends number | number[]>(items: Items) => {
  const repo = useRepository();
  return useGetItemsQuery({ key: ListKey.Bookmarks, fn: repo.getBookmarks }, items);
};

export const useGetFavoritesQuery = <Items extends number | number[]>(items: Items) => {
  const repo = useRepository();
  return useGetItemsQuery({ key: ListKey.Favorites, fn: repo.getFavorites }, items);
};

export const useGetUpvotesQuery = <Items extends number | number[]>(items: Items) => {
  const repo = useRepository();
  return useGetItemsQuery({ key: ListKey.Upvotes, fn: repo.getUpvotes }, items);
};

const useToggleItemMutation = (
  {
    key,
    fn,
  }: {
    key: ListKey;
    fn: (item: number, value: boolean) => Promise<void>;
  },
  item: number,
) => {
  const user = useUser();
  const { queryKey } = getListMeta(key, user?.username);
  return useMutation({
    mutationFn: async (value: boolean) => await fn(item, value),
    onSuccess: (_data, value, _result, { client }) => {
      // only invalidate whole list queries when toggling on to let users
      // have the chance to undo the action, otherwise the item will disappear from the list immediately
      if (value) client.invalidateQueries({ queryKey: [...queryKey], exact: true });
      // invalidate the specific item query
      client.invalidateQueries({ queryKey: [...queryKey, item], exact: true });
      // invalidate batch queries that include this specific item
      client.invalidateQueries({
        queryKey: [...queryKey],
        predicate: ({ queryKey: _queryKey }) => {
          const keyParam = _queryKey.at(-1);
          return (
            _queryKey.length === queryKey.length + 1 &&
            Array.isArray(keyParam) &&
            keyParam.includes(item)
          );
        },
      });
    },
  });
};

export const useToggleReadMutation = (item: number) => {
  const repo = useRepository();
  return useToggleItemMutation({ key: ListKey.Reads, fn: repo.toggleRead }, item);
};

export const useToggleBookmarkMutation = (item: number) => {
  const repo = useRepository();
  return useToggleItemMutation({ key: ListKey.Bookmarks, fn: repo.toggleBookmark }, item);
};

const $syncProfileLists = withAtomEffect(atom(false), (get, set) => {
  const user = get($user); // sync when user changes
  if (!user || __DEV__) {
    if (user) console.debug("[repository] skipped profile list sync in development mode");
    return void set($syncProfileLists, true);
  }

  const fetchProfileListIds = async (list: ProfileList): Promise<Set<number>> => {
    const [stories, comments] = await Promise.all(
      [Tag.Stories, Tag.Comments].map(async (tag) => {
        const ids = new Set<number>();
        const next = $client.listProfileListItems(list, tag, user.username);
        let page = 0;
        let more = true;
        while (more) {
          const response = await next(page++);
          response.results.forEach((item) => ids.add(item.id));
          // pre-populate the query cache because why waste the opportunity
          $queryClient.setQueryData(
            [list, { tag, username: user.username }],
            (data: InfiniteData<typeof response, number>) =>
              ({
                ...data,
                pages: [...(data?.pages ?? []), response],
                pageParams: [...(data?.pageParams ?? []), page],
              }) satisfies InfiniteData<typeof response, number>,
          );
          more = response.more;
        }
        return ids;
      }),
    );
    return new Set([...stories, ...comments]);
  };

  (async () => {
    try {
      const db = await openDatabaseAsync(DATABASE_NAME);
      const repo = new Repository(db, user.username);

      const [upvoted, favorites] = await Promise.all([
        fetchProfileListIds(ProfileList.Upvoted),
        fetchProfileListIds(ProfileList.Favorites),
      ]);
      // execute sequentially to avoid deadlocks on the database transaction
      for (const [list, ids] of Object.entries({
        [ProfileList.Upvoted]: upvoted,
        [ProfileList.Favorites]: favorites,
      })) {
        await repo.syncProfileList(list as ProfileList, [...ids]);
      }
    } finally {
      set($syncProfileLists, true);
    }
  })();
});

export const useSyncProfileListsEffect = () => useAtomValue($syncProfileLists);
