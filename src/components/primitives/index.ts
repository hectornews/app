import { Pressable } from "react-native-gesture-handler";
import { withUniwind } from "uniwind";

export { default as Menu } from "./Menu";
export { default as Spinner } from "./Spinner";
export { default as TextView } from "./TextView";
export { default as Touchable } from "./Touchable";

const StyledPressable = withUniwind(Pressable);
export { StyledPressable as Pressable };
