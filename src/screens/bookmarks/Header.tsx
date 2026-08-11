import { useImperativeHandle, useRef } from "react";
import { TextInput, View } from "react-native";

import { FilterMenu, SearchInput, TabHeader } from "~/components";
import { type Filter } from "~/utils/filter";

export type HeaderHandle = {
  getInputRef: () => TextInput;
};

export default function Header({
  ref,
  filter,
  search,
  onFilterChange,
  onSearchChange,
}: {
  ref: React.Ref<HeaderHandle>;
  filter: Filter;
  search: string;
  onFilterChange: (value: Filter) => void;
  onSearchChange: (value: string) => void;
}) {
  const input = useRef<TextInput>(null);

  useImperativeHandle(ref, () => ({
    getInputRef: () => input.current!,
  }));

  return (
    <TabHeader>
      <TabHeader.Content>
        <TabHeader.DrawerButton />
        <TabHeader.Title>Bookmarks</TabHeader.Title>
        <View className="ml-auto">
          <FilterMenu value={filter} onValueChange={onFilterChange} />
        </View>
        {/* {!searching && (
          <>
            <TabHeader.Title>Bookmarks</TabHeader.Title>
            <Touchable
              hitSlop={8}
              activeScale={0.9}
              className="ml-auto"
              onPress={() => setSearching(true)}>
              <SearchIcon size={22} color={colors.secondaryOnSurface} />
            </Touchable>
          </>
        )} */}
        {/* {searching && (
          <>
            <SearchInput
              ref={input}
              debounce={150}
              autoFocus={true}
              value={value}
              onChangeText={onValueChange}
              onBlur={() => setSearching(false)}
            />
            <Touchable hitSlop={8} activeScale={0.9} onPress={() => setSearching(false)}>
              <XIcon size={22} color={colors.secondaryOnSurface} />
            </Touchable>
          </>
        )} */}
      </TabHeader.Content>
      <View className="px-4 pb-2.5">
        <SearchInput ref={input} debounce={150} value={search} onChangeText={onSearchChange} />
      </View>
    </TabHeader>
  );
}
