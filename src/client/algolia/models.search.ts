/* eslint-disable @typescript-eslint/no-redeclare */

import * as z from "zod";

import { ItemType } from "../utils";
import * as Algolia from "./models";

export enum Sort {
  Popularity = "search",
  Date = "search_by_date",
}

export enum Tag {
  Story = "(story,ask_hn,show_hn,poll)",
  Comment = "(comment)",
}

export enum Attribute {
  Title = "title",
  Author = "author",
  URL = "url",
}

export enum DateRange {
  All = 0,
  Day = 24 * 60 * 60 * 1000,
  Week = 7 * 24 * 60 * 60 * 1000,
  Month = 30 * 24 * 60 * 60 * 1000,
  Year = 365 * 24 * 60 * 60 * 1000,
}

export type Params = {
  query: string;
  author: string;
  tag: Tag;
  sort: Sort;
  range: DateRange;
  attributes: Attribute[];
};

const ResultMeta = z.object({
  _tags: z.tuple([ItemType]).rest(z.string()),
  objectID: z.coerce.number(),
  author: z.string(),
  created_at: z.iso.datetime(),
});

export const Story = ResultMeta.extend({
  _tags: z.tuple([z.literal(ItemType.enum.story)]).rest(z.string()),
  title: z.string(),
  points: z.number(),
  num_comments: z.number(),
  url: z.preprocess(
    // handle empty strings as well
    (value) => value || undefined,
    z
      .url({
        protocol: /^https?$/,
        hostname: z.regexes.domain,
      })
      .optional(),
  ),
  story_text: z.string().optional(),
})
  .transform(
    (data) =>
      ({
        type: data._tags[0],
        id: data.objectID,
        author: data.author,
        created_at: data.created_at,
        title: data.title,
        url: data.url,
        text: data.story_text,
        points: data.points,
        comments: data.num_comments,
      }) as z.input<Algolia.Story>,
  )
  .pipe(Algolia.Story);

export const Poll = ResultMeta.extend({
  _tags: z.tuple([z.literal(ItemType.enum.poll)]).rest(z.string()),
  title: z.string(),
  points: z.number(),
  num_comments: z.number(),
  parts: z.array(z.number()),
})
  .transform(
    (data) =>
      ({
        type: data._tags[0],
        id: data.objectID,
        author: data.author,
        created_at: data.created_at,
        title: data.title,
        url: undefined,
        text: undefined,
        points: data.points,
        options: data.parts,
        comments: data.num_comments,
      }) as z.input<Algolia.Poll>,
  )
  .pipe(Algolia.Poll);

export const Comment = ResultMeta.extend({
  _tags: z.tuple([z.literal(ItemType.enum.comment)]).rest(z.string()),
  comment_text: z.string(),
  parent_id: z.number(),
  story_id: z.number(),
  story_title: z.string(),
  // story_url: z.preprocess(
  //   // handle empty strings as well
  //   (value) => value || undefined,
  //   z
  //     .url({
  //       protocol: /^https?$/,
  //       hostname: z.regexes.domain,
  //     })
  //     .optional(),
  // ),
})
  .transform(
    (data) =>
      ({
        type: data._tags[0],
        id: data.objectID,
        author: data.author,
        created_at: data.created_at,
        parent_id: data.parent_id,
        story_id: data.story_id,
        text: data.comment_text,
        story_title: data.story_title,
        // story_url: data.story_url,
      }) as z.input<Algolia.Comment>,
  )
  .pipe(Algolia.Comment);

export const Result = z.union([Story, Poll, Comment]);
export type Result = z.infer<typeof Result>;

export const Response = <T extends Result>(result: z.ZodType<T>) =>
  z
    .object({
      hits: z.array(result),
      nbHits: z.number(),
      nbPages: z.number(),
    })
    .transform((data) => ({
      results: data.hits,
      total: data.nbHits,
      pages: data.nbPages,
    }));
export type Response<T extends Result> = z.infer<ReturnType<typeof Response<T>>>;
