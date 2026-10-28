import * as z from "zod";

import { createAxios } from "../utils";
import { Profile, type Feed, type Item } from "./models";

export * from "./models";

export default class Client {
  public static BASE_URL = "https://hacker-news.firebaseio.com/v0/";

  private client = createAxios({
    baseURL: Client.BASE_URL,
    responseType: "json",
  });

  private async fetch<T>(endpoint: string): Promise<T> {
    const response = await this.client.get(endpoint);
    return response.data;
  }

  public async fetchItem<T extends Item>(id: number, schema: z.ZodType<T>): Promise<T | null> {
    const data = await this.fetch<T>(`item/${id}.json`);
    return schema.nullable().parse(data);
  }

  public async fetchFeed(feed: Feed): Promise<number[]> {
    const schema = z.array(z.number());
    const data = await this.fetch(`${feed}stories.json`);
    return schema.parse(data);
  }

  public async fetchProfile(username: string): Promise<Profile | null> {
    const data = await this.fetch(`user/${username}.json`);
    return Profile.nullable().parse(data);
  }
}
