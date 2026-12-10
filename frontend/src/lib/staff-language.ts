import type { Language } from "./language.ts";

// English only. Store and platform pages share one interface language, and it is always
// English: any stored zh/it choice is ignored, and saving a choice is a no-op.
export const staffLanguageKey = "tavoloflow:staff-language";

export function readStaffLanguage(
  _storage: Pick<Storage, "getItem"> | null,
  _browserLanguages: readonly string[] = [],
): Language {
  return "en";
}

export function saveStaffLanguage(_language: Language, _storage: Pick<Storage, "setItem">) {
  // English only: there is nothing to save.
}
