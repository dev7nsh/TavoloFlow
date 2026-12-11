import assert from "node:assert/strict";
import { test } from "node:test";
import { displayName, type Language, type Names } from "../src/lib/language.ts";

const names: Names = { nameZh: "炒饭", nameIt: "Riso", nameEn: "Rice" };

test("the English name wins whenever one exists, whatever the restaurant default", () => {
  for (const language of ["zh", "it", "en"] as const) {
    assert.deepEqual(displayName(names, language), { language: "en", text: "Rice" });
  }
});

test("without an English name, the default's name is used; with neither, the name is empty", () => {
  assert.deepEqual(displayName({ ...names, nameEn: null }, "it"), {
    language: "it",
    text: "Riso",
  });
  assert.deepEqual(displayName({ ...names, nameEn: null }, "zh"), {
    language: "zh",
    text: "炒饭",
  });
  // The default language has no name and no other language is considered.
  assert.deepEqual(displayName({ ...names, nameEn: null }, "en"), { language: "en", text: "" });
  assert.deepEqual(displayName({ ...names, nameEn: null, nameIt: null }, "it"), {
    language: "it",
    text: "",
  });
});

test("a single translation resolves only in English, or when it matches the default and viewer choice", () => {
  const translations: [Names, Language, string][] = [
    [{ nameZh: "炒饭", nameIt: null, nameEn: null }, "zh", "炒饭"],
    [{ nameZh: null, nameIt: "Riso", nameEn: null }, "it", "Riso"],
    [{ nameZh: null, nameIt: null, nameEn: "Rice" }, "en", "Rice"],
  ];
  for (const [content, language, text] of translations) {
    // The matching default and viewer choice resolve the name.
    assert.deepEqual(displayName(content, language, language), { language, text });
    // The English translation resolves under every default and viewer choice.
    if (language === "en") {
      for (const preference of ["it", "zh", "en"] as const) {
        assert.deepEqual(displayName(content, preference, preference), { language, text });
      }
    } else {
      // A non-English translation does not resolve under a different default.
      for (const preference of ["it", "zh", "en"] as const) {
        if (preference === language) continue;
        assert.deepEqual(displayName(content, preference, preference), {
          language: preference,
          text: "",
        });
      }
    }
  }
});

test("blank translations are skipped; adding the default's translation fills an empty name", () => {
  const content = { ...names, nameIt: " \t " };
  // The blank Italian name is skipped and English wins.
  assert.equal(displayName(content, "it").text, "Rice");
  assert.equal(displayName({ ...content, nameIt: "Riso" }, "it").text, "Rice");
  assert.equal(content.nameIt, " \t "); // Resolving a name does not mutate content.
  // Without an English name, adding the default's translation changes the result.
  const withoutEnglish = { ...names, nameEn: null, nameIt: " \t " };
  assert.equal(displayName(withoutEnglish, "it").text, "");
  assert.equal(displayName({ ...withoutEnglish, nameIt: "Riso" }, "it").text, "Riso");
});

test("a viewer language never overrides the English-first name", () => {
  assert.equal(displayName(names, "it", "zh").text, "Rice");
  assert.equal(displayName({ ...names, nameZh: null }, "en", "zh").text, "Rice");
  assert.equal(displayName({ ...names, nameZh: null, nameEn: null }, "en", "zh").text, "");
});
