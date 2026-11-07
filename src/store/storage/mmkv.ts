import { createMMKV } from "react-native-mmkv";
import { atom, useAtom, type Getter, type SetStateAction, type WritableAtom } from "jotai";
import { atomFamily } from "jotai-family";
import { atomWithStorage } from "jotai/utils";
import type * as z from "zod";

const mmkv = createMMKV();

type Primitive = string | number | boolean;

export const createStoreAdapter = <
  Shape extends z.core.$ZodShape,
  Key extends keyof Shape & string,
  Store extends { [K in Key]: z.output<Shape[K]> },
  Field extends { parse: (value: unknown) => Primitive },
>(
  schema: z.ZodObject<Shape>,
  // resolves the effective value from the stored value whenever it is read
  resolve?: (get: Getter, key: Key, value: Primitive) => Primitive,
) => {
  const parse = (key: Key, value: unknown) => (schema.shape[key] as unknown as Field).parse(value);

  const allKeys = Object.keys(schema.shape) as Key[];
  const isValidKey = (key: string): key is Key => allKeys.includes(key as Key);
  const assertValidKey: (key: string) => asserts key is Key = (key) => {
    if (!isValidKey(key)) throw new Error(`invalid store key: ${key}`);
  };

  const $stored = atomFamily((key: Key) => {
    assertValidKey(key);
    return atomWithStorage(
      key,
      parse(key, undefined),
      {
        getItem: (key, initialValue) => {
          assertValidKey(key);
          let value: Primitive | undefined;
          if (typeof initialValue === "string") value = mmkv.getString(key);
          else if (typeof initialValue === "number") value = mmkv.getNumber(key);
          else if (typeof initialValue === "boolean") value = mmkv.getBoolean(key);
          return parse(key, value);
        },
        setItem: (key, value) => {
          assertValidKey(key);
          const parsed = parse(key, value);
          mmkv.set(key, parsed);
        },
        removeItem: (key) => void mmkv.remove(key),
      },
      { getOnInit: true },
    );
  });

  const $single = atomFamily((key: Key) =>
    atom(
      (get) => {
        const value = get($stored(key));
        return resolve ? resolve(get, key, value) : value;
      },
      (_get, set, update: SetStateAction<Primitive>) => set($stored(key), update),
    ),
  );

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
