import { Platform } from "react-native";
import * as cheerio from "cheerio/slim";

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

export function isInternalLink(url: URL): boolean {
  return url.hostname === BASE_URL.hostname && url.pathname === "/item";
}

export function getItemInternalLink(id: number): URL {
  const url = new URL(`item`, BASE_URL);
  url.searchParams.set("id", id.toString());
  return url;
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
