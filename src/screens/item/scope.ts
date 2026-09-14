import type { Comment } from "~/client/models";

export type ViewMode = "comment thread" | "parent context";

export type Scope = { root: Comment; viewmode: ViewMode };
