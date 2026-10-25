import * as SecureStore from "expo-secure-store";
import { atomWithStorage } from "jotai/utils";

export const atomWithSecureStore = <T>(key: string, initialValue: T | undefined) =>
  atomWithStorage<T | undefined>(key, initialValue, {
    getItem: async (key) => {
      const value = await SecureStore.getItemAsync(key);
      if (!value) return undefined;
      return JSON.parse(value) as T;
    },
    setItem: async (key, value) => {
      await SecureStore.setItemAsync(key, JSON.stringify(value));
    },
    removeItem: async (key) => {
      await SecureStore.deleteItemAsync(key);
    },
  });

export default SecureStore;
