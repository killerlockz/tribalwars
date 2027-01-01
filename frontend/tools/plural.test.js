import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import test from "node:test";
import { plural, pluralNounKeys } from "../src/screens/admin/plural.js";

const cases = [
  [0, "account", "0 учётных записей"],
  [1, "account", "1 учётная запись"],
  [2, "account", "2 учётные записи"],
  [4, "account", "4 учётные записи"],
  [5, "account", "5 учётных записей"],
  [11, "account", "11 учётных записей"],
  [21, "account", "21 учётная запись"],
  [22, "account", "22 учётные записи"],
  [25, "account", "25 учётных записей"],
];

test("Russian plural forms follow Russian number rules", () => {
  for (const [count, key, expected] of cases) {
    assert.equal(plural(count, key), expected, `${count} ${key}`);
  }
});

test("every registered noun has three Russian forms", () => {
  assert.deepEqual([...pluralNounKeys].sort(), [
    "NPC player", "NPC-игрок", "account", "dialog", "entry",
    "member", "player", "report", "tribe", "village",
    "warning", "диалог", "предупреждение",
  ].sort());
  for (const key of pluralNounKeys) {
    for (const count of [0, 1, 2, 5, 11, 21, 22]) {
      assert.match(plural(count, key), /^\d[\d\u00a0\u202f]* .+/u);
    }
  }
});

test("unknown keys fail instead of leaking English into the interface", () => {
  assert.throws(
    () => plural(3, "untranslated noun"),
    /Не заданы русские формы склонения/,
  );
});

test("every plural() call in admin screens has a registered Russian noun key", () => {
  const here = dirname(fileURLToPath(import.meta.url));
  const adminDir = join(here, "../src/screens/admin");
  const files = readdirSync(adminDir).filter((name) => name.endsWith(".jsx"));
  const missing = [];

  for (const file of files) {
    const source = readFileSync(join(adminDir, file), "utf8");
    const callPattern = /\bplural\(\s*[^,\n]+,\s*["']([^"']+)["']/g;
    for (const match of source.matchAll(callPattern)) {
      if (!pluralNounKeys.includes(match[1])) {
        missing.push(`${file}: ${match[1]}`);
      }
    }
  }

  assert.deepEqual(missing, []);
});
