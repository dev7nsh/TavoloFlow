import { useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Language } from "@/lib/language";
import type { useGuestVisit } from "./useGuestVisit";
import { GuestPanel } from "./GuestPanel";

type Guest = ReturnType<typeof useGuestVisit>;

// The OTP popup an unverified guest gets when they tap Review order: a large, centered
// dialog to enter the table's 4-digit join code, instead of the small "Join this visit
// before reviewing and placing your order." line in the cart. It reuses GuestPanel's
// OTP form (digits-only 4-digit input, Verify, Browse menu first, error feedback) with
// idPrefix "guest-otp-dialog", so no OTP logic or validation is duplicated and the
// page's own GuestPanel keeps working underneath. The popup closes by itself once the
// guest is verified; the order is NOT auto-submitted, the guest taps Review order
// again to review and place it.
export function JoinOtpDialog({
  open,
  onClose,
  guest,
  language,
  tableLabel,
}: {
  open: boolean;
  onClose: () => void;
  guest: Guest;
  language: Language;
  tableLabel: string;
}) {
  // Verification flips guest.verified (access query refetch after join); close the
  // popup then, so the guest lands back on the menu/cart and can review the order.
  useEffect(() => {
    if (open && guest.verified) onClose();
  }, [open, guest.verified, onClose]);

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent closeLabel="Close">
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold">Enter Table OTP</DialogTitle>
          <DialogDescription>
            {tableLabel
              ? `Enter the 4-digit code shared by staff to join Table ${tableLabel}`
              : "Enter the 4-digit code shared by staff to join this table"}
          </DialogDescription>
        </DialogHeader>
        <GuestPanel guest={guest} language={language} idPrefix="guest-otp-dialog" />
        <p className="text-center text-sm text-muted-foreground">
          Don&apos;t have the code? Ask staff for the code.
        </p>
      </DialogContent>
    </Dialog>
  );
}
