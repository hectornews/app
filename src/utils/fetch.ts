import { fetch as nitroFetch } from "react-native-nitro-fetch";

import store, { $offline } from "~/store";

const fetch: typeof nitroFetch = (input, init) => {
  if (!store.get($offline)) return nitroFetch(input, init);
  return Promise.reject(new Error("No internet connection"));
};

export default fetch;
