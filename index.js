import { enableScreens } from "react-native-screens";
import { registerRootComponent } from "expo";

import App from "~/app/_layout";

enableScreens();
registerRootComponent(App);
