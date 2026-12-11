import assert from "node:assert/strict";
import { test } from "node:test";
import {
  formatCents,
  formatClosingTime,
  formatDateTime,
  formatKm,
  formatMoney,
  formatTime,
  formatWeekdayClosingTime,
  formatWeekdayTime,
  parsePrice,
  shortId,
} from "../src/lib/format.ts";
import { isUuid, randomUuid } from "../src/lib/ids.ts";
import { browserLanguage, htmlLang, isLanguage } from "../src/lib/language.ts";
import { createOperations } from "../src/lib/operations.ts";
import {
  readStaffLanguage,
  saveStaffLanguage,
  staffLanguageKey,
} from "../src/lib/staff-language.ts";

test("UUIDs need only getRandomValues and carry the UUIDv4 version and variant bits", () => {
  const cryptoWithoutRandomUuid = {
    getRandomValues<T extends ArrayBufferView | null>(array: T): T {
      (array as Uint8Array).fill(255);
      return array;
    },
  };
  assert.equal(randomUuid(cryptoWithoutRandomUuid), "ffffffff-ffff-4fff-bfff-ffffffffffff");
  const ids = Array.from({ length: 100 }, () => randomUuid());
  assert.equal(new Set(ids).size, 100);
  for (const id of ids)
    assert.match(id, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  assert.ok(ids.every(isUuid));
  for (const value of [null, 42, "", "not-a-uuid", "../../auth/logout"])
    assert.equal(isUuid(value), false);
});

test("prices parse decimal text into exact integer cents and reject unsafe or ambiguous input", () => {
  assert.equal(parsePrice("12.5"), 1250);
  assert.equal(parsePrice(" 12,50 "), 1250);
  assert.equal(parsePrice("0.01"), 1);
  assert.equal(parsePrice("90071992547409.91"), Number.MAX_SAFE_INTEGER);
  for (const value of ["0", "0.00", "1.234", "-1", "1e3", "", "90071992547409.92"])
    assert.equal(parsePrice(value), null);
});

test("amounts that may be waived admit zero but keep every other price rule", () => {
  assert.equal(parsePrice("0", true), 0);
  assert.equal(parsePrice("0,00", true), 0);
  assert.equal(parsePrice("500,50", true), 50050);
  for (const value of ["-1", "1.234", "", "90071992547409.92"])
    assert.equal(parsePrice(value, true), null);
});

test("cents format without floating-point rounding; money is always rupees (₹) with a decimal point", () => {
  assert.equal(formatCents(1250), "12.50");
  assert.equal(formatCents(Number.MAX_SAFE_INTEGER), "90071992547409.91");
  assert.equal(formatMoney(Number.MAX_SAFE_INTEGER), "₹ 90071992547409.91");
  assert.equal(formatMoney(Number.MAX_SAFE_INTEGER + 1), "—");
  assert.equal(formatMoney(705), "₹ 7.05");
  assert.equal(formatMoney(705, "it"), "₹ 7.05");
  assert.equal(formatMoney(705, "en"), "₹ 7.05");
});

test("distances show kilometres with at most one decimal and always a decimal point", () => {
  assert.equal(formatKm(3000), "3 km");
  assert.equal(formatKm(2500, "it"), "2.5 km");
  assert.equal(formatKm(2500, "en"), "2.5 km");
  assert.equal(formatKm(30_000, "zh"), "30 km");
});

test("only the three supported languages are accepted", () => {
  for (const value of ["zh", "it", "en"]) assert.equal(isLanguage(value), true);
  for (const value of ["ZH", "fr", "", null]) assert.equal(isLanguage(value), false);
});

test("compact times use the restaurant clock in 24-hour form", () => {
  // 17:05 UTC is 22:35 in Kolkata (UTC+5:30, no daylight saving).
  assert.equal(formatTime("2026-07-01T17:05:00Z"), "22:35");
  assert.equal(formatTime("2026-12-01T17:05:00Z", "it"), "22:35");
  assert.equal(formatTime("2026-12-01T17:05:00Z", "en"), "22:35");
});

test("moments within the week show the restaurant's weekday and 24-hour time", () => {
  // Wednesday 18 November 2026, 11:00 UTC is 16:30 in Kolkata, in English for every language.
  assert.equal(formatWeekdayTime("2026-11-18T11:00:00Z", "zh"), "Wed 16:30");
  assert.equal(formatWeekdayTime("2026-11-18T11:00:00Z", "it"), "Wed 16:30");
  assert.equal(formatWeekdayTime("2026-11-18T11:00:00Z", "en"), "Wed 16:30");
});

test("an end at midnight reads 24:00 of the day it ends", () => {
  // Midnight in Kolkata is 18:30 UTC the day before.
  assert.equal(formatClosingTime("2026-11-18T18:30:00Z", "zh"), "24:00");
  assert.equal(formatClosingTime("2026-11-18T16:00:00Z", "it"), "21:30");
  assert.equal(formatWeekdayClosingTime("2026-11-18T18:30:00Z", "zh"), "Wed 24:00");
  assert.equal(formatWeekdayClosingTime("2026-11-18T18:30:00Z", "en"), "Wed 24:00");
  assert.equal(formatWeekdayClosingTime("2026-11-18T16:00:00Z", "it"), "Wed 21:30");
  // No daylight saving in Kolkata: midnight is 18:30 UTC in July too.
  assert.equal(formatWeekdayClosingTime("2026-07-01T18:30:00Z", "en"), "Wed 24:00");
});

test("short references come from the random tail, so records created together stay distinct", () => {
  // Two UUIDv7 values from the same millisecond share their timestamp head.
  const first = "019a1b2c-3d4e-7f00-8a1b-0c2d3e4f5a6b";
  const second = "019a1b2c-3d4e-7f00-9c8d-7e6f5a4b3c2d";
  assert.equal(shortId(first), "4F5A6B");
  assert.equal(shortId(second), "4B3C2D");
});

test("without a stored choice, the interface is always English, whatever the browser asks for", () => {
  assert.equal(browserLanguage(["zh-TW", "en-US"]), "en");
  assert.equal(browserLanguage(["de-DE", "IT-it", "en"]), "en");
  assert.equal(browserLanguage(["en-GB"]), "en");
  assert.equal(browserLanguage(["fr-FR", "de"]), "en");
  assert.equal(browserLanguage([]), "en");
});

test("the page language is always the English tag", () => {
  assert.equal(htmlLang("zh"), "en");
  assert.equal(htmlLang("it"), "en");
  assert.equal(htmlLang("en"), "en");
});

test("the interface language is always English; a stored choice is ignored and saving is a no-op", () => {
  const values = new Map<string, string>();
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, value);
    },
  };
  assert.equal(readStaffLanguage(storage, ["it-IT"]), "en");
  assert.equal(readStaffLanguage(storage), "en");
  for (const language of ["zh", "it", "en"] as const) {
    saveStaffLanguage(language, storage);
    assert.equal(values.get(staffLanguageKey), undefined);
    assert.equal(readStaffLanguage(storage, ["it-IT"]), "en");
  }
  for (const value of ["fr", "malformed", ""]) {
    values.set(staffLanguageKey, value);
    assert.equal(readStaffLanguage(storage, ["zh-CN"]), "en");
  }
  const blocked = {
    getItem: () => {
      throw new Error("blocked");
    },
    setItem: () => {
      throw new Error("blocked");
    },
  };
  assert.equal(readStaffLanguage(blocked, ["zh-CN"]), "en");
  assert.equal(readStaffLanguage(null, ["it"]), "en");
  assert.doesNotThrow(() => saveStaffLanguage("it", blocked));
});

