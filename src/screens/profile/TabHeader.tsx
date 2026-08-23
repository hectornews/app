import { Alert } from "react-native";
import { LogOutIcon } from "lucide-react-native";

import { TabHeader as BaseTabHeader, Touchable } from "~/components";
import { useAuthActions, useUser } from "~/store/auth";
import { useColorVariables } from "~/utils";

export default function TabHeader() {
  const user = useUser();
  const { logout } = useAuthActions();
  const colors = useColorVariables();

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

  return (
    <BaseTabHeader className="border-b-0">
      <BaseTabHeader.Content>
        <BaseTabHeader.DrawerButton />
        <BaseTabHeader.Title centered={!!user}>{user?.username ?? "Profile"}</BaseTabHeader.Title>
        {user && (
          <Touchable activeOpacity={0.75} className="ml-auto" onPress={handleLogout}>
            <LogOutIcon size={22} color={colors.iconDestructive} />
          </Touchable>
        )}
      </BaseTabHeader.Content>
    </BaseTabHeader>
  );
}
