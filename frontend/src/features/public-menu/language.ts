import { browserLanguage, isLanguage, type Language } from "../../lib/language.ts";

// The last language a customer chose on this device, at any restaurant. Read only while no restaurant
// is known; a loaded menu or order keeps its own restaurant's rule.
export const guestLanguageKey = "tavoloflow:guest-language";

export function selectedLanguage(preference: string | null, fallback: Language): Language {
  return isLanguage(preference) ? preference : fallback;
}

export function languageStorageKey(restaurantId: string) {
  return `tavoloflow:menu-language:${restaurantId}`;
}

function read(key: string, storage: Pick<Storage, "getItem">): Language | null {
  try {
    const value = storage.getItem(key);
    return isLanguage(value) ? value : null;
  } catch {
    return null;
  }
}

function save(key: string, language: Language, storage: Pick<Storage, "setItem">) {
  try {
    storage.setItem(key, language);
  } catch {
    /* Browsing works without storage. */
  }
}

export function readLanguage(
  restaurantId: string,
  storage: Pick<Storage, "getItem">,
): Language | null {
  return read(languageStorageKey(restaurantId), storage);
}

// An explicit choice on a restaurant's page is also the device's last choice.
export function saveLanguage(
  restaurantId: string,
  language: Language,
  storage: Pick<Storage, "setItem">,
) {
  save(languageStorageKey(restaurantId), language, storage);
  saveGuestLanguage(language, storage);
}

export function readGuestLanguage(
  storage: Pick<Storage, "getItem"> | null,
  browserLanguages: readonly string[],
): Language {
  return (storage && read(guestLanguageKey, storage)) ?? browserLanguage(browserLanguages);
}

export function saveGuestLanguage(language: Language, storage: Pick<Storage, "setItem">) {
  save(guestLanguageKey, language, storage);
}
