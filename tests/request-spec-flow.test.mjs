import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { chromium } from "playwright-core";

const chromePath = "/home/ubuntu/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome";

const port = 3039;
const base = `http://127.0.0.1:${port}`;

async function waitForServer() {
  for (let i = 0; i < 40; i += 1) {
    try {
      const response = await fetch(base + "/request-list.js");
      if (response.ok) return;
    } catch {
      // Server is still starting.
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error("local server did not start");
}

test("build a spec continue, treatment reset, and no duplicate line", async (t) => {
  if (!existsSync(chromePath)) {
    t.skip("Playwright Chromium is not installed");
    return;
  }
  const server = spawn("npx", ["next", "start", "--port", String(port)], { stdio: "ignore" });
  const browser = await chromium.launch({
    executablePath: chromePath,
    headless: true,
  });
  try {
    await waitForServer();
    const page = await browser.newPage({ viewport: { width: 375, height: 812 } });
    await page.goto(base + "/?request=1", { waitUntil: "networkidle" });
    await page.evaluate(() => localStorage.removeItem("fpx-make-a-request"));
    await page.reload({ waitUntil: "networkidle" });
    await page.click("#open-spec-card");
    await page.fill("#mar-width", "100");
    await page.fill("#mar-thickness", "50");
    await page.selectOption("#mar-treatment", "Untreated");
    assert.equal(await page.locator(".helper").innerText(), "We'll add this spec to your request.");
    await page.click("#mar-next");
    await page.waitForSelector("#mar-location");
    assert.equal(await page.locator("#mar-title").innerText(), "Delivery & contact details");
    await page.click('[data-step="products"]');
    assert.equal(await page.locator(".request-item").count(), 1);
    assert.match(await page.locator(".request-item").innerText(), /100x50 · Untreated · Length: not specified/);
    assert.match(await page.locator(".request-item").innerText(), /Packet/);

    await page.evaluate(() => localStorage.removeItem("fpx-make-a-request"));
    await page.reload({ waitUntil: "networkidle" });
    await page.click("#open-spec-card");
    assert.equal(await page.locator(".helper").innerText(), "Enter a width and thickness to continue.");
    await page.click("#mar-next");
    assert.equal(await page.locator(".helper").innerText(), "Enter a width and thickness to continue.");
    assert.equal(await page.locator("#mar-title").innerText(), "Add products");

    await page.fill("#mar-width", "100");
    await page.fill("#mar-thickness", "50");
    await page.selectOption("#mar-treatment", "Treated");
    await page.selectOption("#mar-treatment-type", "H3.2");
    await page.selectOption("#mar-preservative", "CCA");
    await page.selectOption("#mar-treatment", "Untreated");
    await page.click("#add-spec");
    const card = await page.locator(".request-item").innerText();
    assert.match(card, /Untreated/);
    assert.equal(card.includes("H3.2"), false);
    assert.equal(card.includes("CCA"), false);
    await page.click("#mar-next");
    await page.click('[data-step="products"]');
    assert.equal(await page.locator(".request-item").count(), 1);
  } finally {
    await browser.close();
    server.kill("SIGTERM");
  }
});
