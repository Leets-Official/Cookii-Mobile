import { ko } from "./ko";
export type Messages = {
  [Group in keyof typeof ko]: { [Key in keyof (typeof ko)[Group]]: string };
};
const translations = { "ko-KR": ko } satisfies Record<string, Messages>;
export type Locale = keyof typeof translations;
export const locale: Locale = "ko-KR";
export const strings: Messages = translations[locale];
