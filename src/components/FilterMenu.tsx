import * as Haptics from "expo-haptics";
import { CheckIcon } from "lucide-react-native";

import { useColorVariables } from "~/utils";
import { Filter, FILTER_ICONS } from "~/utils/filter";

import { Menu, Touchable } from "./primitives";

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
      <Menu.Trigger>
        <Touchable
          defaultUnderlayOpacity={0}
          activeUnderlayOpacity={1}
          underlayColor={colors.tertiarySurface}
          className="size-8.5 items-center justify-center rounded-lg"
          haptics={Haptics.ImpactFeedbackStyle.Soft}>
          <Icon size={22} color={colors.secondaryOnSurface} />
        </Touchable>
      </Menu.Trigger>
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
