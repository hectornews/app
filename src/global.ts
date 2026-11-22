/* eslint no-extend-native: ["warn", { "exceptions": ["Number", "String"] }] */

import "moment-shortformat";

import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

if (!__DEV__) console.debug = () => {};

Number.prototype.humanize = function () {
  const n = this.valueOf();
  if (n < 1_000) return `${n}`;
  if (n < 1_000_000) return `${Math.floor(n / 100) / 10}K`;
  return `${Math.floor(n / 100000) / 10}M`;
};

String.prototype.toTitleCase = function () {
  return this.replace(/\w\S*/g, (s) => {
    return s.charAt(0).toUpperCase() + s.substring(1).toLowerCase();
  });
};

String.prototype.toCamelCase = function () {
  return this.replace(/(?:^\w|[A-Z]|\b\w)/g, (s, i) => {
    return i === 0 ? s.toLowerCase() : s.toUpperCase();
  }).replace(/\s+/g, "");
};

{
  const twMergeExtended = extendTailwindMerge({
    extend: {
      classGroups: {
        h: ["h-hairline"],
        "border-w-t": ["border-t-hairline"],
        "border-w-b": ["border-b-hairline"],
      },
    },
  });
  (globalThis as any).cn = function (...inputs: ClassValue[]) {
    return twMergeExtended(clsx(inputs));
  };
}
