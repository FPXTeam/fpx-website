import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { chromium } from "playwright-core";

const chromePath = "/home/ubuntu/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome";
const port = 3043;
const base = `http://127.0.0.1:${port}`;

async function waitForServer() {
  for (let i = 0; i < 40; i += 1) {
    try {
      const response = await fetch(base + "/trade-account-form.js");
      if (response.ok) return;
    } catch {
      // Server is still starting.
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error("local server did not start");
}

async function openStandalone(page) {
  await page.goto(base + "/open-a-trade-account", { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: "Necessary only" }).click().catch(() => {});
  await page.waitForSelector('input[name="supplyRoute"]');
}

async function fillRequired(page, extras = {}) {
  await page.fill('input[name="firstName"]', "Test");
  await page.fill('input[name="lastName"]', "Buyer");
  await page.fill('input[name="email"]', "buyer@example.test");
  await page.fill('input[name="businessName"]', "Test Timber Co");
  await page.check('input[name="businessType"][value="Timber or building merchant"]');
  await page.check('input[name="categories"][value="Structural / Framing"]');
  if (extras.forklift) await page.check(`input[name="forklift"][value="${extras.forklift}"]`);
  if (extras.truckAccess) await page.check(`input[name="truckAccess"][value="${extras.truckAccess}"]`);
  if (extras.port) await page.fill('input[name="port"]', extras.port);
  await page.check('input[name="agreeTerms"]');
}

test("standalone supply route hides export or domestic fields and export submits dry-run", async (t) => {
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
    await openStandalone(page);

    assert.equal(await page.locator('input[name="supplyRoute"][value="New Zealand delivery"]').isChecked(), true);
    assert.equal(await page.locator("[data-domestic-fields]").isVisible(), true);
    assert.equal(await page.locator("[data-port-field]").isHidden(), true);

    await page.check('input[name="forklift"][value="Yes"]');
    await page.check('input[name="truckAccess"][value="Truck and Trailer"]');
    await page.check('input[name="supplyRoute"][value="Export"]');
    assert.equal(await page.locator("[data-domestic-fields]").isHidden(), true);
    assert.equal(await page.locator('input[name="forklift"]:checked').count(), 0);
    assert.equal(await page.locator('input[name="truckAccess"]:checked').count(), 0);
    assert.equal(await page.locator("[data-port-field]").isVisible(), true);
    assert.match(await page.locator("[data-export-note]").innerText(), /container, shipping and documentation/);
    const radioColor = await page.locator('input[name="supplyRoute"][value="Export"]').evaluate((el) => getComputedStyle(el, ":checked").borderColor || getComputedStyle(el).accentColor);
    assert.match(String(radioColor), /26,\s*92,\s*56|#1a5c38/i);

    await page.check('input[name="supplyRoute"][value="New Zealand delivery"]');
    assert.equal(await page.locator("[data-port-field]").isHidden(), true);
    assert.equal(await page.locator('input[name="port"]').inputValue(), "");
    assert.equal(await page.locator("[data-domestic-fields]").isVisible(), true);
    await page.check('input[name="forklift"][value="No"]');
    assert.equal(await page.locator('[data-truck-option="Truck and Trailer"]').isHidden(), true);
    assert.equal(await page.locator('[data-truck-option="Truck (rigid)"]').isHidden(), true);
    assert.equal(await page.locator('[data-truck-option="Hiab"]').isVisible(), true);
    assert.equal(await page.locator('[data-truck-option="Collection"]').isVisible(), true);
    assert.equal(await page.locator("[data-no-forklift-note]").isVisible(), true);

    await page.check('input[name="supplyRoute"][value="Export"]');
    await fillRequired(page, { port: "Shanghai, China" });
    const exportRequest = page.waitForRequest((request) => request.url().includes("/api/trade-account") && request.method() === "POST");
    await page.click('.trade-form button[type="submit"]');
    const payload = JSON.parse((await exportRequest).postData() || "{}");
    assert.equal(payload.supplyRoute, "Export");
    assert.equal(payload.port, "Shanghai, China");
    assert.equal(payload.forklift, "");
    assert.equal(payload.truckAccess, "");
    assert.equal(payload.domesticUser, "No");
    await page.waitForSelector("text=APP-PREVIEW");
    assert.match(await page.locator("#trade-account-form").innerText(), /Preview: not sent/);
  } finally {
    await browser.close();
    server.kill("SIGTERM");
  }
});
