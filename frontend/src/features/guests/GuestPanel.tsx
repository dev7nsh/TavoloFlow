import { useState } from "react";
import { CircleCheck, Copy, DoorOpen } from "lucide-react";
import { Notice } from "@/components/notice";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { Language } from "@/lib/language";
import type { useGuestVisit } from "./useGuestVisit";
import { guestCopy } from "./messages";

type Guest = ReturnType<typeof useGuestVisit>;

// Errors, unknown results and retry waits for the verification and code reads above it. The live
// region stays rendered so announcements are reliable; while empty it leaves the flex flow (no gap).
// idPrefix keeps DOM ids unique when the same panel is rendered twice at once: once on the page
// and once inside the OTP popup (JoinOtpDialog), which uses "guest-otp-dialog".
function Feedback({
  guest,
  language,
  idPrefix,
}: {
  guest: Guest;
  language: Language;
  idPrefix: string;
}) {
  const m = guestCopy(language, guest.codeRequired);
  return (
    <div id={`${idPrefix}-feedback`} className="w-full space-y-3 empty:absolute" aria-live="polite">
      {(guest.error || guest.unknown || guest.stale || !guest.entranceAllowed) && (
        <Notice
          tone="warning"
          action={
            (guest.unknown || guest.stale) && (
              <Button
                variant="outline"
                disabled={guest.busy || guest.checking}
                onClick={() => void guest.retry()}
              >
                {m.retry}
              </Button>
            )
          }
        >
          {guest.unknown
            ? m.unknown
            : guest.error
              ? m[guest.error]
              : guest.stale
                ? m.offline
                : m.unavailable}
        </Notice>
      )}
      {guest.wait > 0 && (
        <p className="text-sm text-muted-foreground">
          {guest.wait} {m.wait}
        </p>
      )}
    </div>
  );
}

function JoinCode({
  guest,
  language,
  idPrefix,
}: {
  guest: Guest;
  language: Language;
  idPrefix: string;
}) {
  const m = guestCopy(language, guest.codeRequired);
  const [copyNotice, setCopyNotice] = useState("");
  return (
    <div id={`${idPrefix}-join-code-details`} className="space-y-3 rounded-xl bg-card p-4">
      <label htmlFor={`${idPrefix}-current-code`} className="text-sm font-medium">
        {m.code}
      </label>
      <Input
        id={`${idPrefix}-current-code`}
        value={guest.code}
        readOnly
        className="h-16 pl-[0.5em] text-center font-mono text-3xl font-semibold tracking-[0.5em]"
        onFocus={(e) => e.target.select()}
      />
      <p className="text-sm text-muted-foreground">{m.share}</p>
      <Button
        variant="outline"
        className="w-full"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(guest.code);
            setCopyNotice(m.copied);
          } catch {
            setCopyNotice(m.copyFailed);
          }
        }}
      >
        <Copy aria-hidden="true" />
        {m.copy}
      </Button>
      {copyNotice && (
        <p role="status" className="text-sm">
          {copyNotice}
        </p>
      )}
    </div>
  );
}

