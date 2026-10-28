import { AxiosError } from "axios";
import type * as z from "zod";

import store from "~/store";
import { $user, type User } from "~/store/auth";

import * as Algolia from "./algolia";
import * as Firebase from "./firebase";
import type {
  CommentSubmission,
  Feed,
  Profile,
  ProfileList,
  StorySubmission,
  Vote,
} from "./models";
import { Comment, FeedItem, Item, Search, Story, Tag } from "./models";
import { flattenChildren, mapComments } from "./utils";
import * as Web from "./web";
import Worker from "./worker";

export class Client {
  private web: Web.default;
  private algolia = new Algolia.default();
  private firebase = new Firebase.default();

  public worker = new Worker();

  constructor(user: () => User | undefined) {
    this.web = new Web.default(user);
  }

  public async favorite(id: number, value: boolean): Promise<void> {
    return await this.web.favorite(id, value);
  }

  public async vote(id: number, how: Vote): Promise<void> {
    return await this.web.vote(id, how);
  }

  public async comment(sub: CommentSubmission): Promise<void> {
    return await this.web.comment(sub);
  }

  public async submit(sub: StorySubmission): Promise<void> {
    return await this.web.submit(sub);
  }

  public async fetchProfile(username: string): Promise<Profile | null> {
    return await this.firebase.fetchProfile(username);
  }

  public async fetchFeed(feed: Feed): Promise<number[]> {
    return await this.firebase.fetchFeed(feed);
  }

  public async fetchFeedItem(id: number): Promise<FeedItem | null> {
    const item = await this.firebase.fetchItem(id, Firebase.FeedItem);
    return FeedItem.nullable().parse(item);
  }

  public async fetchItem<T extends Item>(id: number, schema: z.ZodType<T>): Promise<T | null> {
    try {
      return await this.algolia.fetchItem(id, schema);
    } catch (error) {
      if (error instanceof AxiosError) {
        if (error.status === 404) return null;
      }
      throw error;
    }
  }

  public async fetchComments(id: number): Promise<Comment[]> {
    const [flatten, ordered] = await Promise.all([
      (async () => {
        const item = await this.algolia.fetchItem(id, Algolia.ItemWithChildren);
        return flattenChildren(item.children);
      })(),
      this.web.getCommentsOrdered(id),
    ]);
    return mapComments(flatten, ordered);
  }

  public async getComments(item: Algolia.ItemWithChildren): Promise<Comment[]> {
    const flatten = flattenChildren(item.children);
    const ordered = await this.web.getCommentsOrdered(item.id);
    return mapComments(flatten, ordered);
  }

  public search(params: Search.Params) {
    const next = this.algolia.search(params as never);
    let schema: z.ZodType<Item> = Item;
    if (params.tag === Search.Tag.Story) schema = Story;
    if (params.tag === Search.Tag.Comment) schema = Comment;
    return async (page: number) => {
      const response = await next(page);
      return {
        ...response,
        results: response.results.map((result) => schema.parse(result)),
      };
    };
  }

  public listSubmissionItems(tag: Tag, username: string) {
    const TAG_MAP = {
      [Tag.Stories]: Search.Tag.Story,
      [Tag.Comments]: Search.Tag.Comment,
    } as const;
    return this.search({
      query: "",
      tag: TAG_MAP[tag],
      author: username,
      sort: Search.Sort.Date,
      range: Search.DateRange.All,
    });
  }

  public listProfileListItems(list: ProfileList, tag: Tag, username: string) {
    const next = this.web.listProfileListItems(list, tag as never, username);
    const schema = tag === Tag.Stories ? Story : Comment;
    return async (page: number) => {
      const response = await next(page);
      return {
        ...response,
        results: response.results.map((result) => schema.parse(result)),
      };
    };
  }
}

export default new Client(() => store.get($user));
