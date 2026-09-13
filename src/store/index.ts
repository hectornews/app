import { atom } from "jotai";
import { atomFamily } from "jotai-family";

import type { Comment } from "~/client/models";

export { default } from "./$store";

export const $comment = atomFamily((_sid: number) =>
  atom<{ text: string; reply?: Comment }>({ text: "", reply: undefined }),
);
