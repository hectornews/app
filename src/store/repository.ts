import { useMemo } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useSQLiteContext, type SQLiteDatabase } from "expo-sqlite";

import { useUser } from "./auth";

const DEFAULT_LIMIT = 15;

export type RepositoryPagination = {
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

export default class Repository {
  constructor(
    private db: SQLiteDatabase,
    private user?: string,
  ) {}

  public async clearReads(): Promise<void> {
    await this.db.runAsync(`DELETE FROM ${ListKey.Reads};`);
  }

  private list = async <T extends ListItem>(
    key: ListKey,
    scoped: boolean,
    pagination: RepositoryPagination = {},
  ): Promise<T[]> => {
    if (scoped && !this.user) {
      throw new Error("user is not set for scoped list");
    }
    pagination.limit ||= DEFAULT_LIMIT;
    pagination.cursor ||= Number.MAX_SAFE_INTEGER;
    return await this.db.getAllAsync<T>(`
      SELECT * FROM ${key}
      WHERE (
        id < ${pagination.cursor}
        ${scoped ? `AND owner = ${this.user}` : ``}
      )
      ORDER BY id DESC
      LIMIT ${pagination.limit};
    `);
  };

  public listReads = async (pagination: RepositoryPagination = {}): Promise<ReadItem[]> => {
    return await this.list<ReadItem>(ListKey.Reads, false, pagination);
  };

  public listBookmarks = async (pagination: RepositoryPagination = {}): Promise<ReadItem[]> => {
    return await this.list<ReadItem>(ListKey.Bookmarks, false, pagination);
  };

  public listFavorites = async (pagination: RepositoryPagination = {}): Promise<FavoriteItem[]> => {
    return await this.list<FavoriteItem>(ListKey.Favorites, true, pagination);
  };

  public listUpvotes = async (pagination: RepositoryPagination = {}): Promise<UpvoteItem[]> => {
    return await this.list<UpvoteItem>(ListKey.Upvotes, true, pagination);
  };

  private get = async <T extends ListItem>(
    key: ListKey,
    items: number[],
  ): Promise<Map<number, T>> => {
    const rows = await this.db.getAllAsync<T>(`
      SELECT * FROM ${key}
      WHERE item IN (${items.join(", ")});
    `);
    return new Map(rows.map((row) => [row.item, row]));
  };

  public getReads = async (items: number[]): Promise<Map<number, ReadItem>> => {
    return await this.get<ReadItem>(ListKey.Reads, items);
  };

  public getBookmarks = async (items: number[]): Promise<Map<number, BookmarkItem>> => {
    return await this.get<BookmarkItem>(ListKey.Bookmarks, items);
  };

  private toggle = async (key: ListKey, item: number, value: boolean): Promise<void> => {
    if (value) await this.db.runAsync(`INSERT OR IGNORE INTO ${key} (item) VALUES (${item});`);
    else await this.db.runAsync(`DELETE FROM ${key} WHERE item = ${item};`);
  };

  public toggleRead = async (item: number, value: boolean): Promise<void> => {
    await this.toggle(ListKey.Reads, item, value);
  };

  public toggleBookmark = async (item: number, value: boolean): Promise<void> => {
    await this.toggle(ListKey.Bookmarks, item, value);
  };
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
      client.invalidateQueries({ queryKey: [ListKey.Reads] });
    },
  });
};

const useGetItemsQuery = <
  Items extends number | number[],
  T extends ListItem,
  TQueryFnData extends Map<number, T>,
  TQueryData = Items extends number ? T | null : TQueryFnData,
  TData = TQueryData,
>(
  {
    key,
    fn,
    select,
  }: {
    key: ListKey;
    fn: (items: number[]) => Promise<TQueryFnData>;
    select?: (data: TQueryData) => TData;
  },
  items: Items,
) => {
  const ids: number[] = Array.isArray(items) ? items : [items];
  return useQuery({
    queryKey: [key, items],
    queryFn: async ({ client }) => {
      const map = await fn(ids);
      ids.forEach((item) => client.setQueryData([key, item], map.get(item) ?? null));
      return (Array.isArray(items) ? map : (map.get(items) ?? null)) as TQueryData;
    },
    select,
    enabled: ids.length > 0,
  });
};

export const useGetReadsQuery = <T extends number | number[]>(items: T) => {
  const repo = useRepository();
  return useGetItemsQuery({ key: ListKey.Reads, fn: repo.getReads }, items);
};

export const useGetBookmarksQuery = <T extends number | number[]>(items: T) => {
  const repo = useRepository();
  return useGetItemsQuery({ key: ListKey.Bookmarks, fn: repo.getBookmarks }, items);
};

const useToggleItemMutation = (
  { key, fn }: { key: ListKey; fn: (item: number, value: boolean) => Promise<void> },
  item: number,
) =>
  useMutation({
    mutationFn: async (value: boolean) => await fn(item, value),
    onSuccess: (_data, value, _result, { client }) => {
      // only invalidate queries for whole list when toggling on to let users
      // have the chance to undo the action, otherwise the item will disappear from the list immediately
      if (value) client.invalidateQueries({ queryKey: [key], exact: true });
      // invalidate the specific item query
      client.invalidateQueries({ queryKey: [key, item], exact: true });
      // invalidate batch queries that include this specific item
      client.invalidateQueries({
        queryKey: [key],
        predicate: ({ queryKey: [, keyParam] }) =>
          Array.isArray(keyParam) && keyParam.includes(item),
      });
    },
  });

export const useToggleReadMutation = (item: number) => {
  const repo = useRepository();
  return useToggleItemMutation({ key: ListKey.Reads, fn: repo.toggleRead }, item);
};

export const useToggleBookmarkMutation = (item: number) => {
  const repo = useRepository();
  return useToggleItemMutation({ key: ListKey.Bookmarks, fn: repo.toggleBookmark }, item);
};
