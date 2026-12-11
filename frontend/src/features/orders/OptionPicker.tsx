import { useState, type ReactNode } from "react";
import { Minus, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Sheet, SheetClose, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { formatMoney } from "@/lib/format";
import { displayName, type Language } from "@/lib/language";
import { useClosingContent } from "@/lib/useClosingContent";
import { cn } from "@/lib/utils";
import type { MenuItem, MenuOption, OptionGroup } from "@/features/menu/api";
import { ItemThumbnail } from "@/features/menu/ItemImage";
import { allergenNames, messages } from "@/features/public-menu/messages";
import { orderMessages } from "./messages";
import { combinedAllergens, itemGroups, missingGroups, unitPriceCents } from "./options";

type Props = {
  item: MenuItem | null;
  groups: OptionGroup[];
  defaultLanguage: Language;
  language: Language;
  disabled: boolean;
  close: () => void;
  // Quantity and cooking request come from this popup: one call creates one cart
  // line (same dish, options and note merge, summing the quantities).
  add: (item: MenuItem, optionIds: string[], quantity: number, remark: string) => void;
  // Guest menu only: the full add-item popup (photo header, quantity stepper,
  // cooking request, red total button). Staff keeps the plain options sheet:
  // its add handler takes only the chosen options, so a stepper/remark there
  // would silently do nothing.
  showQuantityAndRemark?: boolean;
};

// The guest chooses a dish's options before it enters the cart. Required groups start empty: nothing is
// preselected, so every required choice is the guest's own. Every dish opens this popup, not only
// dishes with option groups: dishes without groups still get quantity and a cooking request.
export function OptionPicker(props: Props) {
  // Adding the dish clears it at once; the sheet keeps showing the choices while it slides down.
  const item = useClosingContent(props.item !== null, props.item);
  return (
    <Sheet
      open={props.item !== null}
      onOpenChange={(open) => {
        if (!open) props.close();
      }}
    >
      <SheetContent
        side="bottom"
        showCloseButton={false}
        className={cn(
          "mx-auto max-h-[90dvh] w-full max-w-xl gap-0 rounded-t-3xl",
          props.showQuantityAndRemark && "bg-white",
        )}
      >
        {item && <Choices key={item.id} {...props} item={item} />}
      </SheetContent>
    </Sheet>
  );
}

function Choices({
  item,
  groups,
  defaultLanguage,
  language,
  disabled,
  add,
  showQuantityAndRemark = false,
}: Props & { item: MenuItem }) {
  const m = orderMessages[language];
  const menu = messages[language];
  const [selected, setSelected] = useState<string[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [remark, setRemark] = useState("");
  const own = itemGroups(item, groups);
  const options = own.flatMap((group) => group.options).filter((o) => selected.includes(o.id));
  const missing = missingGroups(item, groups, selected);
  const price = unitPriceCents(item, options);
  // The sale only lowers the dish price; option extras stay full price.
  const regularPrice =
    item.priceCents + options.reduce((sum, option) => sum + option.priceDeltaCents, 0);
  const onSale = item.salePriceCents !== null;
  const allergens = combinedAllergens(item, options);
  const name = displayName(item, defaultLanguage, language);
  const label = (value: Parameters<typeof displayName>[0]) =>
    displayName(value, defaultLanguage, language);
  const inGroup = (group: OptionGroup) =>
    selected.filter((id) => group.options.some((option) => option.id === id));
  function choose(group: OptionGroup, ids: string[]) {
    const others = selected.filter((id) => !group.options.some((option) => option.id === id));
    setSelected([...others, ...ids]);
  }
  return (
    <>
      <div
        className={cn(
          "flex items-start gap-3 border-b px-4 pt-5 pb-3",
          showQuantityAndRemark && "border-neutral-200",
        )}
      >
        {showQuantityAndRemark && (
          <div className="size-14 shrink-0 overflow-hidden rounded-xl bg-neutral-100">
            {item.imageId && (
              <ItemThumbnail imageId={item.imageId} className="size-14 rounded-xl object-cover" />
            )}
          </div>
        )}
        <div className="min-w-0 flex-1 space-y-1 pt-0.5">
          <SheetTitle lang={name.language} className="text-lg leading-snug wrap-break-word">
            {name.text}
          </SheetTitle>
          {allergens.length > 0 && (
            // Plain text like the menu's allergen line: information, not a warning.
            <p className="text-xs leading-5 text-muted-foreground">
              <span className="font-medium text-foreground">{menu.allergens}: </span>
              {allergens.map((code) => allergenNames[language][code] ?? code).join(" · ")}
            </p>
          )}
        </div>
        <SheetClose
          render={<Button variant="ghost" size="icon" aria-label={m.close} className="-mr-2" />}
        >
          <X />
        </SheetClose>
      </div>
      <div className="space-y-5 overflow-y-auto px-4 py-4">
        {own.map((group) => {
          const groupName = label(group);
          const chosen = inGroup(group);
          const heading = (
            <span className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
              <span lang={groupName.language} className="min-w-0 font-semibold wrap-break-word">
                {groupName.text}
              </span>
              <span
                className={cn(
                  "text-sm whitespace-nowrap",
                  missing.includes(group) ? "text-warning-foreground" : "text-muted-foreground",
                )}
              >
                {m.rule(group.minSelect, group.maxSelect)}
                {group.maxSelect > 1 && ` · ${chosen.length}/${group.maxSelect}`}
              </span>
            </span>
          );
          // A required single choice is a radio group; anything else is a checklist with a maximum,
          // where a single optional choice is replaced by tapping another.
          if (group.minSelect > 0 && group.maxSelect === 1)
            return (
              <fieldset key={group.id} className="space-y-2">
                <legend className="mb-2 w-full">{heading}</legend>
                <RadioGroup
                  value={chosen[0] ?? null}
                  onValueChange={(value) => choose(group, [String(value)])}
                  aria-label={groupName.text}
                >
                  {group.options.map((option) => (
                    <OptionRow
                      key={option.id}
                      option={option}
                      label={label(option)}
                      language={language}
                      soldOut={menu.soldOut}
                      dimmed={!option.isAvailable}
                      control={<RadioGroupItem value={option.id} disabled={!option.isAvailable} />}
                    />
                  ))}
                </RadioGroup>
              </fieldset>
            );
          return (
            <fieldset key={group.id} className="space-y-2">
              <legend className="mb-2 w-full">{heading}</legend>
              {group.options.map((option) => {
                const checked = chosen.includes(option.id);
                const full = group.maxSelect > 1 && chosen.length >= group.maxSelect;
                // At the maximum, the other options rest until one is unchecked.
                const blocked = !option.isAvailable || (!checked && full);
                return (
                  <OptionRow
                    key={option.id}
                    option={option}
                    label={label(option)}
                    language={language}
                    soldOut={menu.soldOut}
                    dimmed={blocked}
                    control={
                      <Checkbox
                        checked={checked}
                        disabled={blocked}
                        onCheckedChange={(next) =>
                          choose(
                            group,
                            !next
                              ? chosen.filter((id) => id !== option.id)
                              : group.maxSelect === 1
                                ? [option.id]
                                : [...chosen, option.id],
                          )
                        }
                      />
                    }
                  />
                );
              })}
            </fieldset>
          );
        })}
        {showQuantityAndRemark && (
          <div className="space-y-2">
            <label htmlFor="add-item-remark" className="block font-semibold">
              {m.cookingRequest}
            </label>
            <p className="text-sm leading-6 text-muted-foreground">{m.cookingHint}</p>
            <Textarea
              id="add-item-remark"
              maxLength={200}
              placeholder={m.cookingPlaceholder}
              value={remark}
              onChange={(event) => setRemark(event.target.value)}
              className="min-h-20 bg-white"
            />
            <p className="text-right text-xs text-muted-foreground tabular-nums">
              {200 - remark.length}
            </p>
          </div>
        )}
      </div>
      {showQuantityAndRemark ? (
        <div className="flex items-center gap-3 border-t border-neutral-200 px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <div className="flex shrink-0 items-center gap-1 rounded-xl border border-neutral-300 bg-white px-1 py-1">
            <Button
              variant="ghost"
              size="icon"
              className="text-red-500 hover:text-red-600"
              aria-label={m.decrease}
              disabled={disabled || quantity <= 1}
              onClick={() => setQuantity((value) => Math.max(1, value - 1))}
            >
              <Minus />
            </Button>
            <span
              className="min-w-8 text-center text-lg font-semibold tabular-nums"
              aria-label={m.quantity}
            >
              {quantity}
            </span>
            <Button
              variant="ghost"
              size="icon"
              className="text-red-500 hover:text-red-600"
              aria-label={m.increase}
              disabled={disabled || quantity >= 20}
              onClick={() => setQuantity((value) => Math.min(20, value + 1))}
            >
              <Plus />
            </Button>
          </div>
          <Button
            size="lg"
            className="min-w-0 flex-1 bg-red-500 text-white hover:bg-red-600"
            disabled={disabled || missing.length > 0}
            onClick={() => add(item, selected, quantity, remark.trim())}
          >
            {/* Group names are restaurant text and may be one long word. */}
            <span className="min-w-0 wrap-break-word">
              {missing.length > 0 ? (
                m.chooseGroups(missing.map((group) => label(group).text).join(" · "))
              ) : (
                <>
                  {m.addItem} -{" "}
                  {onSale && (
                    <>
                      <s className="font-normal opacity-80">
                        {formatMoney(regularPrice * quantity, language)}
                      </s>{" "}
                    </>
                  )}
                  {formatMoney(price * quantity, language)}
                </>
              )}
            </span>
          </Button>
        </div>
      ) : (
        <div className="border-t px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <Button
            size="lg"
            className="w-full"
            disabled={disabled || missing.length > 0}
            onClick={() => add(item, selected, 1, "")}
          >
            {/* Group names are restaurant text and may be one long word. */}
            <span className="min-w-0 wrap-break-word">
              {missing.length > 0
                ? m.chooseGroups(missing.map((group) => label(group).text).join(" · "))
                : m.addFor(formatMoney(price, language))}
            </span>
          </Button>
        </div>
      )}
    </>
  );
}

function OptionRow({
  option,
  label,
  language,
  soldOut,
  dimmed,
  control,
}: {
  option: MenuOption;
  label: { text: string; language: Language };
  language: Language;
  soldOut: string;
  dimmed: boolean;
  control: ReactNode;
}) {
  const m = orderMessages[language];
  return (
    <label
      className={cn(
        "flex min-h-11 min-w-0 cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm transition-colors has-data-checked:border-primary/40 has-data-checked:bg-accent",
        dimmed && "cursor-not-allowed text-muted-foreground",
      )}
    >
      {control}
      <span className="min-w-0 flex-1">
        <span lang={label.language} className="font-medium wrap-break-word">
          {label.text}
        </span>
        {option.allergenCodes.length > 0 && (
          <span className="block text-xs text-muted-foreground">
            {option.allergenCodes.map((code) => allergenNames[language][code] ?? code).join(" · ")}
          </span>
        )}
      </span>
      <span className="shrink-0 text-right tabular-nums">
        {!option.isAvailable
          ? soldOut
          : option.priceDeltaCents > 0 && m.extra(formatMoney(option.priceDeltaCents, language))}
      </span>
    </label>
  );
}
