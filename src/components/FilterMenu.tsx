import { CheckIcon } from "lucide-react-native";

import { useColorVariables } from "~/utils";
import { Filter, FILTER_ICONS } from "~/utils/filter";

import { Menu } from "./primitives";

export default function FilterMenu({
  value,
  onValueChange,
}: {
  value: Filter;
  onValueChange: (filter: Filter) => void;
}) {
  const colors = useColorVariables();
  const Icon = FILTER_ICONS[value];
  return (
    <Menu>
      <Menu.Button className="size-8.5 rounded-lg">
        <Icon size={22} color={colors.secondaryOnSurface} />
      </Menu.Button>
      <Menu.Modal>
        {Object.values(Filter).map((filter) => (
          <Menu.Item
            key={filter}
            label={filter.titlecase()}
            Icon={filter === value ? CheckIcon : undefined}
            onPress={() => onValueChange(filter)}
          />
        ))}
      </Menu.Modal>
    </Menu>
  );
}
