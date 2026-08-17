import { Alert } from "react-native";
import { LogOutIcon } from "lucide-react-native";

import { TabHeader, Touchable } from "~/components";
import { useAuthActions, useUser } from "~/store/auth";
import { useColorVariables } from "~/utils";

export default function Header({ collapsed }: { collapsed: boolean }) {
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
    <TabHeader className={cn(collapsed && "border-b-transparent")}>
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
  );
}
