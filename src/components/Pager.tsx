import React, { useImperativeHandle, useRef, type ReactNode } from "react";
import { Pressable, View, type LayoutChangeEvent } from "react-native";
import PagerView, { type PagerViewProps } from "react-native-pager-view";
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  type SharedValue,
} from "react-native-reanimated";
import { ChevronDownIcon } from "lucide-react-native";

import { useColorVariables, useMergedProps } from "~/utils";

import { Menu } from "./primitives";

export type PagerHandle = {
  offsetX: SharedValue<number>;
  getPagerView: () => PagerView;
};

export default function Pager({
  ref: $pager,
  children,
  ...props
}: {
  ref: React.Ref<PagerHandle>;
} & Omit<PagerViewProps, "ref">) {
  const ref = useRef<PagerView>(null);

  const offsetX = useSharedValue(0);

  props = useMergedProps(props, {
    onPageScroll: ({ nativeEvent: { position, offset } }) => {
      offsetX.set(position + offset);
    },
  });

  useImperativeHandle($pager, () => ({
    offsetX,
    getPagerView: () => ref.current!,
  }));

  return (
    <PagerView ref={ref} {...props}>
      {children}
    </PagerView>
  );
}

PagerHeader.HEIGHT = 44;
Pager.Header = PagerHeader;

function PagerHeader<T extends string>({
  ref,
  labels,
  value: _value,
  onValueChange,
  children,
}: {
  ref: React.RefObject<PagerHandle | null>;
  labels?: Record<T, string>;
  value: T;
  onValueChange: (value: T, index: number) => void;
  children?: ReactNode[];
}) {
  const pager = ref.current;

  const length = labels ? Object.keys(labels).length : (children?.length ?? 0);

  const layouts = useSharedValue<{ x: number; viewWidth: number; labelWidth: number }[]>(
    Array.from({ length }, () => ({ x: 0, viewWidth: 0, labelWidth: 0 })),
  );

  const indicatorStyle = useAnimatedStyle(() => {
    const offsetX = pager?.offsetX.get() ?? 0;

    const lo = Math.floor(offsetX);
    const hi = Math.min(lo + 1, length - 1);
    const delta = offsetX - lo;

    const fromLayout = layouts.get()[lo];
    const toLayout = layouts.get()[hi];

    const x = fromLayout.x + (toLayout.x - fromLayout.x) * delta;
    const viewWidth = fromLayout.viewWidth + (toLayout.viewWidth - fromLayout.viewWidth) * delta;
    const labelWidth = Math.min(
      fromLayout.labelWidth + (toLayout.labelWidth - fromLayout.labelWidth) * delta,
      viewWidth * 0.75,
    );

    return {
      width: labelWidth,
      transform: [{ translateX: x + (viewWidth - labelWidth) / 2 }],
    };
  });

  if (
    (children === undefined && labels === undefined) ||
    (children !== undefined && labels !== undefined)
  )
    throw new Error("PagerHeader requires either children or labels, but not both");

  const handleViewLayout =
    (index: number) =>
    ({ nativeEvent: { layout } }: LayoutChangeEvent) => {
      layouts.modify((value) => {
        "worklet";
        value[index].x = layout.x;
        value[index].viewWidth = layout.width;
        return value;
      });
    };

  const handleLabelLayout =
    (index: number) =>
    ({ nativeEvent: { layout } }: LayoutChangeEvent) => {
      layouts.modify((value) => {
        "worklet";
        value[index].labelWidth = layout.width;
        return value;
      });
    };

  return (
    <View
      className="grow flex-row items-stretch justify-around"
      style={{ height: PagerHeader.HEIGHT }}>
      {children &&
        React.Children.map(children, (child, index) => {
          if (React.isValidElement(child)) {
            const { value, label, onPress, ...props } =
              child.props as PagerHeaderButtonWithMenuProps<T>;
            return React.cloneElement(child, {
              ...props,
              ref,
              index,
              value,
              label,
              disabled: _value !== value,
              onViewLayout: handleViewLayout(index),
              onLabelLayout: handleLabelLayout(index),
              onPress: (...args) => {
                onPress?.(...args);
                onValueChange(...args);
              },
            } as PagerHeaderButtonWithMenuProps<T>);
          }
        })}
      {labels &&
        (Object.entries(labels) as [T, string][]).map(([key, label], index) => (
          <PagerHeader.Button
            key={key}
            ref={ref}
            index={index}
            value={key}
            label={label}
            onViewLayout={handleViewLayout(index)}
            onLabelLayout={handleLabelLayout(index)}
            onPress={onValueChange}
          />
        ))}
      <Animated.View
        className="border-accent absolute bottom-0 left-0 border-b-2"
        style={indicatorStyle}
      />
    </View>
  );
}

// The optional properties here only indicate that they are not required to be provided by the parent component (callers),
// but they are guaranteed to be always provided by the `PagerHeader` component itself when it renders the buttons.
type PagerHeaderButtonProps<T extends string> = {
  ref?: React.RefObject<PagerHandle | null>;
  index?: number;
  value: T;
  label: string;
  children?: ReactNode;
  onPress?: (value: T, index: number) => void;
  onViewLayout?: (event: LayoutChangeEvent) => void;
  onLabelLayout?: (event: LayoutChangeEvent) => void;
};

PagerHeader.Button = function PagerHeaderButton<T extends string>({
  ref,
  index,
  value,
  label,
  children,
  onPress,
  onViewLayout,
  onLabelLayout,
}: PagerHeaderButtonProps<T>) {
  const pager = ref?.current;

  const colors = useColorVariables();

  const style = useAnimatedStyle(() => {
    const offsetX = pager?.offsetX.get() ?? 0;
    const progress = Math.max(0, 1 - Math.abs(offsetX - index!));
    const colorsRange = [colors.ghostOnSurface, colors.primaryOnSurface];
    return { color: interpolateColor(progress, [0, 1], colorsRange) };
  });

  return (
    <Pressable
      className="relative grow flex-row items-center justify-center pt-1"
      onLayout={onViewLayout!}
      onPress={() => onPress!(value, index!)}>
      <Animated.Text className="text-base font-bold" style={style} onLayout={onLabelLayout!}>
        {label}
      </Animated.Text>
      {children}
    </Pressable>
  );
};

type PagerHeaderButtonWithMenuProps<T extends string> = PagerHeaderButtonProps<T> & {
  disabled?: boolean;
};

PagerHeader.ButtonWithMenu = function PagerHeaderButtonWithMenu<T extends string>({
  ref,
  index,
  value,
  label,
  children,
  disabled = false,
  onPress,
  onViewLayout,
  onLabelLayout,
}: PagerHeaderButtonWithMenuProps<T>) {
  const colors = useColorVariables();
  return (
    <Menu>
      <Menu.Trigger style={{ flexGrow: 1 }} disabled={disabled}>
        <PagerHeader.Button
          ref={ref}
          index={index}
          value={value}
          label={label}
          onViewLayout={onViewLayout}
          onLabelLayout={onLabelLayout}
          onPress={onPress}>
          {!disabled && (
            <View className="absolute right-0 left-0 translate-x-4/6 translate-y-0.5">
              <ChevronDownIcon color={colors.ghostOnSurface} size={16} />
            </View>
          )}
        </PagerHeader.Button>
      </Menu.Trigger>
      <Menu.Modal>{children as ReactNode[]}</Menu.Modal>
    </Menu>
  );
};
