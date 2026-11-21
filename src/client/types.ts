import * as z from "zod";

export const ItemType = z.enum(["story", "job", "poll", "pollopt", "comment"]);
export type ItemType = z.infer<typeof ItemType>;

export const zid = z.int().positive();
export const zcount = z.int().nonnegative();

export const zurl = z
  .preprocess(
    (value) => value || undefined, // handle empty strings as well
    z.union([z.instanceof(URL), z.url({ protocol: /^https?$/ }).nullish()]),
  )
  .transform((value) => (value ? (value instanceof URL ? value : new URL(value)) : undefined));
