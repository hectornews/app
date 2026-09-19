import { useCallback } from "react";
import { Platform } from "react-native";
import NitroCookies, { type Cookie } from "react-native-nitro-cookies";
import { atom, useAtomValue, useSetAtom } from "jotai";
import { withAtomEffect } from "jotai-effect";
import { atomWithStorage, RESET } from "jotai/utils";
import moment from "moment";

import { BASE_URL } from "~/client/utils";

import { $mmkv } from "./storage/mmkv";

const StorageKey = {
  Cookie: "@cookie",
} as const;
// eslint-disable-next-line @typescript-eslint/no-redeclare
type StorageKey = (typeof StorageKey)[keyof typeof StorageKey];

const $cookie = withAtomEffect(
  atomWithStorage<Cookie | null>(
    StorageKey.Cookie,
    null,
    {
      getItem: (key) => {
        const value = $mmkv.getString(key);
        if (!value) return null;
        return JSON.parse(value);
      },
      setItem: (key, value) => {
        if (!value) return $mmkv.remove(key);
        $mmkv.set(key, JSON.stringify(value));
      },
      removeItem: (key) => $mmkv.remove(key),
    },
    { getOnInit: true },
  ),
  (get, set) => {
    const cookie = get($cookie);
    if (!cookie || !cookie.expires) return;
    const expiry = moment(new Date(cookie.expires));
    if (!moment().isBefore(expiry)) set($cookie, RESET);
  },
);

export type User = { username: string; cookie: string };

export const $user = atom<User | null>((get) => {
  const cookie = get($cookie);
  if (!cookie) return null;
  const [username] = cookie.value.split("&");
  return { username, cookie: `${cookie.name}=${cookie.value}` } satisfies User;
});

export const useUser = () => useAtomValue($user);

export const useAuthActions = () => {
  const setCookie = useSetAtom($cookie);

  const login = useCallback(async () => {
    const cookies = await NitroCookies.get(BASE_URL.toString(), Platform.OS === "ios");
    setCookie(cookies["user"] ?? null);
  }, [setCookie]);

  const logout = useCallback(async () => {
    await NitroCookies.clearAll(true);
    setCookie(RESET);
  }, [setCookie]);

  return { login, logout } as const;
};
