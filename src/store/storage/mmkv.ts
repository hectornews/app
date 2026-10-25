import { createMMKV } from "react-native-mmkv";
import { atom, useAtom, type SetStateAction, type WritableAtom } from "jotai";
import { atomFamily } from "jotai-family";
import { atomWithStorage } from "jotai/utils";
import type * as z from "zod";

const $mmkv = createMMKV();

export const createStoreAdapter = <Shape extends z.core.$ZodShape>(schema: z.ZodObject<Shape>) => {
  type Primitive = string | number | boolean;
  type Key = keyof Shape & string;
  type Store = { [K in Key]: z.output<Shape[K]> };
  type Field = { parse: (value: unknown) => Primitive };

  const parse = (key: Key, value: unknown) => (schema.shape[key] as unknown as Field).parse(value);

  const allKeys = Object.keys(schema.shape) as Key[];
  const isValidKey = (key: string): key is Key => allKeys.includes(key as Key);
  const assertValidKey: (key: string) => asserts key is Key = (key) => {
    if (!isValidKey(key)) throw new Error(`invalid store key: ${key}`);
  };

  const $single = atomFamily((key: Key) => {
    assertValidKey(key);
    return atomWithStorage(
      key,
      parse(key, undefined),
      {
        getItem: (key, initialValue) => {
          assertValidKey(key);
          let value: Primitive | undefined;
          if (typeof initialValue === "string") value = $mmkv.getString(key);
          else if (typeof initialValue === "number") value = $mmkv.getNumber(key);
          else if (typeof initialValue === "boolean") value = $mmkv.getBoolean(key);
          return parse(key, value);
        },
        setItem: (key, value) => {
          assertValidKey(key);
          const parsed = parse(key, value);
          $mmkv.set(key, parsed);
        },
        removeItem: (key) => void $mmkv.remove(key),
      },
      { getOnInit: true },
    );
  });

  const useSingle = <K extends Key>(key: K) =>
    useAtom($single(key) as unknown as WritableAtom<Store[K], [SetStateAction<Store[K]>], void>);

  const $all = atom(
    (get) =>
      schema.parse(
        allKeys.reduce((store, key) => {
          store[key] = get($single(key)) as never;
          return store;
        }, {} as Store),
      ),
    (_get, set, update: Partial<Store>) => {
      Object.entries(update).forEach(([key, value]) => {
        assertValidKey(key);
        set($single(key), parse(key, value));
      });
    },
  );

  const useAll = () => useAtom($all);

  return { $single, $all, useSingle, useAll };
};

export default $mmkv;
