import { useEffect, useRef, useState } from "react";
import { TextInput, View, type TextInputProps } from "react-native";
import { SearchIcon, type LucideIcon } from "lucide-react-native";

import { useColorVariables, useDebouncedCallback } from "~/utils";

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

  const onDebouncedChangeText = useDebouncedCallback(onChangeText ?? (() => {}), debounce);

  useEffect(() => {
    if (value !== $value.current) {
      $value.current = value;
      setText(value ?? "");
    }
  }, [value]);

  const handleChangeText = (next: string) => {
    setText(next);
    onDebouncedChangeText(next);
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
        returnKeyType="search"
        returnKeyLabel="search"
        placeholder={placeholder}
        selectTextOnFocus={true}
        selectionColorClassName="accent-accent/50"
        placeholderTextColorClassName="accent-on-surface-ghost"
        value={text}
        onChangeText={handleChangeText}
        className={cn(
          "text-on-surface-primary bg-surface-secondary w-full pl-8",
          "android:text-base android:py-1 android:rounded-md",
          "ios:text-lg/0 ios:py-1.5 ios:rounded-lg",
        )}
        {...props}
      />
    </View>
  );
}
