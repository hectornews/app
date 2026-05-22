/* eslint-disable @typescript-eslint/no-redeclare */

import * as z from "zod";

export const ItemType = z.enum(["story", "job", "poll", "pollopt", "comment"]);
export type ItemType = z.infer<typeof ItemType>;
