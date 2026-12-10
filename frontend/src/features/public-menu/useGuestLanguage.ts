import { useEffect } from "react";
import type { Language } from "@/lib/language";
import { useDocumentLanguage } from "@/lib/useDocumentLanguage";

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

// English only. The customer's language for one restaurant, shared by its QR and online pages.
// Any stored preference and the owner's default are ignored.
export function useRestaurantLanguage(_restaurantId: string, _fallback: Language) {
  const language: Language = "en";
  usePageLanguage(language);
  function select(_value: Language) {
    // English only: switching languages is disabled.
  }
  return [language, select] as const;
}

// English only. The language of a screen that knows no restaurant: still loading, an invalid
// link, an ended order.
export function useFallbackLanguage() {
  const language: Language = "en";
  usePageLanguage(language);
  function select(_value: Language) {
    // English only: switching languages is disabled.
  }
  return [language, select] as const;
}
