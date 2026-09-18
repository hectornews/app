import { useMemo } from "react";

import { ProfileList, type Profile } from "~/client/models";
import { useUser } from "~/store/auth";

export const TabList = {
  Submissions: "submissions",
  ...ProfileList,
} as const;
// eslint-disable-next-line @typescript-eslint/no-redeclare
export type TabList = (typeof TabList)[keyof typeof TabList];

export const useTabLists = (profile?: Profile) => {
  const user = useUser();
  return useMemo(
    () =>
      Object.values(TabList).filter((l) => {
        if (l !== TabList.Upvoted) return true;
        return user && profile?.id === user.username;
      }),
    [user, profile],
  );
};
