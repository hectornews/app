import { Feed } from "~/client";

export { Feed } from "~/client";

export const FEED_TITLES = {
  [Feed.Top]: "Top",
  [Feed.Best]: "Best",
  [Feed.New]: "New",
  [Feed.Show]: "Show HN",
  [Feed.Ask]: "Ask HN",
} as const;
