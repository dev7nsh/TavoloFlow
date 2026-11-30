import { useEffect, useState } from "react";
import type { Language } from "@/lib/language";
import { useDocumentLanguage } from "@/lib/useDocumentLanguage";
import {
  readGuestLanguage,
  readLanguage,
  saveGuestLanguage,
  saveLanguage,
  selectedLanguage,
} from "./language";

// localStorage itself can throw (blocked site data); every caller copes with null.
export function deviceStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

// The language this tab shows now. A menu or order that disappears, or a choice the browser could not
// store, keeps it on the screens without a restaurant.
let shown: Language | null = null;

// A guest screen owns the page's language, so exactly one of them may be mounted at a time: a page
// never calls these hooks beside the skeleton, fallback or content it renders, because the parent's
// effect runs last and would win.
function usePageLanguage(language: Language) {
  useDocumentLanguage(language);
  useEffect(() => {
    shown = language;
  }, [language]);
}

// The customer's language for one restaurant, shared by its QR and online pages: an explicit choice is
// remembered on the device, otherwise the owner's default applies.
export function useRestaurantLanguage(restaurantId: string, fallback: Language) {
  const [preference, setPreference] = useState<Language | null>(() => {
    const storage = deviceStorage();
    return storage ? readLanguage(restaurantId, storage) : null;
  });
  const language = selectedLanguage(preference, fallback);
  usePageLanguage(language);
  function select(value: Language) {
    setPreference(value);
    const storage = deviceStorage();
    if (storage) saveLanguage(restaurantId, value, storage);
  }
  return [language, select] as const;
}

// The language of a screen that knows no restaurant: still loading, an invalid link, an ended order.
export function useFallbackLanguage() {
  const [language, setLanguage] = useState<Language>(
    () => shown ?? readGuestLanguage(deviceStorage(), navigator.languages),
  );
  usePageLanguage(language);
  function select(value: Language) {
    setLanguage(value);
    const storage = deviceStorage();
    if (storage) saveGuestLanguage(value, storage);
  }
  return [language, select] as const;
}
