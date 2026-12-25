import type { Summary } from "./worker";

export default class Worker {
  public async fetchSummary(_sid: number): Promise<Summary | null> {
    return null;
  }
}
