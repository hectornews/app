import { useCallback } from "react";
import NitroCookies, { type Cookie } from "react-native-nitro-cookies";
import { atom, useAtomValue, useSetAtom } from "jotai";
import { unwrap, useResetAtom } from "jotai/utils";

import { BASE_URL } from "~/client/utils";

import { atomWithSecureStore } from "./storage/secure";

const $cookie = unwrap(atomWithSecureStore<Cookie>("cookie", undefined));

export const useAuthActions = () => {
  const setCookie = useSetAtom($cookie);
  const resetCookie = useResetAtom($cookie);

  const login = useCallback(async () => {
    const cookies = await NitroCookies.get(BASE_URL.toString(), true);
    if (cookies["user"]) setCookie(cookies["user"]);
  }, [setCookie]);

  const logout = useCallback(async () => {
    await NitroCookies.clearAll(true);
    resetCookie();
  }, [resetCookie]);

  return { login, logout };
};

export type User = { username: string; cookie: string };

export const $user = atom<User | undefined>((get) => {
  const cookie = get($cookie);
  if (!cookie) return undefined;
  const [username] = cookie.value.split("&");
  return { username, cookie: `${cookie.name}=${cookie.value}` } satisfies User;
});

export const useUser = () => useAtomValue($user);
