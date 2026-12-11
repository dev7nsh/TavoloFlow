import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { RefreshCw, X } from "lucide-react";
import { Notice } from "@/components/notice";
import { Button } from "@/components/ui/button";
import { Sheet, SheetClose, SheetContent } from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useHistorySheet } from "@/lib/useHistorySheet";
import { useMediaQuery, WIDE_SCREEN } from "@/lib/useMediaQuery";
import { cn } from "@/lib/utils";
import { publicMenuQuery, type PublicMenu } from "./api";
import { GuestFallback } from "./GuestFallback";
import { messages } from "./messages";
import { CartBar, ItemAddedBar, MenuHeader, MenuList, MenuSkeleton } from "./PublicMenuViews";
import { useRestaurantLanguage } from "./useGuestLanguage";
import { GuestPanel } from "@/features/guests/GuestPanel";
import { JoinOtpDialog } from "@/features/guests/JoinOtpDialog";
import { guestKeys } from "@/features/guests/api";
import { useGuestVisit } from "@/features/guests/useGuestVisit";
import { useCart } from "@/features/orders/useCart";
import { CartPanel, TableOrders } from "@/features/orders/OrderViews";
import { orderMessages } from "@/features/orders/messages";
import { cartKey } from "@/features/orders/state";
import { guestVisitKey } from "@/features/guests/state";

function MenuContent({
  token,
  data,
  confirmedAt,
  error,
  refreshing,
  refresh,
}: {
  token: string;
  data: PublicMenu;
  confirmedAt: number;
  error: boolean;
  refreshing: boolean;
  refresh: () => void;
}) {
  const [language, selectLanguage] = useRestaurantLanguage(
    data.restaurant.id,
    data.restaurant.defaultLanguage,
  );
  // The QR guest menu stays in the default white palette on purpose: the
  // restaurant theme (cream banner, terracotta actions) is not applied here,
  // so the menu, header and sheets all read as clean white minimal UI.
  const guest = useGuestVisit(token, data, confirmedAt, error);
  const cart = useCart(token, data, guest, confirmedAt);
  const wide = useMediaQuery(WIDE_SCREEN);
  const [categoryId, setCategoryId] = useState("");
  const [view, setView] = useState<"menu" | "orders">("menu");
  // The phone cart is a history step, so the back gesture closes it instead of leaving the menu.
  const canRestoreCart =
    cart.cart.lines.length > 0 || !!cart.cart.pending || !!cart.receipt || !!cart.blocked;
  const cartSheet = useHistorySheet("cart", canRestoreCart);
  // The OTP popup, opened when an unverified guest taps Review order (wide screen and
  // phone alike). It closes by itself once the guest is verified; the order is not
  // auto-submitted, the guest taps Review order again afterwards.
  const [otpDialogOpen, setOtpDialogOpen] = useState(false);
  const m = messages[language];
  const om = orderMessages[language];
  // Guests need no difference between a suspended restaurant and one without QR dine-in.
  const serviceNotice =
    data.restaurant.serviceStatus === "SUSPENDED" || !data.restaurant.dineInEnabled
      ? m.suspended
      : !data.table.isEnabled
        ? m.disabled
        : !data.restaurant.orderingEnabled
          ? m.paused
          : !data.activeSessionId
            ? m.unopened
            : null;
  const cartPanel = (
    <CartPanel
      cart={cart}
      guest={guest}
      data={data}
      language={language}
      headerAction={
        wide ? undefined : (
          <SheetClose
            render={
              <Button variant="ghost" size="icon" aria-label={om.close} className="-mt-2 -mr-2" />
            }
          >
            <X />
          </SheetClose>
        )
      }
      // Unverified + Review order: open the OTP popup instead of only focusing the
      // page-top join form. On phones the cart sheet closes first so the popup is visible.
      onUnverified={() => {
        setOtpDialogOpen(true);
        if (!wide) cartSheet.hide();
      }}
      onDone={wide ? undefined : cartSheet.hide}
    />
  );
  // The "item added" bar: only while the last added dish is still in the cart.
  // It replaces the phone cart bar while it shows, and sits fixed at the bottom
  // on wide screens too; the page pads its bottom so it never covers the footer.
  const lastAddedLine =
    cart.lastAdded && !guest.visit.ended
      ? cart.cart.lines.find((line) => line.item.id === cart.lastAdded!.item.id)
      : undefined;
  const showAddedBar = !!lastAddedLine && cart.cart.lines.length > 0;
  const menu = (
    <MenuList
      data={data}
      language={language}
      cart={cart}
      categoryId={categoryId}
      selectCategory={setCategoryId}
      itemAddedVisible={showAddedBar}
    />
  );
  return (
    <div lang={language} className="min-h-dvh bg-white">
      <MenuHeader
        data={data}
        language={language}
        selectLanguage={selectLanguage}
        refreshing={refreshing}
        refresh={refresh}
      />
      <JoinOtpDialog
        open={otpDialogOpen}
        onClose={() => setOtpDialogOpen(false)}
        guest={guest}
        language={language}
        tableLabel={data.table.tableLabel}
      />
      {showAddedBar && (
        <ItemAddedBar
          lines={cart.cart.lines}
          lastAddedItem={cart.lastAdded!.item}
          defaultLanguage={data.restaurant.defaultLanguage}
          language={language}
          onContinue={() => {
            if (wide) {
              document.getElementById("cart")?.scrollIntoView({ behavior: "smooth" });
            } else {
              cartSheet.show();
            }
          }}
        />
      )}
      <div
        className={cn(
          "mx-auto max-w-6xl px-4 pb-36 lg:grid lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start lg:gap-8 lg:pb-12",
          showAddedBar && "pb-52 lg:pb-52",
        )}
      >
        <main className="min-w-0 space-y-5 pt-5">
          <GuestPanel guest={guest} language={language} />
          {guest.visit.ended ? (
            cartPanel
          ) : (
            <>
              {serviceNotice && (
                <Notice tone={serviceNotice === m.unopened ? "info" : "warning"}>
                  {serviceNotice}
                </Notice>
              )}
              {!serviceNotice && !guest.verified && (
                <p className="text-sm leading-6 text-muted-foreground">{m.order}</p>
              )}
              {error && (
                <Notice
                  tone="error"
                  action={
                    <Button variant="outline" disabled={refreshing} onClick={refresh}>
                      <RefreshCw />
                      {m.retry}
                    </Button>
                  }
                >
                  {m.stale}
                </Notice>
              )}
              {guest.verified ? (
                <Tabs
                  value={view}
                  onValueChange={(value: "menu" | "orders") => setView(value)}
                  className="gap-5"
                >
                  <TabsList className="w-full">
                    <TabsTrigger value="menu">{om.menuTab}</TabsTrigger>
                    <TabsTrigger value="orders">{om.orders}</TabsTrigger>
                  </TabsList>
                  <TabsContent value="menu" keepMounted>
                    {menu}
                  </TabsContent>
                  <TabsContent value="orders" keepMounted>
                    <TableOrders guest={guest} data={data} language={language} />
                  </TabsContent>
                </Tabs>
              ) : (
                menu
              )}
              <footer className="border-t pt-5 text-xs leading-6 text-muted-foreground">
                <p>{m.allergyHint}</p>
              </footer>
            </>
          )}
        </main>
        {wide && !guest.visit.ended && (
          <aside className="sticky top-6 mt-5 max-h-[calc(100dvh-3rem)] overflow-y-auto rounded-2xl border bg-card p-5 shadow-xs">
            {cartPanel}
          </aside>
        )}
      </div>
      {!wide && !guest.visit.ended && (
        <>
          {!showAddedBar && cart.cart.lines.length > 0 && (
            <CartBar cart={cart} language={language} open={cartSheet.show} />
          )}
          <Sheet
            open={cartSheet.open}
            onOpenChange={(open) => {
              if (!open) cartSheet.hide();
            }}
          >
            <SheetContent
              side="bottom"
              showCloseButton={false}
              aria-labelledby="cart-title"
              // No focus jump back to the page join form: an unverified Review tap
              // opens the OTP popup, and the dialog takes focus when it opens.
              finalFocus={() => true}
              className="max-h-[90dvh] gap-0 rounded-t-3xl"
            >
              <div className="pb-safe overflow-y-auto px-4 pt-5">{cartPanel}</div>
            </SheetContent>
          </Sheet>
        </>
      )}
    </div>
  );
}

