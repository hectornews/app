import { useImperativeHandle, useRef } from "react";
import { Alert, TextInput, View } from "react-native";
import { TrashIcon } from "lucide-react-native";

import { SearchInput, StackHeader, Touchable } from "~/components";
import { useClearReadsMutation } from "~/store/repository";

export type HeaderHandle = {
  getInputRef: () => TextInput;
};

export default function Header({
  ref,
  search,
  onSearchChange,
}: {
  ref: React.Ref<HeaderHandle>;
  search: string;
  onSearchChange: (value: string) => void;
}) {
  const input = useRef<TextInput>(null);

  const { mutate: clearReads } = useClearReadsMutation();

  const handleClearReads = () => {
    Alert.alert("Clear Reading History", "Are you sure you want to clear your reading history?", [
      {
        text: "Cancel",
        style: "cancel",
      },
      {
        text: "Clear",
        style: "destructive",
        onPress: () => clearReads(),
      },
    ]);
  };

  useImperativeHandle(ref, () => ({
    getInputRef: () => input.current!,
  }));

  return (
    <StackHeader>
      <StackHeader.Content>
        <StackHeader.LeftGroup>
          <StackHeader.BackButton />
        </StackHeader.LeftGroup>
        <StackHeader.Title centered={true}>Reading History</StackHeader.Title>
        <StackHeader.RightActions>
          <Touchable
            hitSlop={{
              top: 12,
              bottom: 12,
              left: 8,
              right: 8,
            }}
            activeOpacity={0.75}
            onPress={() => handleClearReads()}>
            <TrashIcon size={24} color={"red"} />
          </Touchable>
        </StackHeader.RightActions>
      </StackHeader.Content>
      <View className="px-4 pb-2.5">
        <SearchInput ref={input} debounce={150} value={search} onChangeText={onSearchChange} />
      </View>
    </StackHeader>
  );
}
