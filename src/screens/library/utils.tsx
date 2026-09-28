export const Tab = {
  Bookmarks: "bookmarks",
  History: "history",
} as const;
// eslint-disable-next-line @typescript-eslint/no-redeclare
export type Tab = (typeof Tab)[keyof typeof Tab];
