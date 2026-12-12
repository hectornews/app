import { useImperativeHandle, useState } from "react";
import { Alert, View } from "react-native";
import {
  BookmarkIcon,
  ChevronDownIcon,
  HistoryIcon,
  MoreHorizontalIcon,
  SearchIcon,
  TrashIcon,
  XIcon,
} from "lucide-react-native";

import {
  FilterMenu,
  IconActionButton,
  Menu,
  SearchInput,
  TabHeader,
  Touchable,
} from "~/components";
import { useClearReadsMutation, useReadListItemsQuery } from "~/query/repository";
import { useColorVariables } from "~/utils";
import { Filter } from "~/utils/filter";

import { Tab } from "./utils";

const TAB_ICONS = {
  [Tab.Bookmarks]: BookmarkIcon,
  [Tab.History]: HistoryIcon,
} as const;

export type HeaderHandle = {
  setSearching: (value: boolean) => void;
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

  useImperativeHandle($header, () => ({ setSearching }));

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
                  <TabHeader.Title>{tab.toTitleCase()}</TabHeader.Title>
                  <ChevronDownIcon size={18} color={colors.ghostOnSurface} />
                </Touchable>
              </Menu.Trigger>
              <Menu.Modal>
                {Object.entries(Tab).map(([key, value]) => (
                  <Menu.Item
                    key={key}
                    Icon={TAB_ICONS[value]}
                    label={key}
                    checked={tab === value}
                    onPress={() => onTabChange(value)}
                  />
                ))}
              </Menu.Modal>
            </Menu>
            <IconActionButton
              Icon={SearchIcon}
              size={22}
              className="ml-auto"
              onPress={() => setSearching(true)}
            />
          </>
        )}
        {searching && (
          <View className="shrink flex-row items-center gap-2">
            <SearchInput
              debounce={150}
              autoFocus={true}
              value={search}
              onChangeText={onSearchChange}
              onBlur={() => setSearching(!!search.trim())}
            />
            <IconActionButton Icon={XIcon} size={22} onPress={() => setSearching(false)} />
          </View>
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
