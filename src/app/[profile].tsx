import type { RootStackScreenProps } from "~/navigation";
import Screen from "~/screens/profile";

export default function ProfileScreen({ route }: RootStackScreenProps<"Profile">) {
  const { username } = route.params;
  return <Screen username={username} />;
}
