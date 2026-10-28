import Purchases from "react-native-purchases";

import type { Story } from "./models";
import { createAxios } from "./utils";

export default class Worker {
  private client = createAxios({
    baseURL: process.env.EXPO_PUBLIC_WORKER_API_URL,
  });

  public constructor() {
    this.client.interceptors.request.use(async (config) => {
      const info = await Purchases.getCustomerInfo();
      const cid = info.originalAppUserId.replace(/^\$RCAnonymousID:/, "");
      config.headers.set("Authorization", `Bearer ${cid}`);
      return config;
    });
  }

  public async fetchStorySummary(story: Story): Promise<string | null> {
    const res = await this.client.get<string>(`/summary/${story.id}`, {
      responseType: "text",
      validateStatus: (status) => [200, 202].includes(status),
    });
    return res.status === 202 ? null : res.data;
  }
}
