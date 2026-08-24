import { type TabScreenProps } from "~/navigation";
import Screen from "~/screens/list";

export default function ListScreen({ route }: TabScreenProps<"List">) {
  const { tab } = route.params;
  return <Screen tab={tab} />;
}
