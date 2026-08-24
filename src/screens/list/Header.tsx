import { useImperativeHandle, useRef } from "react";
import { Alert, View, type TextInput } from "react-native";
import { CheckIcon, ChevronDownIcon, TrashIcon } from "lucide-react-native";

import { FilterMenu, Menu, SearchInput, TabHeader, Touchable } from "~/components";
import { useClearReadsMutation } from "~/store/repository";
import { useColorVariables } from "~/utils";
import { Filter } from "~/utils/filter";

import { Tab } from "./tab";

export type HeaderHandle = {
  getInputRef: () => TextInput;
};

export default function Header({
  ref: $header,
  tab,
  filter = Filter.All,
  search,
  onTabChange,
  onFilterChange,
  onSearchChange,
}: {
  ref: React.Ref<HeaderHandle>;
  tab: Tab;
  filter?: Filter;
  search: string;
  onTabChange: (value: Tab) => void;
  onFilterChange: (value: Filter) => void;
  onSearchChange: (value: string) => void;
}) {
  const $input = useRef<TextInput>(null);

  useImperativeHandle($header, () => ({
    getInputRef: () => $input.current!,
  }));

  const { mutate: clearReads } = useClearReadsMutation();

  const handleClearHistory = () => {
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

  const colors = useColorVariables();

  return (
    <TabHeader>
      <TabHeader.Content>
        <TabHeader.DrawerButton />
        <Menu>
          <Menu.Trigger>
            <Touchable className="flex-row items-center gap-1.5">
              <TabHeader.Title>{tab.titlecase()}</TabHeader.Title>
              <ChevronDownIcon size={18} color={colors.ghostOnSurface} />
            </Touchable>
          </Menu.Trigger>
          <Menu.Modal>
            {Object.entries(Tab).map(([key, value]) => (
              <Menu.Item
                key={key}
                label={key}
                Icon={tab === value ? CheckIcon : undefined}
                onPress={() => onTabChange(value)}
              />
            ))}
          </Menu.Modal>
        </Menu>
        {tab === Tab.Bookmarks && (
          <View className="ml-auto">
            <FilterMenu value={filter} onValueChange={onFilterChange} />
          </View>
        )}
        {tab === Tab.History && (
          <Touchable
            hitSlop={8}
            activeOpacity={0.75}
            className="ml-auto"
            onPress={handleClearHistory}>
            <TrashIcon size={22} color={colors.iconDestructive} />
          </Touchable>
        )}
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
        <SearchInput ref={$input} debounce={150} value={search} onChangeText={onSearchChange} />
      </View>
    </TabHeader>
  );
}
