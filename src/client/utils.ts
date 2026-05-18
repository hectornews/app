export const BASE_URL = new URL("https://news.ycombinator.com/");

export function countChildren<T extends { children?: T[] }>(children?: T[]): number {
  if (children === undefined) return 0;
  return (
    children.reduce((acc, child) => acc + countChildren(child.children ?? []), 0) + children.length
  );
}

export function flattenChildren<T extends { children?: T[] }>(
  children?: T[],
): (T & { depth: number })[] {
  const results: (T & { depth: number })[] = [];
  const flatten = (children: T[], depth: number) => {
    for (const child of children) {
      results.push({ ...child, depth });
      if (child.children !== undefined && child.children.length > 0) {
        flatten(child.children, depth + 1);
      }
    }
  };
  flatten(children ?? [], 0);
  return results;
}
