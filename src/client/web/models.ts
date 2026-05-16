export enum ProfileList {
  Favorites = "favorites",
  Upvotes = "upvoted",
}

export type Vote = "up" | "un";

export type Submission = {
  title: string;
  text?: string;
  url?: string;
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
