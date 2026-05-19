import { GlassesIcon, ListFilterIcon } from "lucide-react-native";

export const Filter = {
  All: "all",
  Unread: "unread",
} as const;
// eslint-disable-next-line @typescript-eslint/no-redeclare
export type Filter = (typeof Filter)[keyof typeof Filter];

export const FILTER_ICONS = {
  [Filter.All]: ListFilterIcon,
  [Filter.Unread]: GlassesIcon,
} as const;