export function GuestPanel({
  guest,
  language,
  idPrefix = "guest",
}: {
  guest: Guest;
  language: Language;
  // Prefix for the panel's DOM ids. The page uses the default "guest"; the OTP popup passes
  // "guest-otp-dialog" so both copies can be mounted at once without duplicate ids.
  idPrefix?: string;
}) {
  const m = guestCopy(language, guest.codeRequired);
  if (guest.visit.ended)
    return (
      <Card>
        <CardContent className="space-y-4 py-4 text-center">
          <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
            <DoorOpen aria-hidden="true" className="size-6" />
          </span>
          <h2 className="text-xl font-semibold">{m.ended}</h2>
          <p className="leading-6 text-muted-foreground">{m.endedHint}</p>
          {guest.error && (
            <p role="alert" className="text-sm text-destructive">
              {m[guest.error]}
            </p>
          )}
          <Button
            size="lg"
            className="w-full"
            disabled={guest.busy}
            onClick={() => void guest.browse()}
          >
            {m.browse}
          </Button>
        </CardContent>
      </Card>
    );
  if (!guest.visit.sessionId) return null;
  if (guest.checking)
    return (
      <p role="status" className="rounded-2xl border bg-card p-4 text-sm text-muted-foreground">
        {m.checking}
      </p>
    );
  if (guest.verified) {
    const codeShown = Boolean(guest.codeRequired && guest.code && guest.visible && !guest.stale);
    return (
      <section
        aria-labelledby={`${idPrefix}-title`}
        className="relative flex flex-col gap-3 rounded-2xl border border-success/30 bg-success/8 px-3 py-2"
      >
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
          <div className="flex min-w-0 items-center gap-2">
            <CircleCheck aria-hidden="true" className="size-5 shrink-0 text-success" />
            <h2 id={`${idPrefix}-title`} className="min-w-0 text-sm font-semibold">
              {m.verified}
            </h2>
          </div>
          {guest.codeRequired && (
            <Button
              variant="outline"
              className="px-3"
              aria-expanded={codeShown}
              aria-controls={codeShown ? `${idPrefix}-join-code-details` : undefined}
              disabled={guest.busy || !guest.entranceAllowed || guest.stale}
              onClick={() => {
                if (guest.code) guest.clearCode();
                else void guest.reveal();
              }}
            >
              {guest.code ? m.hide : m.show}
            </Button>
          )}
        </div>
        {codeShown && (
          <JoinCode key={guest.code} guest={guest} language={language} idPrefix={idPrefix} />
        )}
        <Feedback guest={guest} language={language} idPrefix={idPrefix} />
      </section>
    );
  }
  // The page joins by itself without join codes; this button covers a failed or expired join.
  if (!guest.codeRequired)
    return (
      <Card className="ring-primary/30">
        <CardContent className="relative flex flex-col gap-4">
          <div className="space-y-1">
            <h2 className="text-lg font-semibold">{m.title}</h2>
            <p className="text-sm leading-6 text-muted-foreground">{m.hint}</p>
          </div>
          <Button
            id={`${idPrefix}-join-direct`}
            size="lg"
            aria-describedby={`${idPrefix}-feedback`}
            disabled={guest.busy || !guest.entranceAllowed || guest.wait > 0 || guest.unknown}
            onClick={() => void guest.join()}
          >
            {guest.busy ? m.busy : m.join}
          </Button>
          <Feedback guest={guest} language={language} idPrefix={idPrefix} />
        </CardContent>
      </Card>
    );
  if (guest.visit.skipped)
    return (
      <section className="relative flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-card p-4">
        <h2 className="font-semibold">{m.title}</h2>
        <Button variant="outline" disabled={!guest.entranceAllowed} onClick={guest.enter}>
          {m.enter}
        </Button>
        <Feedback guest={guest} language={language} idPrefix={idPrefix} />
      </section>
    );
  return (
    <Card className="ring-primary/30">
      <CardContent className="relative flex flex-col gap-4">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold">{m.title}</h2>
          <p className="text-sm leading-6 text-muted-foreground">{m.hint}</p>
        </div>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            void guest.join();
          }}
        >
          <label
            htmlFor={`${idPrefix}-join-code`}
            className="block text-center text-sm font-medium"
          >
            {m.code}
          </label>
          {/* Digits only: a four-digit join code, numbers only. Non-digits are dropped as typed. */}
          <Input
            id={`${idPrefix}-join-code`}
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={4}
            // Four dots, sized like the code: the field reads as a short code to type, not a line.
            placeholder="····"
            value={guest.input}
            onChange={(e) => guest.setInput(e.target.value.replace(/\D/g, "").slice(0, 4))}
            className="mx-auto block h-16 w-56 pl-[0.5em] text-center font-mono text-3xl font-semibold tracking-[0.5em] placeholder:text-muted-foreground/40"
            aria-describedby={`${idPrefix}-feedback`}
            disabled={guest.busy || !guest.entranceAllowed}
          />
          <div className="grid gap-2 sm:grid-cols-2">
            <Button
              type="submit"
              size="lg"
              disabled={
                guest.busy ||
                !guest.entranceAllowed ||
                guest.wait > 0 ||
                guest.unknown ||
                guest.input.trim().length !== 4
              }
            >
              {guest.busy ? m.busy : m.join}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="lg"
              disabled={guest.busy}
              onClick={guest.skip}
            >
              {m.skip}
            </Button>
          </div>
        </form>
        <Feedback guest={guest} language={language} idPrefix={idPrefix} />
      </CardContent>
    </Card>
  );
}