export function PublicMenuPage({ token }: { token: string }) {
  const client = useQueryClient();
  const query = useQuery(publicMenuQuery(token));
  const previous = useRef<{ token: string; data: PublicMenu } | null>(null);
  useEffect(() => {
    if (query.data) {
      previous.current = { token, data: query.data };
      return;
    }
    if (query.data !== null || previous.current?.token !== token) return;
    const old = previous.current.data;
    void client.cancelQueries({ queryKey: guestKeys.table(old.restaurant.id, old.table.id) });
    client.removeQueries({ queryKey: guestKeys.table(old.restaurant.id, old.table.id) });
    try {
      sessionStorage.removeItem(cartKey(old.restaurant.id, old.table.id));
      sessionStorage.setItem(
        guestVisitKey(token),
        JSON.stringify({ sessionId: old.activeSessionId, skipped: false, ended: true }),
      );
    } catch {
      /* Invalid QR remains a server-enforced terminal state even without storage. */
    }
    previous.current = null;
  }, [query.data, token, client]);
  if (query.data)
    return (
      <MenuContent
        key={`${query.data.restaurant.id}:${query.data.table.id}:${token}`}
        token={token}
        data={query.data}
        confirmedAt={query.isFetchedAfterMount && !query.isError ? query.dataUpdatedAt : 0}
        error={query.isError || query.fetchStatus === "paused"}
        refreshing={query.isFetching}
        refresh={() => void query.refetch()}
      />
    );
  const failed = query.isError || query.fetchStatus === "paused";
  if (query.data === undefined && !failed) return <MenuSkeleton />;
  return (
    <GuestFallback title={(language) => messages[language].menu}>
      {(language) => (
        <>
          <Notice tone="error">
            {query.data === null ? messages[language].invalid : messages[language].error}
          </Notice>
          <Button
            variant="outline"
            disabled={query.isFetching}
            onClick={() => void query.refetch()}
          >
            <RefreshCw />
            {messages[language].retry}
          </Button>
        </>
      )}
    </GuestFallback>
  );
}
