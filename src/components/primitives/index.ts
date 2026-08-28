import { Pressable } from "react-native-gesture-handler";
import { NitroImage } from "react-native-nitro-image";
import { withUniwind } from "uniwind";

export { default as Menu } from "./Menu";
export { default as Spinner } from "./Spinner";
export { default as TextView } from "./TextView";
export { default as SearchInput } from "./SearchInput";
export { default as Touchable } from "./Touchable";
export { default as IconToggleButton } from "./IconToggleButton";
export { default as IconActionButton } from "./IconActionButton";

const StyledPressable = withUniwind(Pressable);

const StyledNitroImage = withUniwind(NitroImage);
// StyledNitroImage.placeholder = Images.createBlankImage(256, 256, false);

export { StyledPressable as Pressable, StyledNitroImage as NitroImage };
