/* eslint-disable @typescript-eslint/no-redeclare */

export const Tag = {
  Stories: "stories",
  Comments: "comments",
} as const;
export type Tag = (typeof Tag)[keyof typeof Tag];

export const ProfileList = {
  Favorites: "favorites",
  Upvoted: "upvoted",
} as const;
export type ProfileList = (typeof ProfileList)[keyof typeof ProfileList];

export type Vote = "up" | "un";

export type StorySubmission = {
  title: string;
  text?: string;
  url?: string;
};

export type CommentSubmission = {
  id: number;
  text: string;
};

export type Story = {
  type: "story";
  id: number;
  author: string;
  created_at: string;
  title: string;
  url?: string;
  points: number;
  comments: number;
};

export type Comment = {
  type: "comment";
  id: number;
  parent_id: number;
  author: string;
  created_at: string;
  text: string;
  story_id: number;
  story_title: string;
};

export type Result = Story | Comment;

export type Page<T extends Result> = {
  results: T[];
  more: boolean;
};
