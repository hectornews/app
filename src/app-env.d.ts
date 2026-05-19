declare module "#/global.css";

declare interface Number {
  humanize: () => string;
}

declare interface String {
  titlecase: () => string;
  camelcase: () => string;
}

declare const cn: (...inputs: ClassValue[]) => string;

declare namespace NodeJS {
  interface ProcessEnv {
    EXPO_PUBLIC_WORKER_API_URL: string;
    EXPO_PUBLIC_REVCAT_IOS_API_KEY: string;
    EXPO_PUBLIC_PRODUCT_PLUS_IOS_ID: string;
  }
}
