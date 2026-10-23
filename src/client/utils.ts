import { fetch } from "react-native-nitro-fetch";
import NetInfo from "@react-native-community/netinfo";
import { onlineManager, QueryClient } from "@tanstack/react-query";
import axios, { type CreateAxiosDefaults } from "axios";
import * as z from "zod";

export const BASE_URL = new URL("https://news.ycombinator.com/");

export const $axios = (config?: CreateAxiosDefaults) => {
  const $axios = axios.create({
    adapter: "fetch",
    env: { fetch },
    ...config,
  });
  $axios.interceptors.request.use((config) => {
    const method = config.method?.toUpperCase();
    const url = new URL(config.url ?? "", config.baseURL);
    console.debug("[http]", method, url);
    return config;
  });
  return $axios;
};

onlineManager.setEventListener((setOnline) =>
  NetInfo.addEventListener((state) => setOnline(!!state.isConnected)),
);

export const $queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      refetchOnMount: false,
      refetchOnReconnect: false,
      refetchOnWindowFocus: false,
      staleTime: Infinity,
      throwOnError: (error, query) => {
        console.error(
          `[query:${query.queryHash}]`,
          `${error.name}: ${error instanceof z.ZodError ? z.prettifyError(error) : error.message}`,
        );
        return false;
      },
    },
    mutations: {
      networkMode: "always",
    },
  },
});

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
