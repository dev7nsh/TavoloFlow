// English only. The Language union is kept so every messages.ts table (still keyed by
// zh/it/en) type-checks, but no UI path can ever select zh or it: LANGUAGES drives every
// language list in the app, and browserLanguage() always returns "en".
export type Language = "zh" | "it" | "en";
export type Names = { nameZh: string | null; nameIt: string | null; nameEn: string | null };

export const LANGUAGES: readonly Language[] = ["en"];

// Only English is offered; the cast keeps the Record<Language, string> shape that callers
// (e.g. RestaurantPage) expect, without exposing zh/it names anywhere.
export const LANGUAGE_NAMES: Record<Language, string> = {
  en: "English",
} as Record<Language, string>;

export function isLanguage(value: unknown): value is Language {
  return value === "zh" || value === "it" || value === "en";
}

// English only: ignore the browser's languages.
export function browserLanguage(_languages: readonly string[]): Language {
  return "en";
}

// The value for <html lang>, so screen readers and fonts pick the right language.
export function htmlLang(_language: Language) {
  return "en";
}

// English first: show the English name whenever one exists, then the restaurant default.
export function displayName(names: Names, defaultLanguage: Language, selectedLanguage?: Language) {
  const values = { zh: names.nameZh, it: names.nameIt, en: names.nameEn };
  const priority = new Set<Language>([
    "en",
    defaultLanguage,
    ...(selectedLanguage ? [selectedLanguage] : []),
  ]);
  const language = [...priority].find((key) => values[key]?.trim()) ?? defaultLanguage;
  return { text: values[language]?.trim() ?? "", language };
}
