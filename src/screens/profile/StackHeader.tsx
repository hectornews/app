import { StackHeader as BaseStackHeader } from "~/components";

export default function StackHeader({ username }: { username: string }) {
  return (
    <BaseStackHeader className="border-b-0">
      <BaseStackHeader.Content>
        <BaseStackHeader.LeftGroup>
          <BaseStackHeader.BackButton />
        </BaseStackHeader.LeftGroup>
        <BaseStackHeader.Title centered={true}>{username}</BaseStackHeader.Title>
      </BaseStackHeader.Content>
    </BaseStackHeader>
  );
}
