import {
  ClockPlusIcon,
  MessageCircleQuestionMarkIcon,
  RocketIcon,
  ShapesIcon,
  StarIcon,
} from "lucide-react-native";

import { Feed } from "~/client";

export { Feed } from "~/client";

export const FEEDS: Feed[] = Object.values(Feed);

export const FEED_ICONS = {
  [Feed.Top]: RocketIcon,
  [Feed.Best]: StarIcon,
  [Feed.New]: ClockPlusIcon,
  [Feed.Show]: ShapesIcon,
  [Feed.Ask]: MessageCircleQuestionMarkIcon,
} as const;

export const FEED_TITLES = {
  [Feed.Top]: "Top",
  [Feed.Best]: "Best",
  [Feed.New]: "New",
  [Feed.Show]: "Show HN",
  [Feed.Ask]: "Ask HN",
} as const;
