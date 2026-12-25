import axios, { type CreateAxiosDefaults } from "axios";

import fetch from "~/utils/fetch";

import type * as Algolia from "./algolia";
import type { Comment } from "./models";

export const createAxios = (config?: CreateAxiosDefaults) => {
  const instance = axios.create({
    adapter: "fetch",
    env: {
      // expose the response url since the fetch adapter omits the final url after redirect
      fetch: async (input, init) => {
        const response = await fetch(input, init);
        if (input instanceof Request) Object.assign(input, { responseURL: response.url });
        return response;
      },
    },
    ...config,
  });
  instance.interceptors.request.use((config) => {
    const method = config.method?.toUpperCase();
    const url = new URL(config.url ?? "", config.baseURL);
    console.debug("[http]", method, url);
    return config;
  });
  return instance;
};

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

export const mapComments = (
  flatten: (Algolia.Comment & { depth: number })[],
  ordered: { id: number; greytone: number }[],
): Comment[] => {
  const comments = new Map(flatten.map((comment) => [comment.id, comment]));
  return ordered
    .map(({ id, greytone }) => {
      const comment = comments.get(id);
      if (!comment) return undefined;
      return { ...comment, greytone };
    })
    .filter((c) => !!c);
};
