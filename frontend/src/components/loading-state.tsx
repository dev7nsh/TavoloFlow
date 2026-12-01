import { Spinner } from "@/components/ui/spinner";

// Fades in after 300 ms, so a short wait shows no flash of loading text.
export function LoadingState({ label }: { label: string }) {
  return (
    <p
      role="status"
      className="flex animate-in items-center justify-center gap-2 py-10 text-sm text-muted-foreground fade-in fill-mode-both delay-300"
    >
      <Spinner />
      {label}
    </p>
  );
}
