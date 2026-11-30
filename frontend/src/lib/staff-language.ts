import { browserLanguage, isLanguage, type Language } from "./language.ts";

// Store pages (OWNER and STAFF) and platform pages share one interface language, in Chinese, Italian
// or English. The choice is a device preference, like the kitchen sound: shared tablets keep it for
// everyone. Without a stored choice, pages follow the browser's languages, and English otherwise.
export const staffLanguageKey = "tavoloflow:staff-language";

export function readStaffLanguage(
  storage: Pick<Storage, "getItem"> | null,
  browserLanguages: readonly string[] = [],
): Language {
  try {
    const value = storage?.getItem(staffLanguageKey);
    if (isLanguage(value)) return value;
  } catch {
    /* Blocked storage: fall back to the browser's choice. */
  }
  return browserLanguage(browserLanguages);
}

export function saveStaffLanguage(language: Language, storage: Pick<Storage, "setItem">) {
  try {
    storage.setItem(staffLanguageKey, language);
  } catch {
    /* The choice still applies to this page without storage. */
  }
}
