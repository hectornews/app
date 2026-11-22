import { ScrollView, Text, useWindowDimensions, View } from "react-native";
import moment from "moment";

import type { Profile } from "~/client/models";
import { TextView } from "~/components/";

export default function ProfileCard({ profile }: { profile: Profile }) {
  const dimensions = useWindowDimensions();
  return (
    <View className="gap-4 p-4">
      <View className="flex-row items-center">
        <View className="w-1/3 items-center gap-1 px-1">
          <Text className="text-on-surface-primary text-sm font-medium tabular-nums">
            {profile.karma}
          </Text>
          <Text className="text-on-surface-ghost text-sm leading-none font-medium">karma</Text>
        </View>
        <View className="w-1/3 items-center gap-1 px-1">
          <Text className="text-on-surface-primary text-sm font-medium">
            {moment(profile.created * 1000).format("MMM D, YYYY")}
          </Text>
          <Text className="text-on-surface-ghost text-sm leading-none font-medium">
            {moment(profile.created * 1000).fromNow(true)}
          </Text>
        </View>
        <View className="w-1/3 items-center gap-1 px-1">
          <Text className="text-on-surface-primary text-sm font-medium tabular-nums">
            {profile.submitted.length}
          </Text>
          <Text className="text-on-surface-ghost text-sm leading-none font-medium">
            submissions
          </Text>
        </View>
      </View>
      {profile.about && (
        <ScrollView
          bounces={false}
          showsVerticalScrollIndicator={false}
          className="border-outline rounded-xl border p-2"
          contentContainerClassName="p-1.5"
          style={{ maxHeight: dimensions.height / 4 }}>
          <TextView enhanced={false}>{profile.about}</TextView>
        </ScrollView>
      )}
    </View>
  );
}
