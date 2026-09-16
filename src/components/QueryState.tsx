import { Text, View } from "react-native";

import { Spinner, Touchable } from "./primitives";

export default function QueryState({
  query,
  emptyText = "No Data",
}: {
  query: {
    isError: boolean;
    isPending: boolean;
    isSuccess: boolean;
    refetch: () => Promise<unknown>;
  };
  emptyText?: string;
}) {
  return (
    <View className="min-h-40 flex-1 items-center justify-center">
      {query.isError && (
        <View className="items-center gap-5 py-6">
          <View className="items-center gap-2">
            <Text className="text-accent text-xl font-bold">(X_X)</Text>
            <Text className="text-on-surface-ghost text-sm font-medium">something went wrong</Text>
          </View>
          <Touchable activeOpacity={0.5} onPress={() => query.refetch()}>
            <Text className="text-on-surface-primary font-medium">Try Again</Text>
          </Touchable>
        </View>
      )}
      {query.isPending && !query.isError && <Spinner />}
      {query.isSuccess && (
        <Text className="text-on-surface-ghost text-base font-medium">{emptyText}</Text>
      )}
    </View>
  );
}
