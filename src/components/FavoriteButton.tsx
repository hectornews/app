import { Alert, type Insets } from "react-native";
import * as Haptics from "expo-haptics";
import { HeartIcon } from "lucide-react-native";

import { useToggleFavoriteMutation } from "~/client/hooks";
import type { Comment, Story } from "~/client/models";
import { useUser } from "~/store/auth";
import { useGetFavoritesQuery } from "~/store/repository";
import { useColorVariables } from "~/utils";

import { IconToggleButton } from "./primitives";

export default function FavoriteButton({
  item,
  size,
  hitSlop,
}: {
  item: Exclude<Story, { type: "job" }> | Comment;
  size: number;
  hitSlop?: number | Insets;
}) {
  const user = useUser();

  const { data: favorited = null, ...queryFavorite } = useGetFavoritesQuery(item.id);
  const { mutate: toggleFavorite } = useToggleFavoriteMutation(item.id);
  const favoritable = !!user && queryFavorite.isSuccess;

  const handleFavorite = () => {
    toggleFavorite(!favorited, {
      onError: (error) => Alert.alert("Favorite Failed", String(error)),
    });
  };

  const colors = useColorVariables();

  return (
    <IconToggleButton
      Icon={HeartIcon}
      size={size}
      hitSlop={hitSlop}
      color={colors.iconFavorite}
      disabled={!favoritable}
      active={!!favorited}
      ios_activeHaptics={Haptics.ImpactFeedbackStyle.Medium}
      onPress={handleFavorite}
    />
  );
}
