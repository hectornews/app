import { useCallback, useMemo } from "react";
import { useMMKVObject } from "react-native-mmkv";
import { useAtomValue } from "jotai";

import { $user } from "./auth";
import { storage, StorageKey } from "./store";

const useList = <T>(key: StorageKey) => {
  const user = useAtomValue($user);
  if (key === StorageKey.Favorites || key === StorageKey.Upvotes) {
    key = `${key}@${user?.username ?? ""}` as StorageKey;
  }
  const [items = [], setItems] = useMMKVObject<T[]>(key, storage);
  return [items, setItems] as const;
};

const useListToggle = <T>(
  key: StorageKey,
  item: T | (() => T),
  extractItemKey?: (item: T) => number,
) => {
  const getItem = useMemo(() => (item instanceof Function ? item : () => item), [item]);
  const getItemKey = useMemo(() => extractItemKey ?? ((item: T) => item), [extractItemKey]);

  const [items, setItems] = useList<T>(key);

  const value = useMemo(
    () => items.find((i) => getItemKey(i) === getItemKey(getItem())),
    [items, getItem, getItemKey],
  );

  const toggle = useCallback(
    (_value?: boolean) =>
      setItems((old = []) => {
        const _item = getItem();
        const deduped = old.filter((i) => getItemKey(i) !== getItemKey(_item));
        if (_value ?? value === undefined) {
          return [_item, ...deduped];
        }
        return deduped;
      }),
    [setItems, getItem, getItemKey, value],
  );

  return [value !== undefined, toggle, value] as const;
};

export const useReads = () => useList<number>(StorageKey.Reads);
export const useReadToggle = (id: number) => useListToggle(StorageKey.Reads, id);

export const useBookmarks = () => useList<number>(StorageKey.Bookmarks);
export const useBookmarkToggle = (id: number) => useListToggle(StorageKey.Bookmarks, id);

export const useFavorites = () => useList<number>(StorageKey.Favorites);
export const useFavoriteToggle = (id: number) => useListToggle(StorageKey.Favorites, id);

type Upvote = { id: number; $timestamp?: number };

export const useUpvotes = () => useList<Upvote>(StorageKey.Upvotes);
export const useUpvoteToggle = (id: number) =>
  useListToggle<Upvote>(
    StorageKey.Upvotes,
    () => ({ id, $timestamp: Date.now() }),
    (item) => item.id,
  );
