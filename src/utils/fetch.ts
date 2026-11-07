import { fetch as nitroFetch } from "react-native-nitro-fetch";
import { onlineManager } from "@tanstack/react-query";

import store, { $offline } from "~/store";

export class NetworkError extends Error {
  private static readonly MESSAGE =
    "You appear to be offline. Check your internet connection and try again.";

  constructor(options?: ErrorOptions) {
    super(NetworkError.MESSAGE, options);
    this.name = "NetworkError";
  }
}

// native messages surfaced by NSURLSession (iOS) and Cronet/OkHttp (Android) when offline
const OFFLINE_MESSAGE_REGEXP =
  /internet connection appears to be offline|not connected to the internet|ERR_INTERNET_DISCONNECTED|ERR_NAME_NOT_RESOLVED|ERR_ADDRESS_UNREACHABLE|unable to resolve host|network is unreachable/i;

const isNativeOfflineError = (error: unknown): boolean => {
  if (!(error instanceof Error)) return false;
  return OFFLINE_MESSAGE_REGEXP.test(error.message);
};

const fetch: typeof nitroFetch = async (input, init) => {
  if (store.get($offline)) throw new NetworkError(); // simulated
  try {
    return await nitroFetch(input, init);
  } catch (error) {
    if (isNativeOfflineError(error) || !onlineManager.isOnline())
      throw new NetworkError({ cause: error });
    throw error;
  }
};

export default fetch;
