import * as cheerio from "cheerio/slim";

import { type User } from "~/store/auth";
import { BASE_URL, isInternalItemLink, parseId } from "~/utils";

import { createAxios } from "../utils";
import { DuplicateSubmissionError, SubmissionError } from "./errors";
import {
  ProfileList,
  Tag,
  type Comment,
  type CommentSubmission,
  type Page,
  type Story,
  type StorySubmission,
  type Vote,
} from "./models";

export * from "./errors";
export * from "./models";

export default class Client {
  public static BASE_URL = BASE_URL.toString();

  private client = createAxios({
    baseURL: Client.BASE_URL,
    responseType: "text",
    withCredentials: true,
  });

  private favelinks = new Map<string, string>();
  private votelinks = new Map<string, string>();

  public constructor(private user: () => User | undefined) {
    // attach cookie to every request
    this.client.interceptors.request.use((config) => {
      const user = this.user();
      if (user) config.headers.set("Cookie", user.cookie);
      return config;
    });
  }

  private async fetchItem(id: number): Promise<cheerio.CheerioAPI> {
    const url = new URL("item", BASE_URL);
    url.searchParams.set("id", id.toString());
    const { data: html } = await this.client.get(url.toString());
    return cheerio.load(html);
  }

  private cacheMutationLink(
    cache: Map<string, string>,
    find: ($: cheerio.CheerioAPI) => string | undefined,
  ): (id: number) => Promise<string | undefined> {
    const user = this.user();
    if (!user) throw new Error("authenticated user required");
    return async (id: number) => {
      const key = `${user.cookie}:${id}`;
      const cached = cache.get(key);
      if (cached) return cached;
      const $ = await this.fetchItem(id);
      const link = find($);
      if (link) cache.set(key, link);
      return link;
    };
  }

  public async favorite(id: number, value: boolean): Promise<void> {
    const cache = this.cacheMutationLink(this.favelinks, ($) => {
      const $subline = $("span.subline").first();
      const $comhead = $("span.comhead").first();
      const $parent = $subline.length > 0 ? $subline : $comhead;
      return $parent.find("a").get(-2)?.attribs["href"];
    });

    const favelink = await cache(id);
    if (!favelink) throw new Error("favelink not found");

    const url = new URL(favelink, BASE_URL);
    value && url.searchParams.delete("un");
    !value && url.searchParams.set("un", "t");
    await this.client.get(url.toString());
  }

  public async vote(id: number, how: Vote): Promise<void> {
    const cache = this.cacheMutationLink(this.votelinks, ($) =>
      $("tr.athing > .votelinks a").first().attr("href"),
    );

    const votelink = await cache(id);
    if (!votelink) throw new Error("votelink not found");

    const url = new URL(votelink, BASE_URL);
    if (!url.searchParams.get("auth")) {
      throw new Error("votelink auth param not found");
    }
    url.searchParams.set("how", how);
    await this.client.get(url.toString());
  }

  public async comment(sub: CommentSubmission): Promise<void> {
    if (!this.user()) throw new Error("authenticated user required");

    const $ = await this.fetchItem(sub.id);

    // the comment form is present even if logged out so look for the login link instead
    if ($(".pagetop a[href^='login']").length > 0) {
      throw new SubmissionError("Your session has expired.");
    }

    const $form = $("form[action='comment']");
    const hmac = $form.find("input[name='hmac']").attr("value");
    if (!hmac) throw new Error("hmac value not found");

    let url = new URL("comment", BASE_URL);
    const data = new URLSearchParams({
      hmac,
      text: sub.text,
      parent: sub.id.toString(),
      goto: `item?id=${sub.id}`,
    });
    const response = await this.client.post(url.toString(), data);

    // HN only redirects to `goto` if the comment is accepted
    url = new URL(response.request.responseURL);
    if (isInternalItemLink(url)) return;

    switch (url.pathname) {
      case "/deadlink":
        throw new SubmissionError("The comment form has expired. Try again later.");
      case "/x":
        if (url.searchParams.get("fnop") === "toofast") {
          throw new SubmissionError("You're posting too fast. Please slow down.");
        }
    }
    throw new SubmissionError();
  }

  public async submit(sub: StorySubmission): Promise<void> {
    // if (!sub.text && !sub.url) {
    //   throw new Error("one of text or url is required");
    // }
    // if (sub.text && sub.url) {
    //   throw new Error("only one of text or url is allowed");
    // }
    if (!this.user()) throw new Error("authenticated user required");

    let url = new URL("submit", BASE_URL);
    const { data: html } = await this.client.get(url.toString());
    const $ = cheerio.load(html);

    if ($("input[name='acct']").length > 0) {
      throw new SubmissionError("Your session has expired.");
    }

    const $form = $("form[action='/r']");
    const fnid = $form.find("input[name='fnid']").attr("value");
    if (!fnid) throw new Error("fnid value not found");

    url = new URL("r", BASE_URL);
    const data = new URLSearchParams({ fnid, fnop: "submit-page", ...sub });
    const response = await this.client.post(url.toString(), data);

    // HN responds with 200 even if rejected so tell the outcome from the url it redirects to
    url = new URL(response.request.responseURL);
    if (url.pathname === "/newest") return;
    if (isInternalItemLink(url)) {
      if (!sub.url) return; // new text-only submissions redirect to itself
      const id = parseId(url.searchParams.get("id"));
      throw new DuplicateSubmissionError(id);
    }

    switch (url.pathname) {
      case "/showlim":
        throw new SubmissionError(
          "Hacker News is temporarily restricting Show HNs from new accounts.",
        );
      case "/deadlink":
        throw new SubmissionError("The submission form has expired. Try again later.");
      case "/x":
        if (url.searchParams.get("fnop") === "toonew") {
          throw new SubmissionError("Your account isn't able to submit this site.");
        }
    }
    throw new SubmissionError();
  }

