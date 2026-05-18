import { Platform, Pressable } from "react-native";
import Reanimated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { useTheme } from "@react-navigation/native";
import { TabList, Tabs, TabSlot, TabTrigger, type TabTriggerSlotProps } from "expo-router/ui";
import {
  BookmarkIcon,
  HouseIcon,
  PlusIcon,
  SearchIcon,
  UserIcon,
  type LucideIcon,
} from "lucide-react-native";

const TABS = [
  { name: "index", Icon: HouseIcon },
  { name: "catalog", Icon: SearchIcon },
  { name: "submit", Icon: PlusIcon },
  { name: "bookmarks", Icon: BookmarkIcon },
  { name: "profile", Icon: UserIcon },
] as const;

export default function TabsLayout() {
  const theme = useTheme();
  return (
    <Tabs>
      <TabSlot />
      <TabList
        className="border-outline border-t shadow-lg"
        style={{ backgroundColor: theme.colors.card }}>
        {TABS.map(({ name, Icon }) => (
          <TabTrigger key={name} name={name} href={`/${name === "index" ? "" : name}`} asChild>
            <TabButton Icon={Icon} />
          </TabTrigger>
        ))}
      </TabList>
    </Tabs>
  );
}

const TabButton = ({
  Icon,
  isFocused,
  onPress,
  href,
  ...props
}: TabTriggerSlotProps & {
  Icon: LucideIcon;
}) => {
  const ANIMATION_DURATION = 100;
  const ANIMATION_SCALE = 0.9;

  const theme = useTheme();

  const scale = useSharedValue(1);
  const astyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <Pressable
      {...props}
      style={{}} // override default from `props.style`
      className="pb-safe-or-3 flex grow items-center justify-center pt-3 text-center"
      onPress={(event) => {
        onPress?.(event);
        // Emitter.emit(EventType.TabPress, href);
      }}
      onPressIn={() => {
        scale.value = withTiming(ANIMATION_SCALE, { duration: ANIMATION_DURATION });
      }}
      onPressOut={() => {
        scale.value = withTiming(1, { duration: ANIMATION_DURATION });
      }}>
      <Reanimated.View style={astyle}>
        <Icon
          size={Platform.select({ ios: 26, android: 24 })}
          color={isFocused ? theme.colors.primary : theme.colors.text}
          strokeWidth={2.25}
        />
      </Reanimated.View>
    </Pressable>
  );
};
