import { Pressable, type PressableProps } from "react-native";
import * as Haptics from "expo-haptics";
import { type LucideIcon } from "lucide-react-native";

import { useCSSVariables } from "~/hooks";

import Menu from "./Menu";

export default function IconMenuButton({
  Icon,
  children,
  className,
  onPress,
  ...props
}: PressableProps & {
  Icon: LucideIcon;
  children: React.ReactNode;
}) {
  const colors = useCSSVariables({ icon: "--color-on-surface-secondary" });
  return (
    <Menu>
      <Menu.Trigger asChild>
        <Pressable
          {...props}
          className={cn(
            "active:bg-surface-secondary size-8.5 items-center justify-center rounded-lg",
            className,
          )}
          onPress={(e) => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft);
            onPress?.(e);
          }}>
          <Icon size={20} color={colors.icon as string} />
        </Pressable>
      </Menu.Trigger>
      <Menu.Modal>{children}</Menu.Modal>
    </Menu>
  );
}
