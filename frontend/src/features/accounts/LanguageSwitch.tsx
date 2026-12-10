// English only: the language switcher is removed. This component renders nothing so that
// any remaining call site cannot offer another language; the renderings in AccountLayout,
// AccountPage and PlatformAuth were also removed.
export function LanguageSwitch({ className }: { className?: string }) {
  void className;
  return null;
}
