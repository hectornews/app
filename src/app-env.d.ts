declare module "#/global.css";

declare interface Number {
  humanize: () => string;
}

declare interface String {
  titlecase: () => string;
  camelcase: () => string;
}

declare const cn: (...inputs: ClassValue[]) => string;
