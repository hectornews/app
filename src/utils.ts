import axios from "axios";
import * as cheerio from "cheerio/slim";

import { BASE_URL } from "~/client/utils";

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
  const { data: html } = await axios.get(url.toString(), {
    timeout: 2000,
    responseType: "text",
  });
  const $ = cheerio.load(html);
  const source = $(`meta[property="og:image"]`).first().attr("content");
  return source ? new URL(source, url) : null;
}
