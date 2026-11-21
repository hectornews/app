import { Platform } from "react-native";
import * as cheerio from "cheerio/slim";

import type { RootStackParamList } from "~/navigation";

import fetch from "./fetch";

export const BASE_URL = new URL("https://news.ycombinator.com/");

export const VOTE_GRACE_PERIOD = 3_600_000; // 1 hour in milliseconds
export const COMMENTING_PERIOD = 1_209_600_000; // 2 weeks in milliseconds

export const shallowCompare = (obj1: any, obj2: any) =>
  Object.keys(obj1).length === Object.keys(obj2).length &&
  Object.keys(obj1).every((key) => obj1[key] === obj2[key]);

export const isPlainObject = (value: unknown) =>
  Object.prototype.toString.call(value) === "[object Object]";

export const isIOS26Above = () => {
  if (Platform.OS !== "ios") return false;
  return parseInt(Platform.Version, 10) >= 26;
};

export function isInternalItemLink(url: URL): boolean {
  return (
    url.hostname === BASE_URL.hostname &&
    url.pathname === "/item" &&
    !!parseId(url.searchParams.get("id"))
  );
}

export function getItemInternalLink(id: number): URL {
  const url = new URL(`item`, BASE_URL);
  url.searchParams.set("id", id.toString());
  return url;
}

export function parseURL(input: any): URL | null {
  if (input instanceof URL) return input;
  if (typeof input !== "string") return null;
  try {
    return new URL(input.trim());
  } catch {
    return null;
  }
}

export function parseId(input: any): number {
  const id = Number(input);
  if (Number.isInteger(id) && id > 0) return id;
  return NaN;
}

export function parseDeepLink(input: URL | string):
  | {
      [K in keyof RootStackParamList]: [screen: K, params: RootStackParamList[K]];
    }[keyof RootStackParamList]
  | undefined {
  const url = parseURL(input);
  if (!url || url.hostname !== BASE_URL.hostname) return;

  const param = url.searchParams.get("id");
  if (!param) return;

  switch (url.pathname) {
    case "/item": {
      const id = parseId(param);
      if (id) return ["Item", { id }];
    }
    case "/user": {
      const username = param.trim();
      return ["Profile", { username }];
    }
  }
}

export function getLinkFavicon(url: URL, size: number = 16): URL {
  return new URL(`https://www.google.com/s2/favicons?domain=${url.hostname}&sz=${size}`);
}

export async function fetchLinkThumbnail(url: URL): Promise<URL | null> {
  const TIMEOUT = 2000;

  const controller = new AbortController();
  setTimeout(() => controller.abort(), TIMEOUT);

  const res = await fetch(url, { signal: controller.signal });
  if (!res.ok) return null;

  const html = await res.text();
  const $ = cheerio.load(html);
  const source = $(`meta[property="og:image"]`).first().attr("content");
  return source ? new URL(source, url) : null;
}
