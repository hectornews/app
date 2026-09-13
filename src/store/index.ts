import { atomFamily } from "jotai-family";
import { atomWithReset } from "jotai/utils";

import type { Comment } from "~/client/models";

export { default } from "./$store";

export const $comment = atomFamily((_sid: number) =>
  atomWithReset<{ text: string; reply?: Comment }>({ text: "", reply: undefined }),
);
