import axios from "axios";
import * as z from "zod";

import { Comment, Poll, Story, type Item } from "./models";
import * as Search from "./models.search";

export * from "./models";
export * as Search from "./models.search";

export default class Client {
  public static BASE_URL = "https://hn.algolia.com/api/v1/";

  private client = axios.create({
    baseURL: Client.BASE_URL,
    responseType: "json",
  });

  private async fetch<T>(endpoint: string): Promise<T> {
    const response = await this.client.get(endpoint);
    return response.data;
  }

  public async fetchItem<T extends Item>(id: number, schema: z.ZodType<T>): Promise<T | null> {
    const data = await this.fetch<T>(`items/${id}`);
    return schema.parse(data);
  }

  public search(
    params: Search.Params & { tag: Search.Tag.Story },
  ): (page: number) => Promise<Search.Response<Story | Poll>>;
  public search(
    params: Search.Params & { tag: Search.Tag.Comment; attributes?: undefined },
  ): (page: number) => Promise<Search.Response<Comment>>;
  public search(params: Search.Params) {
    const url = new URL(params.sort.valueOf(), Client.BASE_URL);
    const tags = [params.tag.valueOf()];
    params.author && tags.push(`author_${params.author}`);
    url.searchParams.set("tags", tags.join(","));
    params.query && url.searchParams.set("query", params.query);
    params.attributes &&
      url.searchParams.set("restrictSearchableAttributes", params.attributes.join(","));
    params.range > 0 &&
      url.searchParams.set(
        "numericFilters",
        `created_at_i>=${Math.floor((Date.now() - params.range) / 1000)}`,
      );
    return async (page: number) => {
      page > 0 && url.searchParams.set("page", page.toString());
      const data = await this.fetch(url.toString());
      if (params.tag === Search.Tag.Story) {
        return Search.Response(z.union([Search.Story, Search.Poll])).parse(data);
      }
      if (params.tag === Search.Tag.Comment) {
        return Search.Response(Search.Comment).parse(data);
      }
      throw new Error(`unreachable: invalid tag: ${params.tag}`);
    };
  }
}
