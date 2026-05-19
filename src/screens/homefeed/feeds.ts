import {
  BriefcaseBusinessIcon,
  ClockPlusIcon,
  MessageCircleQuestionMarkIcon,
  RocketIcon,
  StarIcon,
} from "lucide-react-native";

import { Feed } from "~/client/models";

export { Feed } from "~/client/models";

export const FEEDS: Feed[] = Object.values(Feed);

export const FEED_ICONS = {
  [Feed.Top]: undefined,
  [Feed.Best]: StarIcon,
  [Feed.New]: ClockPlusIcon,
  [Feed.Show]: RocketIcon,
  [Feed.Ask]: MessageCircleQuestionMarkIcon,
  [Feed.Job]: BriefcaseBusinessIcon,
} as const;

export const FEED_TITLES = {
  [Feed.Top]: "Top",
  [Feed.Best]: "Best",
  [Feed.New]: "New",
  [Feed.Show]: "Show HN",
  [Feed.Ask]: "Ask HN",
  [Feed.Job]: "Job",
} as const;
