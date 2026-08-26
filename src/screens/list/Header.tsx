import { useImperativeHandle, useRef, useState } from "react";
import { Alert, type TextInput } from "react-native";
import {
  CheckIcon,
  ChevronDownIcon,
  MoreHorizontalIcon,
  SearchIcon,
  TrashIcon,
} from "lucide-react-native";

import { useReadListItemsQuery } from "~/client/hooks";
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
  const [searching, setSearching] = useState(false);

  const $input = useRef<TextInput>(null);

  useImperativeHandle($header, () => ({
    getInputRef: () => $input.current!,
  }));

  const { data: reads = [] } = useReadListItemsQuery();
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
        {!searching && (
          <>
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
            <Touchable
              hitSlop={8}
              activeScale={0.9}
              className="ml-auto"
              onPress={() => setSearching(true)}>
              <SearchIcon size={22} color={colors.secondaryOnSurface} />
            </Touchable>
          </>
        )}
        {searching && (
          <SearchInput
            ref={$input}
            debounce={150}
            autoFocus={true}
            value={search}
            onChangeText={onSearchChange}
            onBlur={() => setSearching(!!search.trim())}
          />
        )}
        {tab === Tab.Bookmarks && <FilterMenu value={filter} onValueChange={onFilterChange} />}
        {tab === Tab.History && !searching && (
          <Menu>
            <Menu.Button className="size-8.5 rounded-lg">
              <MoreHorizontalIcon size={22} color={colors.secondaryOnSurface} />
            </Menu.Button>
            <Menu.Modal>
              <Menu.Item
                disabled={reads.length === 0}
                destructive={true}
                label="Clear History"
                Icon={TrashIcon}
                onPress={handleClearHistory}
              />
            </Menu.Modal>
          </Menu>
        )}
      </TabHeader.Content>
    </TabHeader>
  );
}
