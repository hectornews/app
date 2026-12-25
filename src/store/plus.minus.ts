import { atom, useAtomValue } from "jotai";

export const PLUS_AVAILABLE = false;

export const $plus = atom(() => false);

export const usePlus = () => useAtomValue($plus);
