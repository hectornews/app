import React, { useImperativeHandle, useRef } from "react";
import { View, type TextInput } from "react-native";
import { CalendarIcon, CheckIcon, SortDescIcon } from "lucide-react-native";

import { Search } from "~/client/models";
import { Menu, SearchInput, TabHeader } from "~/components";
import Pager, { type PagerHandle } from "~/components/Pager";

const MemoizedPagerHeader = React.memo<typeof Pager.Header<Search.Tag>>(Pager.Header);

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

export type HeaderHandle = {
  getInputRef: () => TextInput;
};

export default function Header({
  ref: $header,
  $pager,
  tag,
  params,
  onTagChange,
  onParamsChange,
}: {
  ref: React.Ref<HeaderHandle>;
  $pager: React.RefObject<PagerHandle | null>;
  tag: Search.Tag;
  params: Omit<Search.Params, "tag">;
  onTagChange: (index: number, tag: Search.Tag) => void;
  onParamsChange: (params: Omit<Search.Params, "tag">) => void;
}) {
  const $input = useRef<TextInput>(null);

  useImperativeHandle($header, () => ({
    getInputRef: () => $input.current!,
  }));

  return (
    <TabHeader>
      <TabHeader.Content>
        <TabHeader.DrawerButton />
        <SearchInput
          ref={$input}
          debounce={300}
          value={params.query}
          onChangeText={(query) => onParamsChange({ ...params, query })}
        />
      </TabHeader.Content>
      <MemoizedPagerHeader ref={$pager} value={tag} onValueChange={onTagChange}>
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
