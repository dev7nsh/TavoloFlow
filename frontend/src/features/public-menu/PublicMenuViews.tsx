import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  ChevronRight,
  ChevronUp,
  Percent,
  Plus,
  RefreshCw,
  ShoppingBag,
  UtensilsCrossed,
} from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { formatMoney } from "@/lib/format";
import { displayName, type Language } from "@/lib/language";
import { useHistorySheet } from "@/lib/useHistorySheet";
import { cn } from "@/lib/utils";
import type { MenuItem, OptionGroup } from "@/features/menu/api";
import { DishPhoto, ItemThumbnail } from "@/features/menu/ItemImage";
import { usePhoto } from "@/features/menu/usePhoto";
import { orderMessages } from "@/features/orders/messages";
import { OptionPicker } from "@/features/orders/OptionPicker";
import { dishPriceCents, itemGroups, optionsInStock } from "@/features/orders/options";
import { totalCents, type CartLine } from "@/features/orders/state";
import type { PublicMenu } from "./api";
import { MenuCategoryNav } from "./MenuCategoryNav";
import { allergenNames, messages } from "./messages";
import { useFallbackLanguage } from "./useGuestLanguage";

// What the menu reads from a cart; the QR cart (useCart) and the online cart (useOnlineCart) both have it.
// add() takes the add-item popup's quantity and cooking request: one call is one cart line.
export type MenuCart = {
  cart: { lines: CartLine[]; pending: unknown };
  busy: boolean;
  review: unknown;
  add: (item: MenuItem, optionIds?: string[], quantity?: number, remark?: string) => void;
};
// The menu and the language its names fall back to: the QR and online bootstraps both carry them.
type MenuData = { restaurant: { defaultLanguage: Language }; menu: PublicMenu["menu"] };

// English only: the guest language toggle renders nothing. Call sites (menu header,
// checkout, guest fallback) are left in place so no import or prop breaks.
export function LanguageToggle({
  language,
  select,
}: {
  language: Language;
  select: (value: Language) => void;
}) {
  void language;
  void select;
  return null;
}

// Minimal white header for the QR guest menu only (the online menu keeps the
// themed RestaurantHeader below): plain white, no checkered banner, no dashed trim.
// Just the restaurant name in dark bold, the table in small grey, and a minimal
// white refresh button with a thin grey border.
export function MenuHeader({
  data,
  language,
  selectLanguage,
  refreshing,
  refresh,
}: {
  data: PublicMenu;
  language: Language;
  selectLanguage: (value: Language) => void;
  refreshing: boolean;
  refresh: () => void;
}) {
  // English only: the language toggle renders nothing, so there is no switch here.
  void selectLanguage;
  const m = messages[language];
  return (
    <header className="border-b border-neutral-200 bg-white pt-safe">
      <div className="mx-auto flex max-w-6xl items-start justify-between gap-3 px-4 pt-5 pb-4">
        <div className="min-w-0">
          <h1 className="text-2xl leading-tight font-bold tracking-tight text-neutral-900 uppercase wrap-break-word sm:text-3xl">
            {data.restaurant.name}
          </h1>
          <p className="mt-1 text-sm text-neutral-500">
            {m.table} {data.table.tableLabel}
          </p>
        </div>
        <Button
          variant="outline"
          size="icon"
          aria-label={m.retry}
          disabled={refreshing}
          onClick={refresh}
          className="shrink-0 rounded-xl border-neutral-300 bg-white text-neutral-600 hover:bg-neutral-50"
        >
          <RefreshCw className={cn(refreshing && "animate-spin")} />
        </Button>
      </div>
    </header>
  );
}

// The restaurant's themed banner is shared by the QR and online pages. The
// language switch keeps the name's row, so phones spend one row less on the header; details (the
// table, the services) and actions (the phone) sit below, with the refresh button at their right.
export function RestaurantHeader({
  name,
  language,
  selectLanguage,
  details,
  actions,
  refresh,
}: {
  name: string;
  language: Language;
  selectLanguage: (value: Language) => void;
  details?: ReactNode;
  actions?: ReactNode;
  refresh?: ReactNode;
}) {
  return (
    <header className="restaurant-banner border-b border-border/70 pt-safe">
      <div className="mx-auto max-w-6xl space-y-3 px-4 pt-5 pb-4">
        <div className="flex items-start justify-between gap-3">
          <h1 className="min-w-0 flex-1 pt-1.5 font-display text-2xl leading-tight font-semibold wrap-break-word sm:pt-1 sm:text-3xl">
            {name}
          </h1>
          <LanguageToggle language={language} select={selectLanguage} />
        </div>
        {(details || actions || refresh) && (
          <div className="flex items-end justify-between gap-3">
            <div className="min-w-0 flex-1 space-y-3 text-(--restaurant-banner-detail)">
              {details}
              {actions}
            </div>
            {refresh}
          </div>
        )}
      </div>
    </header>
  );
}

