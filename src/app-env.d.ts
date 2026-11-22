declare global {
  declare module "*.css";

  namespace NodeJS {
    interface ProcessEnv {
      EXPO_PUBLIC_WORKER_API_URL: string;
      EXPO_PUBLIC_REVCAT_IOS_API_KEY: string;
      EXPO_PUBLIC_REVCAT_ANDROID_API_KEY: string;
      EXPO_PUBLIC_PRODUCT_PLUS_MONTHLY_IOS_ID: string;
      EXPO_PUBLIC_PRODUCT_PLUS_MONTHLY_ANDROID_ID: string;
    }
  }

  interface Number {
    humanize: () => string;
  }

  interface String {
    toTitleCase: () => string;
    toCamelCase: () => string;
  }

  import type { ClassValue } from "clsx";
  var cn: (...inputs: ClassValue[]) => string;
}

declare module "moment" {
  interface Moment {
    short(withoutPreOrSuffix?: boolean, now?: Moment): string;
  }
}

export {};
