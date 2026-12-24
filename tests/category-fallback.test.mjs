// R13 browser tests for the homepage category photo fallback and mobile labels (WEB-11).
// Starts nothing itself: set BASE_URL to a running local server (default http://localhost:3949).
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const BASE = process.env.BASE_URL || "http://localhost:3949";
let chromium;
try {
  chromium = require("/workspace/qa-tools/node_modules/playwright-core").chromium;
} catch { chromium = null; }
let browser;
before(async () => { if (chromium) browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome", headless: true }); });
after(async () => { if (browser) await browser.close(); });

const mobile = { viewport: { width: 375, height: 812 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };

async function openHome(page) {
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  await page.$eval("#home-categories", (el) => el.scrollIntoView());
  await page.evaluate(() => document.querySelectorAll("#home-categories img").forEach((img) => { img.loading = "eager"; }));
  await page.waitForTimeout(1200);
}

test("mobile 375 px: every category label fits inside its card without clipping", { skip: !chromium }, async () => {
  const page = await browser.newPage(mobile);
  await openHome(page);
  const labels = await page.$$eval("a.category-chip", (els) => els.map((a) => {
    const b = a.querySelector("b");
    const range = document.createRange();
    range.selectNodeContents(b);
    const card = a.getBoundingClientRect();
    const lines = [...range.getClientRects()];
    return { label: b.textContent, fits: lines.every((r) => r.left >= card.left - 0.5 && r.right <= card.right + 0.5) && b.scrollWidth <= b.clientWidth + 1 };
  }));
  assert.equal(labels.length, 21);
  assert.deepEqual(labels.filter((l) => !l.fits), []);
  const second = await page.$$eval("a.category-chip", (els) => {
    const b = els[1].querySelector("b");
    const range = document.createRange();
    range.selectNodeContents(b);
    return { label: b.textContent, right: Math.max(...[...range.getClientRects()].map((r) => r.right)) };
  });
  assert.equal(second.label, "Structural (stress graded)");
  assert.ok(second.right <= 375, "Structural label visible at 375 px, right=" + second.right);
  await page.close();
});

test("failed /api/fpx-category-photo falls back to the static /images photo", { skip: !chromium }, async () => {
  const page = await browser.newPage(mobile);
  await page.route("**/api/fpx-category-photos", (route) => route.fulfill({
    status: 200, contentType: "application/json",
    body: JSON.stringify({ configured: true, categories: [
      { category: "Manufacturing Grades", photo: "/api/fpx-category-photo?v=r6b&src=https%3A%2F%2Fv5.airtableusercontent.com%2Fa.jpg" },
      { category: "Structural (Stress Graded)", photo: "/api/fpx-category-photo?v=r6b&src=https%3A%2F%2Fv5.airtableusercontent.com%2Fb.jpg" },
      { category: "Decking", photo: "/api/fpx-category-photo?v=r6b&src=https%3A%2F%2Fv5.airtableusercontent.com%2Fc.jpg" },
    ] }),
  }));
  let photoHits = 0;
  await page.route("**/api/fpx-category-photo?**", (route) => { photoHits += 1; route.fulfill({ status: 404, contentType: "application/json", body: '{"error":"Photo unavailable."}' }); });
  await openHome(page);
  await page.waitForTimeout(800);
  const imgs = await page.$$eval("a.category-chip", (els) => els.map((a) => {
    const img = a.querySelector("img");
    return { cat: a.getAttribute("data-category-photo"), src: img && img.getAttribute("src"), fallback: img && img.getAttribute("data-fallback-src"), nw: img ? img.naturalWidth : -1, complete: img ? img.complete : false };
  }));
  assert.ok(photoHits >= 3, "photo endpoint requested");
  for (const cat of ["Manufacturing Grades", "Structural (Stress Graded)", "Decking"]) {
    const img = imgs.find((i) => i.cat === cat);
    assert.equal(img.src, img.fallback, cat + " reverted to static src");
    assert.ok(img.src.startsWith("/images/"), cat + " static path");
    assert.ok(img.nw > 0, cat + " naturalWidth > 0");
  }
  const broken = imgs.filter((i) => i.complete && i.nw === 0);
  assert.deepEqual(broken, []);
  await page.close();
});

test("redirect to an HTML login page (302) also falls back, with no error loop", { skip: !chromium }, async () => {
  const page = await browser.newPage(mobile);
  await page.route("**/api/fpx-category-photos", (route) => route.fulfill({
    status: 200, contentType: "application/json",
    body: JSON.stringify({ configured: true, categories: [{ category: "Manufacturing Grades", photo: "/api/fpx-category-photo?v=r6b&src=https%3A%2F%2Fv5.airtableusercontent.com%2Fa.jpg" }] }),
  }));
  let fallbackHits = 0;
  page.on("request", (req) => { if (req.url().includes("/images/stock-sawn-timber.webp")) fallbackHits += 1; });
  await page.route("**/api/fpx-category-photo?**", (route) => route.fulfill({ status: 200, contentType: "text/html", body: "<html><body>Login</body></html>" }));
  await openHome(page);
  await page.waitForTimeout(800);
  const img = await page.$eval('a.category-chip[data-category-photo="Manufacturing Grades"] img', (img) => ({ src: img.getAttribute("src"), nw: img.naturalWidth }));
  assert.equal(img.src, "/images/stock-sawn-timber.webp");
  assert.ok(img.nw > 0);
  assert.ok(fallbackHits <= 2, "fallback requested a bounded number of times: " + fallbackHits);
  await page.close();
});

test("category photo list failure keeps the static photos", { skip: !chromium }, async () => {
  const page = await browser.newPage(mobile);
  await page.route("**/api/fpx-category-photos", (route) => route.fulfill({ status: 302, headers: { Location: "/login" } }));
  await openHome(page);
  const imgs = await page.$$eval("#home-categories img", (els) => els.map((img) => ({ src: img.getAttribute("src"), nw: img.naturalWidth })));
  assert.equal(imgs.length, 21);
  assert.deepEqual(imgs.filter((i) => !i.src.startsWith("/images/") || i.nw === 0), []);
  await page.close();
});
