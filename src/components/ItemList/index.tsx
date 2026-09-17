import { useCallback, useState } from "react";
import { Platform, RefreshControl, Text, View } from "react-native";
import {
  FlashList,
  type FlashListProps,
  type FlashListRef,
  type ListRenderItem,
} from "@shopify/flash-list";

import { type ListQueryResult } from "~/client/hooks";
import { isItemStory, type Item, type Story } from "~/client/models";
import { useColorVariables } from "~/utils";

import { Spinner } from "../primitives";
import QueryState from "../QueryState";
import ItemListComment, { type ItemListCommentProps } from "./Comment";
import ItemListStory, { type ItemListStoryProps } from "./Story";

export type ItemListProps<T extends Item> = Omit<
  FlashListProps<T>,
  "ref" | "data" | "renderItem"
> & {
  ref?: React.Ref<FlashListRef<T>>;
  query: Omit<ListQueryResult<unknown>, "data">;
  items: T[];
  extraItemProps?: (
    item: T,
    index: number,
  ) => T extends Story ? Omit<ItemListStoryProps, "story"> : Omit<ItemListCommentProps, "comment">;
};

export default function ItemList<T extends Item = Item>({
  ref,
  query,
  items,
  extraItemProps,
  progressViewOffset,
  contentContainerClassName,
  ...props
}: ItemListProps<T>) {
  const [refreshing, setRefreshing] = useState(false);

  const renderItem: ListRenderItem<T> = useCallback(
    ({ item, index }) => {
      const props = extraItemProps?.(item, index);
      return (
        <>
          {isItemStory(item) ? (
            <ItemListStory story={item} {...props} />
          ) : item.type === "comment" ? (
            <ItemListComment comment={item} {...props} />
          ) : null}
          <View className="bg-outline h-px" />
        </>
      );
    },
    [extraItemProps],
  );

  const colors = useColorVariables();

  return (
    <View className="grow">
      <FlashList
        ref={ref}
        data={items}
        keyExtractor={(item) => item.id.toString()}
        renderItem={renderItem}
        onEndReached={() => {
          if (query.hasNextPage && !query.isFetchingNextPage) {
            query.fetchNextPage();
          }
        }}
        onEndReachedThreshold={0.5}
        scrollEnabled={query.isSuccess}
        initialScrollIndex={0}
        removeClippedSubviews={true}
        showsVerticalScrollIndicator={false}
        // disable this to make sure the list doesn't get stuck
        // when new items are added to the top of the list
        maintainVisibleContentPosition={{ disabled: true }}
        refreshControl={
          <RefreshControl
            {...Platform.select({
              android: {
                progressViewOffset,
                colors: [colors.accent],
                progressBackgroundColor: colors.primarySurface,
              },
            })}
            enabled={query.isSuccess}
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              query.refetch().finally(() => setRefreshing(false));
            }}
          />
        }
        ListEmptyComponent={Platform.select({
          ios: (
            <View style={{ top: props.contentInset?.top }}>
              <QueryState query={query} emptyText="No Items" />
            </View>
          ),
          android: <QueryState query={query} emptyText="No Items" />,
        })}
        ListFooterComponent={
          query.isFetchingNextPage ? (
            <View className="min-h-20 justify-center">
              <Spinner />
            </View>
          ) : !query.hasNextPage && items.length > 0 ? (
            <View className="items-center justify-center py-6">
              <Text className="text-on-surface-ghost text-center text-sm font-medium">– END –</Text>
            </View>
          ) : null
        }
        contentContainerClassName={cn("grow", contentContainerClassName)}
        {...props}
      />
    </View>
  );
}
