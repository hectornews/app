import { useEffect, useRef, useState } from "react";
import { TextInput, View, type TextInputProps } from "react-native";
import { SearchIcon, type LucideIcon } from "lucide-react-native";

import { useColorVariables } from "~/utils";

export default function SearchInput({
  ref,
  Icon = SearchIcon,
  placeholder = "Search",
  debounce,
  defaultValue,
  onChangeText,
  value,
  ...props
}: {
  ref?: React.Ref<TextInput>;
  Icon?: LucideIcon;
  debounce?: number;
} & TextInputProps) {
  const colors = useColorVariables();

  const $value = useRef(value);
  const [text, setText] = useState(value ?? defaultValue ?? "");

  const $timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (value !== $value.current) {
      $value.current = value;
      setText(value ?? "");
    }
  }, [value]);

  useEffect(() => {
    return () => {
      if ($timer.current !== null) {
        clearTimeout($timer.current);
      }
    };
  }, []);

  const handleChangeText = (next: string) => {
    setText(next);
    if ($timer.current !== null) {
      clearTimeout($timer.current);
    }
    if (!debounce) {
      return onChangeText?.(next);
    }
    $timer.current = setTimeout(() => {
      $timer.current = null;
      onChangeText?.(next);
    }, debounce);
  };

  return (
    <View className="relative shrink flex-row items-center">
      <View className="absolute left-2 z-10">
        <Icon size={18} color={colors.ghostOnSurface} />
      </View>
      <TextInput
        ref={ref}
        autoComplete="off"
        autoCapitalize="none"
        autoCorrect={false}
        inputMode="text"
        keyboardType="default"
        clearButtonMode="always"
        returnKeyLabel="search"
        placeholder={placeholder}
        selectTextOnFocus={true}
        selectionColor={colors.accent}
        placeholderTextColor={colors.ghostOnSurface}
        value={text}
        onChangeText={handleChangeText}
        className="text-on-surface-primary bg-surface-tertiary h-8.5 w-full rounded-xl py-1.5 pl-8 text-lg/0"
        {...props}
      />
    </View>
  );
}
