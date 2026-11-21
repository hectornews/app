import * as z from "zod";

import { ItemType, zcount, zid, zurl } from "../types";

export const Feed = {
  Top: "top",
  Best: "best",
  New: "new",
  Show: "show",
  Ask: "ask",
} as const;
export type Feed = (typeof Feed)[keyof typeof Feed];

const ztext = z
  .string()
  .optional()
  .transform((value) => value ?? "");

const ItemMeta = z.looseObject({
  type: ItemType,
  id: zid,
  time: zid,
  by: z.string(),
});

export const Story = ItemMeta.extend({
  type: z.literal(ItemType.enum.story),
  title: z.string(),
  url: zurl,
  text: ztext,
  score: zcount,
  descendants: zcount,
});

export const Job = ItemMeta.extend({
  type: z.literal(ItemType.enum.job),
  title: z.string(),
  url: zurl,
  text: ztext,
});

export const Poll = ItemMeta.extend({
  type: z.literal(ItemType.enum.poll),
  title: z.string(),
  url: zurl,
  text: ztext,
  score: zcount,
  descendants: zcount,
  parts: z.array(zid),
});

export const PollOption = ItemMeta.extend({
  type: z.literal(ItemType.enum.pollopt),
  poll: zid,
  score: zcount,
  text: z.string(),
});

export const Comment = ItemMeta.extend({
  type: z.literal(ItemType.enum.comment),
  text: z.string(),
  parent: zid,
});

export type Story = z.infer<typeof Story>;
export type Job = z.infer<typeof Job>;
export type Poll = z.infer<typeof Poll>;
export type PollOption = z.infer<typeof PollOption>;
export type Comment = z.infer<typeof Comment>;

export const FeedItem = z.union([Story, Job, Poll]);
export type FeedItem = z.infer<typeof FeedItem>;

export const Item = z.union([Story, Job, Poll, PollOption, Comment]);
export type Item = z.infer<typeof Item>;

export const Profile = z.object({
  id: z.string(),
  created: z.number(),
  karma: zcount,
  about: ztext,
  submitted: z
    .array(zid)
    .optional()
    .transform((value) => value ?? []),
});
export type Profile = z.infer<typeof Profile>;
