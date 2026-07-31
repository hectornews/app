import { Text, View } from "react-native";
import { CheckIcon, ChevronDownIcon } from "lucide-react-native";

import { Search } from "~/client";
import { Menu, SearchInput, TabHeader, Touchable } from "~/components";
import { useColorVariables } from "~/utils";

const TAG_LABELS = {
  [Search.Tag.Story]: "Stories",
  [Search.Tag.Comment]: "Comments",
} as const;

const SORT_LABELS = {
  [Search.Sort.Popularity]: "Popularity",
  [Search.Sort.Date]: "Date",
} as const;

const DATE_RANGE_LABELS = {
  [Search.DateRange.All]: "All Time",
  [Search.DateRange.Day]: "Today",
  [Search.DateRange.Week]: "This Week",
  [Search.DateRange.Month]: "This Month",
  [Search.DateRange.Year]: "This Year",
} as const;

export default function Header({
  params,
  onParamsChange,
}: {
  params: Search.Params;
  onParamsChange: (params: Search.Params) => void;
}) {
  return (
    <View className="">
      <TabHeader>
        <SearchInput
          debounce={300}
          value={params.query}
          onChangeText={(query) => onParamsChange({ ...params, query })}
        />
      </TabHeader>
      <View className="border-b-hairline border-b-outline flex-row items-center gap-2 px-4 py-2">
        <SearchParamMenu
          value={params.tag}
          options={Search.Tag}
          labels={TAG_LABELS}
          onChange={(tag) => onParamsChange({ ...params, tag })}
        />
        <SearchParamMenu
          value={params.sort}
          options={Search.Sort}
          labels={SORT_LABELS}
          onChange={(sort) => onParamsChange({ ...params, sort })}
        />
        <SearchParamMenu
          value={params.range}
          options={Search.DateRange}
          labels={DATE_RANGE_LABELS}
          onChange={(range) => onParamsChange({ ...params, range })}
        />
      </View>
    </View>
  );
}

function SearchParamMenu<T extends string | number>({
  value,
  options,
  labels,
  onChange,
}: {
  value: T;
  options: Record<string, T>;
  labels: Record<T, string>;
  onChange: (value: T) => void;
}) {
  const colors = useColorVariables();
  return (
    <Menu>
      <Menu.Trigger>
        <Touchable
          defaultUnderlayOpacity={0}
          activeUnderlayOpacity={1}
          underlayColor={colors.tertiarySurface}
          className="bg-surface-secondary flex-row items-center justify-center gap-0.5 rounded-lg px-2 py-1">
          <Text className="text-on-surface-secondary text-sm font-medium">{labels[value]}</Text>
          <ChevronDownIcon size={16} color={colors.secondaryOnSurface} />
        </Touchable>
      </Menu.Trigger>
      <Menu.Modal>
        {Object.values(options).map((option) => (
          <Menu.Item
            key={option}
            label={labels[option]}
            Icon={option === value ? CheckIcon : undefined}
            onPress={() => onChange(option)}
          />
        ))}
      </Menu.Modal>
    </Menu>
  );
}
