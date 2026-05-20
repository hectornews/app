import { fetch } from "react-native-nitro-fetch";
import axios from "axios";
import * as z from "zod";

import { Profile, type Feed, type Item } from "./models";

export * from "./models";

export default class Client {
  public static BASE_URL = "https://hacker-news.firebaseio.com/v0/";

  private client = axios.create({
    baseURL: Client.BASE_URL,
    responseType: "json",
    adapter: "fetch",
    env: { fetch },
  });

  private async fetch<T>(endpoint: string): Promise<T> {
    const response = await this.client.get(endpoint);
    return response.data;
  }

  public async fetchItem<T extends Item>(id: number, schema: z.ZodType<T>): Promise<T> {
    const data = await this.fetch<T>(`item/${id}.json`);
    return schema.parse(data);
  }

  public async fetchFeed(feed: Feed): Promise<number[]> {
    const schema = z.array(z.number());
    const data = await this.fetch(`${feed}stories.json`);
    return schema.parse(data);
  }

  public async fetchProfile(username: string): Promise<Profile> {
    const data = await this.fetch(`user/${username}.json`);
    return Profile.parse(data);
  }
}
