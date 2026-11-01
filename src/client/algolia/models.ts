/* eslint-disable @typescript-eslint/no-redeclare */

import * as z from "zod";

import { ItemType } from "../types";

const zurl = z.preprocess(
  (value) => value || undefined, // handle empty strings as well
  z.url({ protocol: /^https?$/ }).nullish(),
);

const ztext = z
  .string()
  .nullish()
  .transform((value) => value ?? "");

const ItemMeta = z.object({
  type: ItemType,
  id: z.number(),
  author: z.string(),
  created_at: z.iso.datetime(),
});

export const Story = ItemMeta.extend({
  type: z.literal(ItemType.enum.story),
  title: z.string(),
  url: zurl,
  text: ztext,
  points: z.number(),
  get children(): z.ZodOptional<z.ZodArray<typeof Comment>> {
    return z.array(Comment).optional();
  },
})
  // for compatibility with Algolia.Search
  .extend({ comments: z.number().optional() });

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
  points: z.number(),
  options: z.array(z.number()),
  get children(): z.ZodOptional<z.ZodArray<typeof Comment>> {
    return z.array(Comment).optional();
  },
})
  // for compatibility with Algolia.Search
  .extend({ comments: z.number().optional() });

// probably not used but kept for completeness
export const PollOption = ItemMeta.extend({
  type: z.literal(ItemType.enum.pollopt),
  points: z.number(),
});

export const Comment = ItemMeta.extend({
  type: z.literal(ItemType.enum.comment),
  parent_id: z.number(),
  story_id: z.number(),
  text: z.string(),
  get children(): z.ZodOptional<z.ZodArray<typeof Comment>> {
    return z.array(Comment).optional();
  },
})
  // for compatibility with Algolia.Search
  .extend({
    story_title: z.string().optional(),
    story_url: zurl.optional(),
  })
  // for compatibility with top-level Comment model
  .extend({
    depth: z.number().default(0),
    greytone: z.number().default(0),
  });

export type Story = z.infer<typeof Story>;
export type Job = z.infer<typeof Job>;
export type Poll = z.infer<typeof Poll>;
export type Comment = z.infer<typeof Comment>;
export type PollOption = z.infer<typeof PollOption>;

export const ItemWithChildren = z.union([Story, Poll, Comment]);
export type ItemWithChildren = z.infer<typeof ItemWithChildren>;

export const Item = z.union([Story, Job, Poll, PollOption, Comment]);
export type Item = z.infer<typeof Item>;
