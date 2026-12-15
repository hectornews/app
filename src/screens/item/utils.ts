import { atomFamily } from "jotai-family";
import { atomWithReset } from "jotai/utils";

import type { Comment } from "~/client/models";

export type ViewMode = "comment thread" | "parent context";

export type Scope = { root: Pick<Comment, "id">; viewmode: ViewMode };

export const $comment = atomFamily((_sid: number) =>
  atomWithReset<{ text: string; reply?: Pick<Comment, "id" | "author"> }>({
    text: "",
    reply: undefined,
  }),
);
