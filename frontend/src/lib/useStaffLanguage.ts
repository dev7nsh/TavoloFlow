import { useSyncExternalStore } from "react";
import type { Language } from "./language";

// English only: the interface language of store and platform pages is always "en".
// Guest pages keep their own choice, which is also forced to "en" in useGuestLanguage.
export function useStaffLanguage(): Language {
  return useSyncExternalStore(
    () => () => {},
    () => "en" as Language,
  );
}

export function setStaffLanguage(_language: Language) {
  // English only: switching languages is disabled.
}
