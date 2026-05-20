import Purchases from "react-native-purchases";
import axios from "axios";

import { store } from "~/store";
import { $user } from "~/store/auth";

export class Worker {
  public static instance = new Worker();

  private client = axios.create({
    baseURL: process.env.EXPO_PUBLIC_WORKER_API_URL,
    adapter: "fetch",
    env: { fetch },
  });

  public constructor() {
    this.client.interceptors.request.use(async (config) => {
      const info = await Purchases.getCustomerInfo();
      const cid = info.originalAppUserId.replace(/^\$RCAnonymousID:/, "");
      config.headers.set("Authorization", `Bearer ${cid}`);
      return config;
    });
  }

  public async fetchStorySummary(id: number): Promise<string | null> {
    const res = await this.client.get(`/summary/${id}`, {
      responseType: "text",
      validateStatus: (status) => [200, 202].includes(status),
    });
    if (res.status === 202) return null;
    return res.data;
  }

  public async fetchDiscoverFeed(): Promise<number[]> {
    const user = store.get($user);
    const res = await this.client.get("/feed", {
      responseType: "json",
      validateStatus: (status) => status === 200,
      headers: { Cookie: user?.cookie },
    });
    return res.data;
  }
}

const $worker = new Worker();

export default $worker;
