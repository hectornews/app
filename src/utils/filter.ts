export const Filter = {
  All: "all",
  Unread: "unread",
} as const;
// eslint-disable-next-line @typescript-eslint/no-redeclare
export type Filter = (typeof Filter)[keyof typeof Filter];
