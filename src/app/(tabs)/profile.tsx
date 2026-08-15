import { Alert } from "react-native";
import { LogOutIcon } from "lucide-react-native";

import { TabHeader, Touchable } from "~/components";
import { LoginCard } from "~/screens/profile";
import { useAuthActions, useUser } from "~/store/auth";
import { useColorVariables, useSetNavigationOptions } from "~/utils";

export default function ProfileScreen() {
  const user = useUser();
  const { logout } = useAuthActions();

  const handleLogout = () => {
    Alert.alert("Logout", "Are you sure you want to logout?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Logout",
        style: "destructive",
        onPress: () => logout(),
      },
    ]);
  };

  const colors = useColorVariables();

  useSetNavigationOptions({
    header: () => (
      <TabHeader>
        <TabHeader.Content>
          <TabHeader.DrawerButton />
          <TabHeader.Title centered={!!user}>{user?.username ?? "Profile"}</TabHeader.Title>
          {user && (
            <Touchable activeOpacity={0.75} className="ml-auto" onPress={handleLogout}>
              <LogOutIcon size={22} color={colors.iconDestructive} />
            </Touchable>
          )}
        </TabHeader.Content>
      </TabHeader>
    ),
  });

  return !user && <LoginCard />;
}
