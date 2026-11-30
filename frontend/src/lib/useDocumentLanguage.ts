import { useEffect } from "react";
import { htmlLang, type Language } from "./language";

// Sets <html lang> for the browser and for dialogs, menus and sheets, which render in portals under
// <body>, outside any wrapper's lang. Every page sets its own, so leaving one restores nothing.
export function useDocumentLanguage(language: Language) {
  useEffect(() => {
    document.documentElement.lang = htmlLang(language);
  }, [language]);
}
