export const Filter = {
  All: "all",
  Unread: "unread",
} as const;

export type Filter = (typeof Filter)[keyof typeof Filter];
