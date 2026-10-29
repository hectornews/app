import { enableScreens } from "react-native-screens";
import { registerRootComponent } from "expo";

import App from "~/app/_layout";

if (__DEV__) require("~/dev");

enableScreens();
registerRootComponent(App);
