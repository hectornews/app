import * as z from "zod";

import { createAxios } from "../utils";
import type { Comment, Item, Poll, Story } from "./models";
import * as Search from "./models.search";

export * from "./models";
export * as Search from "./models.search";

export default class Client {
  public static BASE_URL = "https://hn.algolia.com/api/v1/";

  private client = createAxios({
    baseURL: Client.BASE_URL,
    responseType: "json",
  });

  private async fetch<T>(endpoint: string): Promise<T> {
    const response = await this.client.get(endpoint);
    return response.data;
  }

  public async fetchItem<T extends Item>(id: number, schema: z.ZodType<T>): Promise<T> {
    const data = await this.fetch<T>(`items/${id}`);
    return schema.parse(data);
  }

  public search(
    params: Search.Params & { tag: typeof Search.Tag.Story },
  ): (page: number) => Promise<Search.Response<Story | Poll>>;
  public search(
    params: Search.Params & { tag: typeof Search.Tag.Comment },
  ): (page: number) => Promise<Search.Response<Comment>>;
  public search(params: Search.Params) {
    const url = new URL(params.sort, Client.BASE_URL);
    const tags = [params.tag as string];
    params.author && tags.push(`author_${params.author}`);
    url.searchParams.set("tags", tags.join(","));
    params.query && url.searchParams.set("query", params.query);
    params.range > 0 &&
      url.searchParams.set(
        "numericFilters",
        `created_at_i>=${Math.floor((Date.now() - params.range) / 1000)}`,
      );
    return async (page: number) => {
      const u = new URL(url);
      page > 0 && u.searchParams.set("page", page.toString());
      const data = await this.fetch(u.toString());
      let schema: z.ZodType<Search.Result> = Search.Result;
      if (params.tag === Search.Tag.Story) schema = z.union([Search.Story, Search.Poll]);
      if (params.tag === Search.Tag.Comment) schema = Search.Comment;
      return Search.Response(schema).parse(data);
    };
  }
}
