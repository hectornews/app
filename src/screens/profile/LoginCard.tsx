import { Text, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { Image } from "expo-image";

import { Touchable } from "~/components";
import type { TabScreenProps } from "~/navigation";

export default function LoginCard() {
  const navigation = useNavigation<TabScreenProps<"Profile">["navigation"]>();
  return (
    <View className="flex-1 items-center justify-center gap-4 px-12">
      <Image source={require("@/logo.svg")} style={{ width: 64, height: 64 }} />
      <Text className="text-on-surface-primary text-center text-sm">
        Sign in to your YCombinator account to view your profile, comment and vote on stories.
      </Text>
      <Touchable
        activeOpacity={0.75}
        className="bg-accent w-full rounded-2xl py-2.5"
        onPress={() => navigation.push("Login")}>
        <Text className="text-center text-base font-medium text-white">Sign In via HN</Text>
      </Touchable>
      <Text className="text-on-surface-ghost text-center text-xs">
        You will be prompted with the official HN login page. Cookies obtained are securely stored
        on your device.
      </Text>
    </View>
  );
}
