import { AxiosError } from "axios";
import type * as z from "zod/v4";

import * as Algolia from "./algolia";
import * as Firebase from "./firebase";

// prettier-ignore
import * as Web from "./web";

import {
  Comment,
  FeedItem,
  Story,
  type Feed,
  type Item,
  type Profile,
  type ProfileList,
  type Submission,
  type Vote,
} from "./models";
import { Tag } from "./types";
import { flattenChildren } from "./utils";

export class Client {
  private static web = new Web.default();
  private static algolia = new Algolia.default();
  private static firebase = new Firebase.default();

  public async favorite(id: number, value?: boolean): Promise<void> {
    return await Client.web.favorite(id, value);
  }

  public async vote(id: number, how: Vote): Promise<void> {
    return await Client.web.vote(id, how);
  }

  public async comment(id: number, text: string): Promise<void> {
    return await Client.web.comment(id, text);
  }

  public async submit(sub: Submission): Promise<void> {
    return await Client.web.submit(sub);
  }

  public async fetchProfile(username: string): Promise<Profile> {
    return await Client.firebase.fetchProfile(username);
  }

  public async fetchFeed(feed: Feed): Promise<number[]> {
    return await Client.firebase.fetchFeed(feed);
  }

  public async fetchFeedItem(id: number): Promise<FeedItem | null> {
    const item = await Client.firebase.fetchItem(id, Firebase.FeedItem);
    return FeedItem.nullable().parse(item);
  }

  public async fetchItem<T extends Item>(id: number, schema: z.ZodType<T>): Promise<T | null> {
    try {
      return await Client.algolia.fetchItem(id, schema);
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
        const item = await Client.algolia.fetchItem(id, Algolia.ItemWithChildren);
        if (item === null) return [];
        return flattenChildren(item.children);
      })(),
      Client.web.getCommentsOrdered(id),
    ]);
    return mapComments(flatten, ordered);
  }

  public async getComments(item: Algolia.ItemWithChildren): Promise<Comment[]> {
    const flatten = flattenChildren(item.children);
    const ordered = await Client.web.getCommentsOrdered(item.id);
    return mapComments(flatten, ordered);
  }

  public search(
    params:
      | (Algolia.Search.Params & { tag: typeof Algolia.Search.Tag.Story })
      | (Algolia.Search.Params & { tag: typeof Algolia.Search.Tag.Comment }),
  ) {
    const next = Client.algolia.search(params as any);
    const schema = params.tag === Algolia.Search.Tag.Story ? Story : Comment;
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
      [Tag.Stories]: Algolia.Search.Tag.Story,
      [Tag.Comments]: Algolia.Search.Tag.Comment,
    } as const;
    return this.search({
      query: "",
      tag: TAG_MAP[tag],
      author: username,
      sort: Algolia.Search.Sort.Date,
      range: Algolia.Search.DateRange.All,
      attributes: [],
    });
  }

  public listProfileListItems(list: ProfileList, tag: Tag, username: string) {
    const next = Client.web.listProfileListItems(list, tag as any, username);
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

const mapComments = (
  flatten: (Algolia.Comment & { depth: number })[],
  ordered: { id: number; greytone: number }[],
): Comment[] => {
  const comments = new Map(flatten.map((comment) => [comment.id, comment]));
  return ordered
    .map(({ id, greytone }) => {
      const comment = comments.get(id);
      if (comment === undefined) return undefined;
      return { ...comment, greytone };
    })
    .filter((c) => c !== undefined);
};

const $client = new Client();

export default $client;
