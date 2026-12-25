import * as z from "zod";

import * as Algolia from "./algolia";
import * as Firebase from "./firebase";
import { countChildren } from "./utils";

export { Search } from "./algolia";
export { Feed, type Profile } from "./firebase";
export { ProfileList, type Vote, type StorySubmission, type CommentSubmission, Tag } from "./web";
export { DuplicateSubmissionError, SubmissionError as UnknownSubmissionError } from "./web";

export * from "./types";

const _Story = Algolia.Story.extend({
  comments: z.number().optional(),
}).transform(({ comments, ...data }) => ({
  ...data,
  comments: comments ?? countChildren(data.children),
}));

const _Job = Algolia.Job.clone();

const _Poll = Algolia.Poll.extend({
  comments: z.number().optional(),
}).transform(({ comments, ...data }) => ({
  ...data,
  comments: comments ?? countChildren(data.children),
}));

// expose story-like items as a single Story union type
export const Story = z.union([_Story, _Job, _Poll]);
export type Story = z.infer<typeof Story>;

export const Comment = Algolia.Comment.extend({
  depth: z.int().nonnegative().default(0),
  greytone: z.int().nonnegative().default(0),
});
export type Comment = z.infer<typeof Comment>;

// TODO: support PollOption
export const Item = z.union([Story, Comment]);
export type Item = z.infer<typeof Item>;

export const isItemStory = (item?: Item | null): item is Story =>
  ["story", "job", "poll"].includes(item?.type ?? "");

export const isCommentAlive = (comment: Comment): boolean => {
  const HIDDEN_COMMENT_TEXTS = ["[dead]", "[delayed]"];
  return (
    HIDDEN_COMMENT_TEXTS.includes(comment.text.trim()) ||
    HIDDEN_COMMENT_TEXTS.includes(comment.story_title?.trim() ?? "")
  );
};

const FeedItemStory = Firebase.Story.transform(
  ({ time, by, score, descendants, ...data }) =>
    ({
      ...data,
      created_at: new Date(time * 1000).toISOString(),
      author: by,
      points: score,
      comments: descendants,
    }) as z.input<Algolia.Story>,
).pipe(_Story);

const FeedItemJob = Firebase.Job.transform(
  ({ time, by, ...data }) =>
    ({
      ...data,
      created_at: new Date(time * 1000).toISOString(),
      author: by,
    }) as z.input<Algolia.Job>,
).pipe(_Job);

const FeedItemPoll = Firebase.Poll.transform(
  ({ time, by, score, descendants, parts, ...data }) =>
    ({
      ...data,
      created_at: new Date(time * 1000).toISOString(),
      author: by,
      points: score,
      options: parts,
      comments: descendants,
    }) as z.input<Algolia.Poll>,
).pipe(_Poll);

export const FeedItem = z.union([FeedItemStory, FeedItemJob, FeedItemPoll]);
export type FeedItem = z.infer<typeof FeedItem>;
