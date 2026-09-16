import type { ReactNode } from "react";
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type { PressableProps, ViewProps, ViewStyle } from "react-native";
import { Modal, Platform, Pressable, Text, useWindowDimensions, View } from "react-native";
import { GestureHandlerRootView, type TouchableProps } from "react-native-gesture-handler";
import Animated, {
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { useIsFocused } from "@react-navigation/native";
import { GlassView, isGlassEffectAPIAvailable } from "expo-glass-effect";
import * as Haptics from "expo-haptics";
import { CheckIcon, type LucideIcon } from "lucide-react-native";
import { withUniwind } from "uniwind";

import { useColorVariables } from "~/utils";

import Touchable from "./Touchable";

const MENU_MIN_WIDTH = 140;
const MENU_TRIGGER_GAP = -4;
const SCREEN_PADDING = 8;
const ANIMATION_DURATION = 150;
const ANIMATION_SCALE = 0.8;

type TriggerLayout = {
  x: number;
  y: number;
  width: number;
  height: number;
};

type MenuContext = {
  opened: boolean;
  open: () => void;
  close: () => void;
  trigger: {
    ref: React.RefObject<View | null>;
    layout: TriggerLayout | null;
    setLayout: (layout: TriggerLayout) => void;
  };
  $onClose: React.RefObject<() => Promise<unknown>>;
};
// eslint-disable-next-line @typescript-eslint/no-redeclare
const MenuContext = createContext<MenuContext | null>(null);

const useMenu = () => {
  const context = useContext(MenuContext);
  if (context) return context;
  throw new Error("Menu components must be used inside <Menu>");
};

Menu.Trigger = function MenuTrigger({
  disabled = false,
  children,
  ..._props
}: {
  disabled?: boolean;
} & Omit<ViewProps, "ref" | "collapsible">) {
  const isFocused = useIsFocused(); // prevent menu from opening especially when a form sheet is open
  const { open, trigger } = useMenu();

  const handlePress = useCallback(() => {
    if (!disabled && isFocused) {
      trigger.ref.current?.measure((_x, _y, width, height, x, y) => {
        trigger.setLayout({ x, y, width, height });
        open();
      });
      if (Platform.OS === "ios") {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft);
      }
    }
  }, [disabled, isFocused, trigger, open]);

  if (!React.isValidElement(children)) throw new Error("children is not a valid React element");

  const { onPress, onLongPress, ...props } = children.props as PressableProps;

  return (
    <View ref={trigger.ref} collapsable={false} {..._props}>
      {React.cloneElement(children, {
        ...props,
        onPress: (...args) => {
          onPress?.(...args);
          handlePress();
        },
        onLongPress: (...args) => {
          onLongPress?.(...args);
          handlePress();
        },
      } as PressableProps)}
    </View>
  );
};

Menu.Button = function MenuButton({ className, children, ...props }: TouchableProps) {
  const { opened } = useMenu();
  const colors = useColorVariables();
  return (
    <Menu.Trigger>
      <Touchable
        className={cn("items-center justify-center", className)}
        {...Platform.select({
          ios: {
            defaultUnderlayOpacity: opened ? 1 : 0,
            activeUnderlayOpacity: 1,
            underlayColor: colors.secondarySurface,
          },
          android: {
            defaultOpacity: 1,
            activeOpacity: 0.75,
          },
        })}
        {...props}>
        {children}
      </Touchable>
    </Menu.Trigger>
  );
};

const StyledGlassView = withUniwind(GlassView);
const AnimatedStyledGlassView = Animated.createAnimatedComponent(StyledGlassView);

