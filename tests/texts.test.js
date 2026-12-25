// The three languages must be complete and follow the writing rules.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = name => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url), "utf8"));
const flat = (node, path = "") => typeof node === "string" ? [[path, node]]
  : Object.entries(node).flatMap(([key, value]) => flat(value, `${path}.${key}`));
const texts = Object.fromEntries(["en", "fr", "ar"].map(l => [l, Object.fromEntries(flat(read(l)))]));

test("the same keys and the same values to fill in the three files", () => {
  const holes = text => (text.match(/\{\w+\}/g) ?? []).sort().join();
  for (const l of ["fr", "ar"]) {
    assert.deepEqual(Object.keys(texts[l]).sort(), Object.keys(texts.en).sort());
    for (const key in texts.en) assert.equal(holes(texts[l][key]), holes(texts.en[key]), `${l}${key}`);
  }
});
test("no empty text", () => {
  for (const l in texts) for (const key in texts[l]) assert.ok(texts[l][key].trim(), l + key);
});
test("French: a non-breaking space before ? ! : ; and inside « »", () => {
  for (const [key, text] of Object.entries(texts.fr)) assert.doesNotMatch(text, /[^\u00a0][?!:;»]|«[^\u00a0]/, key + " " + text);
});
test("Arabic: digits 0 to 9, Arabic punctuation, no letter lengthening except after ل", () => {
  for (const [key, text] of Object.entries(texts.ar)) {
    assert.doesNotMatch(text, /[٠-٩۰-۹]|[?;,]/, key);
    assert.doesNotMatch(text.replaceAll("لـ ", ""), /ـ/, key);
  }
});
