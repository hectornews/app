import { Text, TouchableOpacity, View } from "react-native";
import { type UseQueryResult } from "@tanstack/react-query";

import { Spinner } from "./primitives";

export default function QueryState({
  query,
  emptyText = "No Data",
}: {
  query: UseQueryResult | UseQueryResult[];
  emptyText?: string;
}) {
  const queries = Array.isArray(query) ? query : [query];
  const isError = queries.some((q) => q.isError);
  const isPending = queries.some((q) => q.isPending);
  const isSuccess = queries.every((q) => q.isSuccess);
  const refetch = () => queries.forEach((q) => q.refetch());
  return (
    <View className="min-h-40 flex-1 items-center justify-center">
      {isError && (
        <View className="items-center gap-5">
          <View className="items-center gap-2">
            <Text className="text-accent text-xl font-bold">(X_X)</Text>
            <Text className="text-on-surface-ghost text-sm font-medium">something went wrong</Text>
          </View>
          <TouchableOpacity onPress={() => refetch()}>
            <Text className="text-on-surface-primary font-medium">Try Again</Text>
          </TouchableOpacity>
        </View>
      )}
      {isPending && !isError && <Spinner />}
      {isSuccess && (
        <Text className="text-on-surface-ghost text-base font-medium">{emptyText}</Text>
      )}
    </View>
  );
}
