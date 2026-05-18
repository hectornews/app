/* eslint-disable @typescript-eslint/no-redeclare */

import * as z from "zod";

export const Tag = {
  Stories: "stories",
  Comments: "comments",
} as const;
export type Tag = (typeof Tag)[keyof typeof Tag];

export const ItemType = z.enum(["story", "job", "poll", "pollopt", "comment"]);
export type ItemType = z.infer<typeof ItemType>;
