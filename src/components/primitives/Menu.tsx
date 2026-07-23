import type { ReactNode } from "react";
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type { PressableProps, ViewStyle } from "react-native";
import { Modal, Pressable, Text, useWindowDimensions, View } from "react-native";
import Animated, {
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { GlassView, isGlassEffectAPIAvailable } from "expo-glass-effect";
import { type LucideIcon } from "lucide-react-native";
import { withUniwind } from "uniwind";

import { useColorVariables } from "~/utils";

const MENU_MIN_WIDTH = 160;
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
  onClose: React.RefObject<() => Promise<unknown>>;
};
// eslint-disable-next-line @typescript-eslint/no-redeclare
const MenuContext = createContext<MenuContext | null>(null);

const useMenu = () => {
  const context = useContext(MenuContext);
  if (context) return context;
  throw new Error("Menu components must be used inside <Menu>");
};

Menu.Trigger = function MenuTrigger({
  children,
  asChild,
}: {
  children: ReactNode;
  asChild?: boolean;
}) {
  const { open, trigger } = useMenu();

  const handlePress = useCallback(() => {
    trigger.ref.current?.measure((_x, _y, width, height, x, y) => {
      trigger.setLayout({ x, y, width, height });
      open();
    });
  }, [open, trigger]);

  if (asChild && React.isValidElement(children)) {
    const { onPress, onLongPress, ...props } = children.props as PressableProps;
    return (
      <View ref={trigger.ref} collapsable={false}>
        {React.cloneElement(children, {
          ...props,
          onPress: (e) => {
            handlePress();
            onPress?.(e);
          },
          onLongPress: (e) => {
            handlePress();
            onLongPress?.(e);
          },
        } as PressableProps)}
      </View>
    );
  }

  return (
    <View ref={trigger.ref} collapsable={false}>
      <Pressable onPress={handlePress} onLongPress={handlePress}>
        {children}
      </Pressable>
    </View>
  );
};

const StyledGlassView = withUniwind(GlassView);
const AnimatedStyledGlassView = Animated.createAnimatedComponent(StyledGlassView);

Menu.Modal = function MenuModal({ children }: { children: ReactNode }) {
  const { opened, close, onClose, trigger } = useMenu();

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
    onClose.current = handleClose;
    if (opened && !visible) handleOpen();
  }, [opened, visible, handleOpen, handleClose, onClose]);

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

  const aprops = useAnimatedProps(() => ({
    glassEffectStyle: opacity.get() > 0.01 ? "regular" : "none",
  }));

  const astyle = useAnimatedStyle(() => ({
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
      <Pressable className="flex-1" onPress={handleClose} />
      <Animated.View
        style={[astyle, { position: "absolute", minWidth: MENU_MIN_WIDTH, ...positions }]}
        onLayout={(e) => setLayout(e.nativeEvent.layout)}>
        {isGlassEffectAPIAvailable() ? (
          <AnimatedStyledGlassView
            isInteractive={false}
            animatedProps={aprops as ViewStyle}
            className="rounded-2xl p-2.5">
            {children}
          </AnimatedStyledGlassView>
        ) : (
          <View className="bg-surface-primary border-outline rounded-2xl border p-2.5">
            {children}
          </View>
        )}
      </Animated.View>
    </Modal>
  );
};

export type MenuItemProps = {
  Icon?: LucideIcon;
  label: string;
  disabled?: boolean;
  deferred?: boolean;
  onPress?: () => void;
};

Menu.Item = function MenuItem({
  Icon,
  label,
  disabled = false,
  deferred = false,
  onPress,
}: MenuItemProps) {
  const { onClose } = useMenu();

  const handlePress = useCallback(() => {
    if (disabled) return;
    // defer the onPress callback only when necessary e.g., when triggering a share or opening a web browser
    // in other cases, we can just close the menu and call onPress immediately for a snappier feel
    if (deferred) {
      onClose.current().finally(
        () =>
          // iOS: workaround to resolve conflicts of React Native Modal with Share and WebBrowser;
          setTimeout(() => onPress?.(), 250), // add an extra 250ms delay just to be safe
      );
    } else {
      onPress?.();
      onClose.current();
    }
  }, [disabled, deferred, onClose, onPress]);

  const colors = useColorVariables();

  return (
    <Pressable
      onPress={handlePress}
      disabled={disabled}
      accessibilityRole="menuitem"
      accessibilityState={{ disabled }}
      className="active:bg-surface-tertiary/50 flex-row items-center gap-2.5 rounded-lg p-2.5 disabled:opacity-50">
      <View className="size-4 items-center justify-center">
        {Icon && <Icon size={16} color={colors.primaryOnSurface} />}
      </View>
      <Text className="text-base" style={{ color: colors.primaryOnSurface }}>
        {label}
      </Text>
    </Pressable>
  );
};

Menu.Separator = function MenuSeparator() {
  return <View accessible={false} className="h-hairline bg-outline" />;
};

export default function Menu({ children }: { children: ReactNode }) {
  const [opened, setOpened] = useState(false);

  const triggerRef = useRef<View>(null);
  const [triggerLayout, setTriggerLayout] = useState<TriggerLayout | null>(null);

  const onClose = useRef<() => Promise<unknown>>(async () => {});

  const open = useCallback(() => setOpened(true), []);
  const close = useCallback(() => setOpened(false), []);

  return (
    <MenuContext
      value={{
        opened,
        open,
        close,
        trigger: {
          ref: triggerRef,
          layout: triggerLayout,
          setLayout: setTriggerLayout,
        },
        onClose,
      }}>
      {children}
    </MenuContext>
  );
}
