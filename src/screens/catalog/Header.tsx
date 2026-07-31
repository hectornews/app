import { memo } from "react";

import { Search } from "~/client";
import { Pager, SearchInput, TabHeader } from "~/components";
import { type PagerHandle } from "~/components/Pager";

const MemoizedPagerHeader = memo<typeof Pager.Header<Search.Tag>>(Pager.Header);

const TAG_LABELS = {
  [Search.Tag.Story]: "Stories",
  [Search.Tag.Comment]: "Comments",
} as const;

export default function Header({
  pager,
  params,
  onParamsChange,
  onTagChange,
}: {
  pager: React.RefObject<PagerHandle | null>;
  params: Omit<Search.Params, "tag">;
  onParamsChange: (params: Omit<Search.Params, "tag">) => void;
  onTagChange: (tag: Search.Tag) => void;
}) {
  return (
    <TabHeader>
      <TabHeader.Content>
        <TabHeader.DrawerButton />
        <SearchInput
          debounce={300}
          value={params.query}
          onChangeText={(query) => onParamsChange({ ...params, query })}
        />
      </TabHeader.Content>
      <MemoizedPagerHeader ref={pager} labels={TAG_LABELS} onValueChange={onTagChange} />
    </TabHeader>
  );
}
