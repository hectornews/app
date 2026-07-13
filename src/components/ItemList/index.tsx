import { useCallback, useState } from "react";
import { Text, View } from "react-native";
import { type UseInfiniteQueryResult, type UseQueryResult } from "@tanstack/react-query";
import {
  FlashList,
  type FlashListProps,
  type FlashListRef,
  type ListRenderItem,
} from "@shopify/flash-list";

import { isItemStory, type Item, type Story } from "~/client";

import { Spinner } from "../primitives";
import QueryState from "../QueryState";
import ItemListStory, { type ItemListStoryProps } from "./Story";

export type ItemListProps<T extends Item> = Omit<FlashListProps<T>, "data" | "renderItem"> & {
  ref?: React.Ref<FlashListRef<T>>;
  items: T[];
  infiniteQuery: UseInfiniteQueryResult;
  dependentQueries?: UseQueryResult[];
  extraItemProps?: (
    item: T,
    index: number,
  ) => T extends Story ? Omit<ItemListStoryProps, "story"> : never;
  renderItemPredicate?: (item: T, index: number) => boolean;
};

export default function ItemList<T extends Item>({
  ref,
  items,
  infiniteQuery,
  dependentQueries = [],
  extraItemProps,
  renderItemPredicate,
  contentContainerClassName,
  ...props
}: ItemListProps<T>) {
  const [refreshing, setRefreshing] = useState(false);

  const renderItem: ListRenderItem<T> = useCallback(
    // FIXME: performance issue here?
    ({ item, index }) => {
      if (!(renderItemPredicate?.(item, index) ?? true)) return null;
      const props = extraItemProps?.(item, index);
      return (
        <>
          {isItemStory(item) ? (
            <ItemListStory story={item} {...props} />
          ) : item.type === "comment" ? (
            // <ItemListComment comment={item} {...props} />
            <></>
          ) : null}
          <View className="bg-outline h-px" />
        </>
      );
    },
    [extraItemProps, renderItemPredicate],
  );

  return (
    <FlashList
      ref={ref}
      data={items}
      keyExtractor={(item) => item.id.toString()}
      renderItem={renderItem}
      onEndReached={() => {
        if (infiniteQuery.hasNextPage && !infiniteQuery.isFetchingNextPage) {
          infiniteQuery?.fetchNextPage();
        }
      }}
      onEndReachedThreshold={0.5}
      onRefresh={() => {
        setRefreshing(true);
        Promise.all(dependentQueries.map((q) => q.refetch()))
          .then(() => infiniteQuery.refetch())
          .finally(() => setRefreshing(false));
      }}
      refreshing={refreshing}
      scrollEnabled={items.length > 0}
      removeClippedSubviews={true}
      showsVerticalScrollIndicator={false}
      contentContainerClassName={cn("grow", contentContainerClassName)}
      ListEmptyComponent={
        <QueryState query={[infiniteQuery, ...dependentQueries]} emptyText="No Items" />
      }
      ListFooterComponent={
        infiniteQuery.isFetchingNextPage ? (
          <View className="min-h-20 justify-center">
            <Spinner />
          </View>
        ) : !infiniteQuery.hasNextPage && items.length > 0 ? (
          <Text className="text-on-surface-ghost my-5 text-center text-sm font-medium">
            – END –
          </Text>
        ) : null
      }
      {...props}
    />
  );
}
