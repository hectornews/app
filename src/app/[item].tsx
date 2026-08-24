import type { RootStackScreenProps } from "~/navigation";
import Screen from "~/screens/item";

export default function ItemScreen({ route }: RootStackScreenProps<"Item">) {
  const { id, feed, index } = route.params; // item `id` can be either of a story or a comment
  return <Screen id={id} feed={feed} index={index} />;
}
