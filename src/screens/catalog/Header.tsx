import { memo } from "react";
import { View } from "react-native";
import { CalendarIcon, CheckIcon, SortDescIcon } from "lucide-react-native";

import { Search } from "~/client";
import { Menu, Pager, SearchInput, TabHeader } from "~/components";
import { type PagerHandle } from "~/components/Pager";

const MemoizedPagerHeader = memo<typeof Pager.Header<Search.Tag>>(Pager.Header);

const SORT_LABELS = {
  [Search.Sort.Popularity]: "Popularity",
  [Search.Sort.Date]: "Date",
} as const;

const DATE_RANGE_LABELS = {
  [Search.DateRange.Day]: "Today",
  [Search.DateRange.Week]: "This Week",
  [Search.DateRange.Month]: "This Month",
  [Search.DateRange.Year]: "This Year",
  [Search.DateRange.All]: "All Time",
} as const;

export default function Header({
  pager,
  tag,
  params,
  onTagChange,
  onParamsChange,
}: {
  pager: React.RefObject<PagerHandle | null>;
  tag: Search.Tag;
  params: Omit<Search.Params, "tag">;
  onTagChange: (tag: Search.Tag) => void;
  onParamsChange: (params: Omit<Search.Params, "tag">) => void;
}) {
  return (
    <TabHeader>
      <TabHeader.Content>
        <TabHeader.DrawerButton />
        <SearchInput
          debounce={300}
          value={params.query}
          onChangeText={(query) => onParamsChange({ ...params, query })}
        />
      </TabHeader.Content>
      <MemoizedPagerHeader ref={pager} value={tag} onValueChange={onTagChange}>
        <Pager.Header.ButtonWithMenu label="Stories" value={Search.Tag.Story}>
          <View className="gap-2">
            <View className="gap-2">
              <Menu.Label Icon={SortDescIcon}>Sort by</Menu.Label>
              <View>
                {Object.entries(Search.Sort).map(([key, value]) => (
                  <Menu.Item
                    key={key}
                    label={SORT_LABELS[value]}
                    Icon={params.sort === value ? CheckIcon : undefined}
                    onPress={() => onParamsChange({ ...params, sort: value })}
                  />
                ))}
              </View>
            </View>
            <View className="gap-2">
              <Menu.Label Icon={CalendarIcon}>Date from</Menu.Label>
              {Object.entries(Search.DateRange).map(([key, value]) => (
                <Menu.Item
                  key={key}
                  label={DATE_RANGE_LABELS[value]}
                  Icon={params.range === value ? CheckIcon : undefined}
                  onPress={() => onParamsChange({ ...params, range: value })}
                />
              ))}
            </View>
          </View>
        </Pager.Header.ButtonWithMenu>
        <Pager.Header.Button label="Comments" value={Search.Tag.Comment} />
      </MemoizedPagerHeader>
    </TabHeader>
  );
}