  public async getCommentsOrdered(id: number): Promise<{ id: number; greytone: number }[]> {
    const $ = await this.fetchItem(id);
    return $("tr.athing.comtr")
      .map((_, comment) => {
        const id = $(comment).attr("id") ?? "";
        const className = $(comment).find("div.commtext").first().attr("class") ?? "";
        const match = className.match(/c([0-9A-F]{2})/);
        if (!match) return undefined;
        return { id: Number(id), greytone: Number(`0x${match[1]}`) };
      })
      .toArray();
  }

  public listProfileListItems(
    list: ProfileList,
    tag: typeof Tag.Stories,
    username: string,
  ): (page: number) => Promise<Page<Story>>;
  public listProfileListItems(
    list: ProfileList,
    tag: typeof Tag.Comments,
    username: string,
  ): (page: number) => Promise<Page<Comment>>;
  public listProfileListItems(list: ProfileList, tag: Tag, username: string) {
    const user = this.user();
    if (list === ProfileList.Upvoted && !user) throw new Error("authenticated user required");
    if (list === ProfileList.Upvoted && user!.username !== username) {
      throw new Error("cannot view upvoted items of another user");
    }
    const base = new URL(list, BASE_URL);
    base.searchParams.set("id", username);
    tag === Tag.Comments && base.searchParams.set("comments", "t");
    return this.paginate(base, tag);
  }

  public listSubmissionItems(
    tag: typeof Tag.Stories,
    username: string,
  ): (page: number) => Promise<Page<Story>>;
  public listSubmissionItems(
    tag: typeof Tag.Comments,
    username: string,
  ): (page: number) => Promise<Page<Comment>>;
  public listSubmissionItems(tag: Tag, username: string) {
    const base = new URL(tag === Tag.Stories ? "submitted" : "threads", BASE_URL);
    base.searchParams.set("id", username);
    return this.paginate(base, tag);
  }

  private paginate(base: URL, tag: Tag) {
    const urls = new Map<number, URL>([[0, base]]);
    return async (page: number) => {
      const url = urls.get(page);
      if (!url) throw new Error(`pagination url not found for page: ${page}`);
      const { data: html } = await this.client.get(url.toString());
      const $ = cheerio.load(html);
      const morelink = $("a.morelink").attr("href");
      if (morelink) urls.set(page + 1, new URL(morelink, url));
      let results: Story[] | Comment[] = [];
      if (tag === Tag.Stories) results = this.scrapeProfileListStories($);
      if (tag === Tag.Comments) results = this.scrapeProfileListComments($);
      return { results, more: !!morelink };
    };
  }

  private scrapeProfileListStories($: cheerio.CheerioAPI): Story[] {
    return $("tr.athing")
      .map((_, athing) => {
        const $titleline = $(athing).find(".titleline > a");
        const $subline = $(athing).next("tr").find(".subline");
        const url = new URL($titleline.attr("href") ?? "", BASE_URL);
        const datetime = $subline.find(".age").attr("title") ?? "";
        return {
          type: "story" as const,
          id: Number($(athing).attr("id") ?? ""),
          author: $subline.find("> a[href^='user?id=']").text(),
          created_at: new Date(datetime).toISOString(),
          title: $titleline.text(),
          url: isInternalItemLink(url) ? undefined : url.toString(),
          points: Number($subline.find(".score").text().split(/\s/)[0] ?? ""),
          comments: Number($subline.find("> a[href^='item?id=']").text().split(/\s/)[0] ?? "") || 0,
        } satisfies Story;
      })
      .toArray();
  }

  private scrapeProfileListComments($: cheerio.CheerioAPI): Comment[] {
    return (
      $("tr.athing")
        // `threads` pages also include nested replies from other users
        .filter((_, athing) => ($(athing).find("td.ind").attr("indent") ?? "0") === "0")
        .map((_, athing) => {
          const $td = $(athing).find("td.default");
          const $comhead = $td.find(".comhead");
          const datetime = $comhead.find(".age").attr("title") ?? "";
          return {
            type: "comment" as const,
            id: Number($(athing).attr("id") ?? ""),
            parent_id: Number(
              $comhead
                .find(".navs > a")
                .attr("href")
                ?.match(/item\?id=(\d+)/)?.[1] ?? "",
            ),
            author: $comhead.find("a[href^='user?id=']").text(),
            created_at: new Date(datetime).toISOString(),
            text: $td.find(".commtext").html() ?? "",
            story_id: Number(
              $comhead
                .find(".onstory > a")
                .attr("href")
                ?.match(/item\?id=(\d+)/)?.[1] ?? "",
            ),
            story_title: $comhead.find(".onstory > a").attr("title") ?? "",
          } satisfies Comment;
        })
        .toArray()
    );
  }
}