// Shown while the first menu read is in flight. The restaurant, its colours and its language are not
// known yet, so it keeps the default palette and announces loading in the device's language.
export function MenuSkeleton() {
  const [language] = useFallbackLanguage();
  const m = messages[language];
  const block = "animate-pulse rounded-lg bg-muted";
  return (
    <div lang={language} className="min-h-dvh">
      <p role="status" className="sr-only">
        {m.loading}
      </p>
      <div aria-hidden="true">
        <div className="border-b border-border/70 bg-linear-to-b from-accent to-background pt-safe">
          <div className="mx-auto max-w-6xl space-y-3 px-4 pt-5 pb-4">
            <div className="flex items-start justify-between gap-3">
              <div className={cn(block, "mt-1 h-8 w-48 min-w-0")} />
              <div className={cn(block, "h-11 w-34 shrink-0")} />
            </div>
            <div className={cn(block, "h-6 w-36")} />
          </div>
        </div>
        {/* From lg the right padding leaves the cart column's width (24rem plus its gap) empty. */}
        <div className="mx-auto max-w-6xl space-y-3 px-4 pt-5 lg:pr-108">
          <div className="flex gap-2 overflow-hidden py-1">
            {["w-20", "w-28", "w-24", "w-28"].map((width, index) => (
              <div key={index} className={cn(block, "h-11 shrink-0 rounded-full", width)} />
            ))}
          </div>
          {[0, 1, 2].map((index) => (
            <div key={index} className="flex gap-3 rounded-2xl border bg-card p-4">
              <div className="min-w-0 flex-1 space-y-2.5">
                <div className={cn(block, "h-5 w-2/3")} />
                <div className={cn(block, "h-4 w-full")} />
                <div className={cn(block, "h-4 w-1/2")} />
              </div>
              <div className={cn(block, "size-24 shrink-0 rounded-xl")} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Allergens({ item, language }: { item: MenuItem; language: Language }) {
  const m = messages[language];
  if (!item.allergenReviewed)
    return <p className="text-xs text-muted-foreground">{m.unreviewed}</p>;
  if (item.allergenCodes.length === 0) return null;
  return (
    <p className="text-xs leading-5 text-muted-foreground">
      <span className="font-medium text-foreground">{m.allergens}: </span>
      {item.allergenCodes.map((code) => allergenNames[language][code] ?? m.unreviewed).join(" · ")}
    </p>
  );
}

// White dish row, like the food-delivery mockup: a plain white row separated by a
// light grey divider, dark text, sale price bold with the regular price struck
// through and the discount in blue, description below, food photo on the right
// with a red ADD button overlapping its bottom edge. No veg icon: the menu API
// carries no veg/non-veg flag for a dish, so none is invented here.
function DishRow({
  item,
  groups,
  language,
  defaultLanguage,
  count,
  add,
  disabled,
}: {
  item: MenuItem;
  groups: OptionGroup[];
  language: Language;
  defaultLanguage: Language;
  count: number;
  add: () => void;
  disabled: boolean;
}) {
  const m = messages[language];
  const om = orderMessages[language];
  // A dish whose required choices have all sold out is sold out too.
  const soldOut = !item.isAvailable || !optionsInStock(item, groups);
  const onSale = item.salePriceCents !== null;
  const discount =
    onSale && item.priceCents > 0
      ? Math.round(((item.priceCents - item.salePriceCents!) / item.priceCents) * 100)
      : 0;
  const hasOptions = itemGroups(item, groups).length > 0;
  const name = displayName(item, defaultLanguage, language);
  const description = { zh: item.descriptionZh, it: item.descriptionIt, en: item.descriptionEn }[
    name.language
  ];
  const photo = usePhoto(item.imageId);
  const addButton = (
    <Button
      className="relative h-10 w-28 rounded-xl bg-red-500 text-base font-bold text-white shadow-md hover:bg-red-600"
      disabled={disabled || soldOut || !item.allergenReviewed}
      aria-label={`${om.add}: ${name.text}`}
      onClick={add}
    >
      ADD
      <Plus aria-hidden="true" className="size-4" />
      {count > 0 && (
        <span
          key={count}
          className="absolute -top-1.5 -right-1.5 flex min-w-6 animate-in items-center justify-center rounded-full border-2 border-white bg-red-600 px-1 text-xs font-semibold text-white tabular-nums duration-200 zoom-in-50"
        >
          {count}
        </span>
      )}
    </Button>
  );
  return (
    <li className="flex min-w-0 gap-4 border-b border-neutral-200 bg-white py-5 first:pt-0 last:border-b-0">
      <div className="min-w-0 flex-1 space-y-1.5">
        <h3
          lang={name.language}
          className="text-base leading-snug font-bold text-neutral-900 wrap-break-word"
        >
          {name.text}
        </h3>
        {item.itemCode && (
          <p className="text-xs text-neutral-500 wrap-break-word">{item.itemCode}</p>
        )}
        {soldOut && <Badge variant="secondary">{m.soldOut}</Badge>}
        <p className="text-base font-semibold text-neutral-900 tabular-nums">
          {formatMoney(dishPriceCents(item), language)}
          {onSale && (
            <s className="ml-2 text-sm font-normal text-neutral-400">
              {formatMoney(item.priceCents, language)}
            </s>
          )}
        </p>
        {onSale && discount > 0 && (
          <p className="text-sm font-semibold text-blue-600">{om.discountOff(discount)}</p>
        )}
        {description && (
          <p
            lang={name.language}
            className="text-sm leading-6 whitespace-pre-wrap text-neutral-500 wrap-break-word"
          >
            {description}
          </p>
        )}
        <Allergens item={item} language={language} />
      </div>
      {/* The photo column never moves; the red ADD button overlaps the photo's bottom
          edge, with "customisable" under it when the dish has option groups. */}
      <div className="flex w-28 shrink-0 flex-col items-center sm:w-36">
        {photo.shown ? (
          <div className="relative mb-5 w-full">
            <DishPhoto
              imageId={photo.shown}
              onError={photo.fail}
              className={cn(
                "aspect-square w-full rounded-2xl",
                soldOut && "opacity-60 grayscale",
              )}
            />
            <div className="absolute -bottom-4 left-1/2 -translate-x-1/2">{addButton}</div>
          </div>
        ) : (
          <div className="mb-2">{addButton}</div>
        )}
        {hasOptions && <p className="text-xs text-neutral-400">{om.customisable}</p>}
      </div>
    </li>
  );
}

// Categories filter the list; the chip bar stays reachable while scrolling a long menu.
export function MenuList({
  data,
  language,
  cart,
  categoryId,
  selectCategory,
  itemAddedVisible = false,
}: {
  data: MenuData;
  language: Language;
  cart: MenuCart;
  categoryId: string;
  selectCategory: (id: string) => void;
  // True while the "item added" bar is showing at the bottom: the floating Menu
  // button sits above it instead of above the cart bar.
  itemAddedVisible?: boolean;
}) {
  const m = messages[language];
  const om = orderMessages[language];
  const groups = data.menu.optionGroups;
  // The dish whose options are being chosen; its picker adds it to the cart. The picker is a history
  // step, so the back gesture closes it.
  const [picking, setPicking] = useState<MenuItem | null>(null);
  const options = useHistorySheet("options");
  // Follows the refreshed menu: a dish that disappears closes the picker (as does a reload, which keeps
  // the history step but not the dish).
  const pickedItem = options.open
    ? (data.menu.items.find((item) => item.id === picking?.id) ?? null)
    : null;
  const lostPick = options.open && pickedItem === null;
  useEffect(() => {
    if (lostPick) options.hide();
  });
  // A removed category falls back to the full menu.
  const selected = data.menu.categories.find((category) => category.id === categoryId);
  useEffect(() => {
    if (categoryId && !selected) selectCategory("");
  }, [categoryId, selected, selectCategory]);

  // "Items up to 50% off" is the only special Menu-sheet row with real data behind
  // it: dishes whose sale price is set. There is no popularity, recommendation or
  // combo data in the menu, so no such rows are invented; only real categories
  // (with their real item counts) and the sale row appear in the sheet.
  const saleItems = data.menu.items.filter((item) => item.salePriceCents !== null);
  const [saleOnly, setSaleOnly] = useState(false);
  useEffect(() => {
    if (saleOnly && saleItems.length === 0) setSaleOnly(false);
  }, [saleOnly, saleItems.length]);

  const empty = data.menu.items.length === 0;
  const categories = saleOnly
    ? []
    : empty
      ? []
      : selected
        ? [selected]
        : data.menu.categories;
  const chips = useMemo(
    () =>
      empty
        ? []
        : [
            { value: "", label: m.all },
            ...data.menu.categories.map((category) => {
              const name = displayName(category, data.restaurant.defaultLanguage, language);
              return { value: category.id, label: name.text, lang: name.language };
            }),
          ],
    [data.menu.categories, data.restaurant.defaultLanguage, empty, language, m.all],
  );
  const bar = useRef<HTMLDivElement>(null);
  const firstHeading = useRef<HTMLHeadingElement>(null);
  const [reveal, setReveal] = useState<{ focusHeading: boolean } | null>(null);
  function chooseCategory(id: string, focusHeading = false) {
    setSaleOnly(false);
    selectCategory(data.menu.categories.some((category) => category.id === id) ? id : "");
    setReveal({ focusHeading });
  }
  function chooseSale() {
    setSaleOnly(true);
    selectCategory("");
    setReveal({ focusHeading: true });
  }
  useLayoutEffect(() => {
    const heading = firstHeading.current;
    if (!reveal || !heading || !bar.current) return;
    if (reveal.focusHeading) heading.focus({ preventScroll: true });
    const top =
      window.scrollY + heading.getBoundingClientRect().top - bar.current.offsetHeight - 12;
    window.scrollTo({ top, behavior: "instant" });
  }, [reveal]);

  // The floating Menu button's sheet: same history-step behaviour as the other
  // bottom sheets, so the back gesture closes it instead of leaving the menu.
  // Its rows are the real categories (with real item counts) plus the sale row;
  // a tap closes the sheet, then the menu jumps to that section.
  const menuSheet = useHistorySheet("menu-sheet");
  const pendingMenuSelection = useRef<string | null>(null);
  const menuRows: { value: string; label: string; lang?: Language; count: number; accent?: boolean }[] = [
    ...(saleItems.length > 0
      ? [{ value: "__sale__", label: m.saleItems, count: saleItems.length, accent: true }]
      : []),
    ...data.menu.categories
      .map((category) => {
        const name = displayName(category, data.restaurant.defaultLanguage, language);
        return {
          value: category.id,
          label: name.text,
          lang: name.language,
          count: data.menu.items.filter((item) => item.categoryId === category.id).length,
        };
      })
      .filter((row) => row.count > 0),
  ];

  const counts = new Map<string, number>();
  for (const line of cart.cart.lines)
    counts.set(line.item.id, (counts.get(line.item.id) ?? 0) + line.quantity);
  const disabled = cart.busy || !!cart.cart.pending || !!cart.review;
  // Every ADD tap opens the add-item popup, with or without option groups.
  function pick(item: MenuItem) {
    setPicking(item);
    options.show();
  }
  function dishList(items: MenuItem[]) {
    return (
      <ul>
        {items.map((item) => (
          <DishRow
            key={item.id}
            item={item}
            groups={groups}
            language={language}
            defaultLanguage={data.restaurant.defaultLanguage}
            count={counts.get(item.id) ?? 0}
            add={() => pick(item)}
            disabled={disabled}
          />
        ))}
      </ul>
    );
  }
  return (
    <div className="space-y-6">
      <MenuCategoryNav
        barRef={bar}
        language={language}
        items={chips}
        value={selected?.id ?? ""}
        select={chooseCategory}
      />
      {empty && <EmptyState icon={UtensilsCrossed} title={m.empty} />}
      {saleOnly && (
        <section className="space-y-3" aria-labelledby="category-sale">
          <h2
            ref={firstHeading}
            id="category-sale"
            tabIndex={-1}
            className="text-lg font-bold text-neutral-900"
          >
            {m.saleItems}
          </h2>
          {dishList(saleItems)}
        </section>
      )}
      {categories.map((category, index) => {
        const name = displayName(category, data.restaurant.defaultLanguage, language);
        const items = data.menu.items.filter((item) => item.categoryId === category.id);
        return (
          <section
            key={category.id}
            className="space-y-3"
            aria-labelledby={`category-${category.id}`}
          >
            <h2
              ref={index === 0 && !saleOnly ? firstHeading : undefined}
              id={`category-${category.id}`}
              tabIndex={-1}
              lang={name.language}
              className="text-lg font-bold text-neutral-900"
            >
              <span className="min-w-0 wrap-break-word">{name.text}</span>
            </h2>
            {items.length ? (
              dishList(items)
            ) : (
              <p className="text-sm text-neutral-500">{m.emptyCategory}</p>
            )}
          </section>
        );
      })}
      <OptionPicker
        item={pickedItem}
        groups={groups}
        defaultLanguage={data.restaurant.defaultLanguage}
        language={language}
        disabled={disabled}
        close={options.hide}
        showQuantityAndRemark
        add={(item, optionIds, quantity, remark) => {
          cart.add(item, optionIds, quantity, remark);
          options.hide();
        }}
      />
      {/* Floating Menu button, bottom-right above the cart / item-added bar. */}
      <button
        type="button"
        onClick={menuSheet.show}
        aria-label={m.menu}
        className={cn(
          "fixed right-4 z-40 flex min-h-12 items-center gap-2 rounded-full bg-neutral-800 px-4 py-3 font-semibold text-white shadow-lg",
          itemAddedVisible
            ? "bottom-44"
            : cart.cart.lines.length > 0
              ? "bottom-28"
              : "bottom-6",
        )}
      >
        <UtensilsCrossed aria-hidden="true" className="size-5" />
        {m.menu}
      </button>
      <Sheet
        open={menuSheet.open}
        onOpenChange={(nextOpen) => (nextOpen ? menuSheet.show() : menuSheet.hide())}
        onOpenChangeComplete={(nextOpen) => {
          if (nextOpen || pendingMenuSelection.current === null) return;
          // Let the portal release focus and the history step restore scroll first.
          requestAnimationFrame(() => {
            const id = pendingMenuSelection.current;
            pendingMenuSelection.current = null;
            if (id === null) return;
            if (id === "__sale__") chooseSale();
            else chooseCategory(id, true);
          });
        }}
      >
        <SheetContent
          side="bottom"
          lang={language}
          closeLabel={om.close}
          finalFocus={() => (pendingMenuSelection.current !== null ? false : true)}
          className="pb-safe mx-auto max-h-[80dvh] max-w-lg gap-0 rounded-t-3xl bg-white motion-reduce:transition-none"
        >
          <SheetHeader className="shrink-0 pr-16">
            <SheetTitle>{m.menu}</SheetTitle>
          </SheetHeader>
          <ul className="min-h-0 divide-y divide-neutral-200 overflow-y-auto overscroll-contain px-4 pt-1 pb-2">
            {menuRows.map((row) => (
              <li key={row.value}>
                <button
                  type="button"
                  lang={row.lang}
                  className="flex w-full items-center justify-between gap-3 py-3.5 text-left"
                  onClick={() => {
                    if (pendingMenuSelection.current !== null) return;
                    pendingMenuSelection.current = row.value;
                    menuSheet.hide();
                  }}
                >
                  <span
                    className={cn(
                      "min-w-0 text-base wrap-break-word",
                      row.accent ? "font-semibold text-red-500" : "text-neutral-900",
                    )}
                  >
                    {row.label}
                  </span>
                  <span
                    className={cn(
                      "shrink-0 tabular-nums",
                      row.accent ? "font-semibold text-red-500" : "text-neutral-500",
                    )}
                  >
                    {row.count}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <div className="border-t border-neutral-200 px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <Button variant="outline" className="w-full" onClick={() => menuSheet.hide()}>
              × {om.close}
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}

// Shown at the bottom after an item is added (QR guest menu only; the online
// menu keeps its own cart bar). The saving line names a dish that is on sale in
// the cart and totals the saving across every sale line; the red bar shows the
// last added dish, the total portions in the cart, and opens the cart. It never
// opens the cart by itself.
export function ItemAddedBar({
  lines,
  lastAddedItem,
  defaultLanguage,
  language,
  onContinue,
}: {
  lines: CartLine[];
  lastAddedItem: MenuItem;
  defaultLanguage: Language;
  language: Language;
  onContinue: () => void;
}) {
  const m = orderMessages[language];
  const portions = lines.reduce((n, line) => n + line.quantity, 0);
  const saving = lines.reduce(
    (n, line) =>
      line.item.salePriceCents === null
        ? n
        : n + (line.item.priceCents - line.item.salePriceCents) * line.quantity,
    0,
  );
  const savingLine = lines.find((line) => line.item.salePriceCents !== null);
  const savingName =
    lastAddedItem.salePriceCents !== null
      ? displayName(lastAddedItem, defaultLanguage, language).text
      : savingLine
        ? displayName(savingLine.item, defaultLanguage, language).text
        : "";
  return (
    <div className="pb-safe fixed inset-x-0 bottom-0 z-40 px-4 pb-4">
      <div className="mx-auto w-full max-w-lg space-y-2 rounded-3xl bg-white p-3 shadow-xl ring-1 ring-neutral-200">
        {saving > 0 && (
          <p className="flex items-center gap-2 px-1 pt-1 text-sm font-semibold text-blue-600">
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-blue-600 text-white">
              <Percent aria-hidden="true" className="size-3.5" />
            </span>
            <span className="min-w-0 wrap-break-word">
              {m.saving(formatMoney(saving, language), savingName)}
            </span>
          </p>
        )}
        <button
          type="button"
          onClick={onContinue}
          className="flex min-h-14 w-full items-center gap-3 rounded-full bg-red-500 px-4 py-2 text-white shadow-md hover:bg-red-600"
        >
          {lastAddedItem.imageId ? (
            <ItemThumbnail
              imageId={lastAddedItem.imageId}
              className="size-10 shrink-0 rounded-full object-cover"
            />
          ) : (
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white/20">
              <ShoppingBag aria-hidden="true" className="size-5" />
            </span>
          )}
          <span className="min-w-0 flex-1 text-left font-semibold">{m.itemAdded(portions)}</span>
          <span className="flex shrink-0 items-center gap-1 font-semibold">
            {m.continue}
            <ChevronRight aria-hidden="true" className="size-5" />
          </span>
        </button>
      </div>
    </div>
  );
}

// Phones only: the cart lives in a bottom sheet this bar opens.
export function CartBar({
  cart,
  amountCents,
  language,
  open,
  note,
}: {
  cart: Pick<MenuCart, "cart" | "review">;
  // Online checkout supplies its discounted total; QR carts use the sum of their lines.
  amountCents?: number | null;
  language: Language;
  open: () => void;
  // A short status after the count, such as the restaurant not taking orders right now.
  note?: string;
}) {
  const m = orderMessages[language];
  const portions = cart.cart.lines.reduce((n, line) => n + line.quantity, 0);
  const pending = !!cart.cart.pending;
  return (
    <div className="pb-safe fixed inset-x-0 bottom-0 z-30 animate-in bg-linear-to-t from-background via-background/95 to-transparent px-4 pt-6 duration-200 fade-in slide-in-from-bottom-4">
      <button
        type="button"
        onClick={open}
        className={cn(
          "mx-auto flex min-h-14 w-full max-w-lg items-center gap-3 rounded-2xl px-4 py-3 text-left shadow-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
          pending ? "bg-warning text-warning-foreground" : "bg-primary text-primary-foreground",
        )}
      >
        <ShoppingBag aria-hidden="true" className="size-5 shrink-0" />
        <span className="min-w-0 flex-1 font-medium">
          {pending ? m.lookup : cart.review ? m.confirming : m.viewCart}
          <span className="block text-sm opacity-85">
            {m.portionCount(portions)}
            {note && ` · ${note}`}
          </span>
        </span>
        <span className="text-lg font-semibold tabular-nums">
          {amountCents === null
            ? "—"
            : formatMoney(amountCents ?? totalCents(cart.cart.lines), language)}
        </span>
        <ChevronUp aria-hidden="true" className="size-5 shrink-0" />
      </button>
    </div>
  );
}
