import { useCallback } from "react";
import CookieManager, { type Cookie } from "@react-native-cookies/cookies";
import { atom, useSetAtom } from "jotai";
import { atomWithRefresh } from "jotai/utils";
import moment from "moment";

import { BASE_URL } from "~/client/utils";

import { storage, StorageKey } from "./store";

const COOKIE_NAME = "user";

const $cookie = atom(null, (_get, _set, value?: Cookie) => {
  if (value === undefined) return storage.remove(StorageKey.Cookie);
  storage.set(StorageKey.Cookie, JSON.stringify(value));
});

export const $user = atomWithRefresh(() => {
  const data = storage.getString(StorageKey.Cookie);
  if (data === undefined) return null;
  const cookie = JSON.parse(data) as Cookie;
  if (cookie.expires !== undefined) {
    const expiry = moment(new Date(cookie.expires));
    if (moment().isSameOrAfter(expiry)) {
      storage.remove(StorageKey.Cookie);
      return null;
    }
  }
  const [username, token] = cookie.value.split("&");
  return { username, token, cookie: `${cookie.name}=${cookie.value}` } as const;
});

export const useAuth = () => {
  const setCookie = useSetAtom($cookie);
  const refreshUser = useSetAtom($user);

  const login = useCallback(async () => {
    const cookies = await CookieManager.get(BASE_URL.toString(), true);
    setCookie(cookies[COOKIE_NAME]);
    refreshUser();
  }, [setCookie, refreshUser]);

  const logout = useCallback(() => {
    CookieManager.clearAll(true).then(() => {
      setCookie(undefined);
      refreshUser();
    });
  }, [setCookie, refreshUser]);

  return [login, logout] as const;
};