test("dates are always formatted for India (en-IN): day/month order, 12-hour clock", () => {
  const value = "2026-11-04T17:05:00Z";
  assert.equal(formatDateTime(value, "en"), "4/11/2026, 10:35:00 pm");
  assert.equal(formatDateTime(value, "zh"), "4/11/2026, 10:35:00 pm");
});

test("one operation per key; a duplicate start is refused until the first finishes", () => {
  const ops = createOperations();
  const first = ops.start("order")!;
  assert.equal(ops.start("order"), null);
  assert.ok(ops.start("other"));
  assert.equal(ops.has("order"), true);
  assert.equal(first.finish(), true);
  assert.equal(ops.has("order"), false);
  assert.ok(ops.start("order"));
});

test("invalidate discards later results but lets requests finish and clear their busy state", () => {
  const ops = createOperations();
  const op = ops.start("join")!;
  assert.equal(op.isCurrent(), true);
  ops.invalidate();
  assert.equal(op.isCurrent(), false);
  assert.equal(op.signal.aborted, false);
  assert.equal(ops.running(), true);
  assert.equal(op.finish(), true);
  assert.equal(ops.running(), false);
});

test("cancelAll aborts every request, discards their results and leaves busy state to the canceller", () => {
  const ops = createOperations();
  const a = ops.start("a")!;
  const b = ops.start("b")!;
  ops.cancelAll();
  for (const op of [a, b]) {
    assert.equal(op.signal.aborted, true);
    assert.equal(op.isCurrent(), false);
    assert.equal(op.finish(), false);
  }
  assert.equal(ops.running(), false);
  // Work started after a cancellation is current again.
  assert.equal(ops.start("a")!.isCurrent(), true);
});

test("a cancelled operation never unregisters a newer one under the same key", () => {
  const ops = createOperations();
  const old = ops.start("floor")!;
  ops.cancelAll();
  const next = ops.start("floor")!;
  assert.equal(old.finish(), false);
  assert.equal(ops.has("floor"), true);
  assert.equal(next.isCurrent(), true);
  assert.equal(next.finish(), true);
});
