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
    const radioBox = await page.locator('input[name="supplyRoute"][value="Export"]').evaluate((el) => {
      const style = getComputedStyle(el);
      const rect = el.getBoundingClientRect();
      return { width: Math.round(rect.width), height: Math.round(rect.height), border: style.borderColor, padding: style.padding };
    });
    assert.equal(radioBox.width, radioBox.height);
    assert.equal(radioBox.width, 20);
    assert.match(String(radioBox.border), /20,\s*83,\s*45|#14532d/i);
    const badgeBox = await page.locator(".trade-num").nth(5).evaluate((el) => {
      const rect = el.getBoundingClientRect();
      return { width: Math.round(rect.width), height: Math.round(rect.height) };
    });
    assert.equal(badgeBox.width, badgeBox.height);
    assert.equal(badgeBox.width, 36);

    await page.fill('input[name="port"]', "Shanghai, China");
    await page.check('input[name="supplyRoute"][value="New Zealand delivery"]');
    assert.equal(await page.locator("[data-port-field]").isHidden(), true);
    assert.equal(await page.locator('input[name="port"]').inputValue(), "");
    assert.equal(await page.locator("[data-domestic-fields]").isVisible(), true);
    await page.check('input[name="forklift"][value="No"]');
    assert.equal(await page.locator('[data-truck-option="Truck and Trailer"]').isHidden(), true);
    assert.equal(await page.locator('[data-truck-option="Truck (rigid)"]').isHidden(), true);
    assert.equal(await page.locator('[data-truck-option="HIAB"]').isVisible(), true);
    assert.equal(await page.locator('[data-truck-option="Collection"]').isVisible(), true);
    assert.equal(await page.locator('input[name="truckAccess"][value="HIAB"]').isChecked(), true);
    assert.match(await page.locator('[data-truck-option="HIAB"]').innerText(), /HIAB delivery/);
    assert.equal(await page.locator("[data-no-forklift-note]").isVisible(), true);

    await page.check('input[name="supplyRoute"][value="Both"]');
    assert.equal(await page.locator("[data-domestic-fields]").isVisible(), true);
    assert.equal(await page.locator("[data-port-field]").isVisible(), true);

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

    const drawer = await browser.newPage({ viewport: { width: 375, height: 812 } });
    await drawer.goto(base + "/?request=1", { waitUntil: "domcontentloaded" });
    await drawer.getByRole("button", { name: "Necessary only" }).click().catch(() => {});
    await drawer.evaluate(() => localStorage.removeItem("fpx-make-a-request"));
    await drawer.reload({ waitUntil: "domcontentloaded" });
    await drawer.getByRole("button", { name: "Necessary only" }).click().catch(() => {});
    await drawer.click("#open-spec-card");
    await drawer.fill("#mar-width", "100");
    await drawer.fill("#mar-thickness", "50");
    await drawer.click("#add-spec");
    await drawer.click("#mar-next");
    await drawer.fill("#mar-location", "Hamilton");
    await drawer.fill("#mar-first", "Test");
    await drawer.fill("#mar-last", "Buyer");
    await drawer.fill("#mar-business", "Test Timber Co");
    await drawer.fill("#mar-email", "buyer@example.test");
    await drawer.click("#request-list-form button[type=submit]");
    await drawer.waitForSelector("#request-signup-host input[name=supplyRoute]");
    const host = drawer.locator("#request-signup-host");
    await host.locator('input[name="forklift"][value="Yes"]').check();
    await host.locator('input[name="truckAccess"][value="Truck and Trailer"]').check();
    await host.locator('input[name="supplyRoute"][value="Export"]').check();
    assert.equal(await host.locator("[data-domestic-fields]").isHidden(), true);
    assert.equal(await host.locator('input[name="forklift"]:checked').count(), 0);
    assert.equal(await host.locator('input[name="truckAccess"]:checked').count(), 0);
    await host.locator('input[name="port"]').fill("Suva, Fiji");
    await host.locator('input[name="supplyRoute"][value="New Zealand delivery"]').check();
    assert.equal(await host.locator("[data-port-field]").isHidden(), true);
    assert.equal(await host.locator('input[name="port"]').inputValue(), "");
    assert.equal(await host.locator("[data-domestic-fields]").isVisible(), true);
    await host.locator('input[name="forklift"][value="No"]').check();
    assert.equal(await host.locator('input[name="truckAccess"][value="HIAB"]').isChecked(), true);
    assert.equal(await host.locator('[data-truck-option="Collection"]').isVisible(), true);
    assert.equal(await host.locator('[data-truck-option="Truck and Trailer"]').isHidden(), true);
  } finally {
    await browser.close();
    server.kill("SIGTERM");
  }
});
