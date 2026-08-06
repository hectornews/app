import { useCallback } from "react";
import CookieManager, { type Cookie } from "@react-native-cookies/cookies";
import { atom, useAtom, useAtomValue, useSetAtom } from "jotai";
import { atomEffect } from "jotai-effect";
import { atomWithStorage, RESET } from "jotai/utils";
import moment from "moment";

import { BASE_URL } from "~/client/utils";

import { $mmkv } from "./storage";

const StorageKey = {
  Cookie: "@cookie",
} as const;
// eslint-disable-next-line @typescript-eslint/no-redeclare
type StorageKey = (typeof StorageKey)[keyof typeof StorageKey];

const $cookie = atomWithStorage<Cookie | null>(StorageKey.Cookie, null, {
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
});

const $checkCookieExpiry = atomEffect((get, set) => {
  const cookie = get($cookie);
  if (!cookie || !cookie.expires) return;
  const expiry = moment(new Date(cookie.expires));
  if (!moment().isBefore(expiry)) set($cookie, RESET);
});

export const useCheckCookieExpiryEffect = () => useAtom($checkCookieExpiry);

export const $user = atom((get) => {
  const cookie = get($cookie);
  if (!cookie) return null;
  const [username] = cookie.value.split("&");
  return { username, cookie: `${cookie.name}=${cookie.value}` } as const;
});

export const useUser = () => useAtomValue($user);

export const useAuthActions = () => {
  const setCookie = useSetAtom($cookie);

  const login = useCallback(async () => {
    const cookies = await CookieManager.get(BASE_URL.toString(), true);
    setCookie(cookies["user"] ?? null);
  }, [setCookie]);

  const logout = useCallback(async () => {
    await CookieManager.clearAll(true);
    setCookie(RESET);
  }, [setCookie]);

  return { login, logout } as const;
};
