import { Feed } from "~/client/models";

export { Feed } from "~/client/models";

export const FEED_TITLES = {
  [Feed.Top]: "Top",
  [Feed.Best]: "Best",
  [Feed.New]: "New",
  [Feed.Show]: "Show HN",
  [Feed.Ask]: "Ask HN",
} as const;
