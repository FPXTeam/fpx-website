import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");

test("homepage category cards use curated local fallbacks", async () => {
  const home = await readFile(resolve(root, "public/george-seamless.html"), "utf8");
  const images = await readFile(resolve(root, "data/product-category-images.ts"), "utf8");
  const stock = await readFile(resolve(root, "lib/fpx-public-stock.ts"), "utf8");
  assert.equal(home.includes("stock-processed-remanufactured.webp"), false);
  assert.equal(home.includes("stock-premium-appearance.webp"), false);
  assert.equal(home.includes("stock-fencing-outdoor.webp"), false);
  assert.equal(home.includes("cca-h3-"), false);
  assert.equal(home.includes("/images/categories/mouldings.webp"), true);
  assert.equal(home.includes("/images/categories/fascia.webp"), true);
  assert.equal(home.includes("/images/categories/weatherboard.webp"), true);
  assert.equal(home.includes("/images/categories/palings.webp"), true);
  assert.equal(home.includes("/images/categories/fencing.webp"), true);
  assert.equal(home.includes("/images/categories/roundwood.webp"), true);
  assert.equal(home.includes("/images/categories/screening.webp"), true);
  assert.equal(home.includes("/images/product-groups/dunnage/dunnage-stamped-stack.png"), true);
  assert.equal(images.includes("categoryFallbackPhoto"), true);
  assert.equal(stock.includes('if (/pencil round|dressed/.test(hay)) return "Mouldings";'), false);
  assert.equal(stock.includes("attRnGCMnkllziJyg"), true);
  assert.equal(stock.includes("attpTnyVqdmvgHSYB"), true);
  assert.equal(stock.includes("CATEGORY_CARD_MIN = 400"), true);
});
