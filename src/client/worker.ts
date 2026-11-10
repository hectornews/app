import Purchases from "react-native-purchases";
import * as z from "zod";

import { createAxios } from "./utils";

const Summary = z.object({
  opinions: z.array(z.string()),
  sentiment: z.enum(["Very Positive", "Positive", "Mixed", "Negative", "Very Negative"]),
});
// eslint-disable-next-line @typescript-eslint/no-redeclare
type Summary = z.infer<typeof Summary>;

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

  public async fetchSummary(sid: number): Promise<Summary | null> {
    const res = await this.client.get<Summary>(`/summary/${sid}`, {
      responseType: "json",
      validateStatus: (status) => [200, 202].includes(status),
    });
    if (res.status === 202) return null;
    return Summary.parse(res.data);
  }
}