Menu.Modal = function MenuModal({ children }: { children: ReactNode }) {
  const { opened, close, $onClose, trigger } = useMenu();

  const dimensions = useWindowDimensions();

  const opacity = useSharedValue(0);
  const scale = useSharedValue(0.9);

  const [visible, setVisible] = useState(false);
  const [layout, setLayout] = useState({ width: 0, height: 0 });

  const handleOpen = useCallback(() => {
    setVisible(true);
    opacity.set(withTiming(1, { duration: ANIMATION_DURATION }));
    scale.set(withTiming(1, { duration: ANIMATION_DURATION }));
  }, [opacity, scale]);

  const handleClose = useCallback(() => {
    return new Promise((resolve) => {
      const callback = (finished?: boolean) => {
        if (!finished) return;
        scheduleOnRN(setVisible, false);
        scheduleOnRN(resolve, true);
      };
      opacity.set(withTiming(0, { duration: ANIMATION_DURATION }));
      scale.set(withTiming(ANIMATION_SCALE, { duration: ANIMATION_DURATION }, callback));
      close();
    });
  }, [close, opacity, scale]);

  useEffect(() => {
    $onClose.current = handleClose;
    if (opened && !visible) handleOpen();
  }, [opened, visible, handleOpen, handleClose, $onClose]);

  const positions: Partial<{ top: number; left: number }> = {};

  if (trigger.layout) {
    const spaceBelow =
      dimensions.height - (trigger.layout.y + trigger.layout.height) - SCREEN_PADDING;
    const spaceAbove = trigger.layout.y - SCREEN_PADDING;
    const flipped = layout.height > 0 && spaceBelow < layout.height && spaceAbove > spaceBelow;

    positions.top = flipped
      ? trigger.layout.y - layout.height - MENU_TRIGGER_GAP
      : trigger.layout.y + trigger.layout.height + MENU_TRIGGER_GAP;

    positions.left = Math.min(
      Math.max(trigger.layout.x, SCREEN_PADDING),
      dimensions.width - Math.max(layout.width, MENU_MIN_WIDTH) - SCREEN_PADDING,
    );
  }

  const props = useAnimatedProps(() => ({
    glassEffectStyle: opacity.get() > 0.01 ? "regular" : "none",
  }));

  const style = useAnimatedStyle(() => ({
    opacity: opacity.get(),
    transform: [{ scale: scale.get() }],
  }));

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      animationType="none"
      transparent={true}
      statusBarTranslucent={true}
      onRequestClose={handleClose}>
      <GestureHandlerRootView>
        <Pressable style={{ flex: 1 }} onPress={handleClose} />
        <Animated.View
          style={[style, { position: "absolute", minWidth: MENU_MIN_WIDTH, ...positions }]}
          onLayout={(e) => setLayout(e.nativeEvent.layout)}>
          {isGlassEffectAPIAvailable() ? (
            <AnimatedStyledGlassView
              isInteractive={false}
              animatedProps={props as ViewStyle}
              className="rounded-2xl p-2.5">
              {children}
            </AnimatedStyledGlassView>
          ) : (
            <View className="bg-surface-primary border-outline android:rounded-lg ios:rounded-2xl border p-2.5 shadow-lg">
              {children}
            </View>
          )}
        </Animated.View>
      </GestureHandlerRootView>
    </Modal>
  );
};

export type MenuItemProps = {
  Icon?: LucideIcon;
  label: string;
  checked?: boolean;
  disabled?: boolean;
  deferred?: boolean;
  destructive?: boolean;
  onPress?: () => void;
};

Menu.Item = function MenuItem({
  Icon,
  label,
  checked,
  disabled = false,
  deferred = false,
  destructive = false,
  onPress,
}: MenuItemProps) {
  const { $onClose } = useMenu();

  const handlePress = useCallback(() => {
    // defer the onPress callback only when necessary e.g., when triggering a share or opening a web browser
    // in other cases, we can just close the menu and call onPress immediately for a snappier feel
    if (deferred) {
      $onClose.current().finally(
        () =>
          // iOS: workaround to resolve conflicts of React Native Modal with Share and WebBrowser;
          setTimeout(() => onPress?.(), 250), // add an extra 250ms delay just to be safe
      );
    } else {
      onPress?.();
      $onClose.current();
    }
  }, [deferred, $onClose, onPress]);

  const colors = useColorVariables();

  return (
    <Touchable
      defaultOpacity={1}
      activeOpacity={0.5}
      onPress={handlePress}
      disabled={disabled}
      animationDuration={{ in: 200, out: 250 }}
      className="flex-row items-center gap-4 rounded-lg p-2.5">
      <View className="flex-row items-center gap-2.5">
        <View className={cn("size-4 items-center justify-center", disabled && "opacity-50")}>
          {Icon && (
            <Icon
              size={18}
              color={destructive ? colors.iconDestructive : colors.primaryOnSurface}
            />
          )}
        </View>
        <Text
          className={cn(
            "text-base",
            destructive ? "text-red-500" : "text-on-surface-primary",
            disabled && "opacity-50",
          )}>
          {label}
        </Text>
      </View>
      {checked !== undefined && (
        <View
          className={cn("ml-auto size-4 items-center justify-center", disabled && "opacity-50")}>
          {checked && <CheckIcon size={16} strokeWidth={2.5} color={colors.primaryOnSurface} />}
        </View>
      )}
    </Touchable>
  );
};

Menu.Label = function MenuLabel({ Icon, children }: { Icon?: LucideIcon; children: string }) {
  const colors = useColorVariables();
  return (
    <View className="flex-row items-center gap-1">
      {Icon && <Icon size={12} color={colors.ghostOnSurface} />}
      <Text className="text-on-surface-ghost text-xs font-medium">{children}</Text>
    </View>
  );
};

export default function Menu({ children }: { children: ReactNode }) {
  const [opened, setOpened] = useState(false);

  const $trigger = useRef<View>(null);
  const [triggerLayout, setTriggerLayout] = useState<TriggerLayout | null>(null);

  const $onClose = useRef<() => Promise<unknown>>(async () => {});

  const open = useCallback(() => setOpened(true), []);
  const close = useCallback(() => setOpened(false), []);

  return (
    <MenuContext
      value={{
        opened,
        open,
        close,
        trigger: {
          ref: $trigger,
          layout: triggerLayout,
          setLayout: setTriggerLayout,
        },
        $onClose,
      }}>
      {children}
    </MenuContext>
  );
}
