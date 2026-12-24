import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { chromium } from "playwright-core";

const chromePath = "/home/ubuntu/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome";
const port = 3040;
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

async function openSpec(page) {
  await page.goto(base + "/?request=1", { waitUntil: "networkidle" });
  await page.evaluate(() => localStorage.removeItem("fpx-make-a-request"));
  await page.reload({ waitUntil: "networkidle" });
  await page.click("#open-spec-card");
  await page.waitForSelector("#mar-add-profile");
}

async function fillDelivery(page) {
  await page.fill("#mar-location", "Hamilton");
  await page.fill("#mar-first", "Test");
  await page.fill("#mar-last", "Buyer");
  await page.fill("#mar-business", "Test Timber Co");
  await page.fill("#mar-email", "buyer@example.test");
}

test("Add profile stays hidden, resets, restores on Edit, and reaches the receipt", async (t) => {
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

    await openSpec(page);
    assert.equal(await page.locator("#mar-add-profile").isChecked(), false);
    assert.equal(await page.locator("#profile-fields").isHidden(), true);
    assert.equal(await page.locator("#mar-profile-type").isVisible(), false);
    assert.equal(await page.locator('label[for="mar-finish"]').innerText(), "Finish");
    assert.equal(await page.getByText("Finish / Profile").count(), 0);
    assert.deepEqual(await page.locator("#mar-finish option").allTextContents(), ["Not sure yet", "Rough sawn", "Gauged / Dressed", "Other"]);
    assert.deepEqual(await page.locator("#mar-profile-type option").allTextContents(), [
      "Select profile type...",
      "D4S / Gauged",
      "Tongue and groove (T&G)",
      "TGV (Tongue, groove & V-joint)",
      "Bevel-back weatherboard",
      "Rusticated weatherboard",
      "Shiplap",
      "Decking (ribbed)",
      "Decking (smooth)",
      "Batten / bevelled",
      "Fencing / picket",
      "Other (describe)",
    ]);

    await page.fill("#mar-width", "150");
    await page.fill("#mar-thickness", "25");
    await page.check("#mar-add-profile");
    assert.equal(await page.locator("#profile-fields").isVisible(), true);
    await page.selectOption("#mar-profile-type", "Tongue and groove (T&G)");
    await page.fill("#mar-finished-width", "135");
    await page.fill("#mar-finished-thickness", "19");
    await page.uncheck("#mar-add-profile");
    assert.equal(await page.locator("#profile-fields").isHidden(), true);
    assert.equal(await page.locator("#mar-profile-type").inputValue(), "");
    assert.equal(await page.locator("#mar-finished-width").inputValue(), "");
    assert.equal(await page.locator("#mar-finished-thickness").inputValue(), "");
    await page.click("#add-spec");
    const leakedCard = await page.locator(".request-item").innerText();
    assert.match(leakedCard, /150x25/);
    assert.equal(leakedCard.includes("Tongue and groove"), false);
    assert.equal(leakedCard.includes("finished"), false);
    assert.equal(leakedCard.includes("135"), false);
    assert.equal(/\b19\b/.test(leakedCard), false);

    await page.click("#mar-next");
    await page.waitForSelector("#mar-location");
    await fillDelivery(page);
    const leakRequest = page.waitForRequest((request) => request.url().includes("/api/timber-request") && request.method() === "POST");
    await page.click('#request-list-form button[type="submit"]');
    const leakPayload = JSON.parse((await leakRequest).postData() || "{}");
    const leakText = JSON.stringify(leakPayload);
    assert.equal(leakText.includes("Tongue and groove"), false);
    assert.equal(leakText.includes("finished 135x19"), false);
    assert.equal(leakPayload.lines[0].addProfile, false);
    assert.equal(leakPayload.lines[0].profileType, "");
    assert.equal(leakPayload.lines[0].finishedWidth, "");
    assert.equal(leakPayload.lines[0].finishedThickness, "");
    assert.equal(leakPayload.lines[0].profileLabel, "");
    await page.waitForSelector(".request-success");
    const leakReceipt = await page.locator(".request-success").innerText();
    assert.equal(leakReceipt.includes("Tongue and groove"), false);
    assert.equal(leakReceipt.includes("finished"), false);
    assert.equal(leakReceipt.includes("135"), false);

    await openSpec(page);
    await page.fill("#mar-width", "150");
    await page.fill("#mar-thickness", "25");
    await page.check("#mar-add-profile");
    await page.selectOption("#mar-profile-type", "Other (describe)");
    assert.equal(await page.locator("#mar-profile-describe").isVisible(), true);
    await page.fill("#mar-profile-describe", "Custom half-lap");
    await page.click("#add-spec");
    assert.match(await page.locator(".request-item").innerText(), /Custom half-lap/);

    await openSpec(page);
    await page.fill("#mar-width", "150");
    await page.fill("#mar-thickness", "25");
    await page.selectOption("#mar-treatment", "Treated");
    await page.selectOption("#mar-treatment-type", "H3.2");
    await page.selectOption("#mar-preservative", "CCA");
    await page.check("#mar-add-profile");
    await page.selectOption("#mar-profile-type", "Tongue and groove (T&G)");
    await page.fill("#mar-finished-width", "135");
    await page.fill("#mar-finished-thickness", "19");
    await page.selectOption("#mar-finish", "Rough sawn");
    await page.selectOption("#mar-dryness", "Kiln dried");
    await page.click("#mar-next");
    await page.waitForSelector("#mar-location");
    await page.click('[data-step="products"]');
    const savedCard = await page.locator(".request-item").innerText();
    assert.match(savedCard, /Tongue and groove \(T&G\) \(finished 135x19 mm\)/);
    assert.match(savedCard, /H3\.2 CCA/);
    assert.match(savedCard, /Rough sawn/);
    assert.match(savedCard, /Kiln dried/);
    assert.equal(savedCard.includes("Finish / Profile"), false);

    await page.click(".request-edit");
    await page.waitForSelector("#mar-add-profile");
    assert.equal(await page.locator("#mar-add-profile").isChecked(), true);
    assert.equal(await page.locator("#mar-profile-type").inputValue(), "Tongue and groove (T&G)");
    assert.equal(await page.locator("#mar-finished-width").inputValue(), "135");
    assert.equal(await page.locator("#mar-finished-thickness").inputValue(), "19");
    assert.equal(await page.locator("#mar-treatment").inputValue(), "Treated");
    assert.equal(await page.locator("#mar-treatment-type").inputValue(), "H3.2");
    assert.equal(await page.locator("#mar-preservative").inputValue(), "CCA");
    assert.equal(await page.locator("#mar-finish").inputValue(), "Rough sawn");
    assert.equal(await page.locator("#mar-dryness").inputValue(), "Kiln dried");

    await page.click("#mar-next");
    await page.waitForSelector("#mar-location");
    await fillDelivery(page);
    const profileRequest = page.waitForRequest((request) => request.url().includes("/api/timber-request") && request.method() === "POST");
    await page.click('#request-list-form button[type="submit"]');
    const profilePayload = JSON.parse((await profileRequest).postData() || "{}");
    assert.equal(profilePayload.lines[0].profileLabel, "Tongue and groove (T&G) (finished 135x19 mm)");
    assert.equal(profilePayload.lines[0].treatment, "H3.2 CCA");
    assert.equal(profilePayload.lines[0].finish, "Rough sawn");
    assert.equal(profilePayload.lines[0].dryness, "Kiln dried");
    assert.equal(JSON.stringify(profilePayload).includes("Finish / Profile"), false);
    await page.waitForSelector(".request-success");
    const receipt = await page.locator(".request-success").innerText();
    assert.match(receipt, /Tongue and groove \(T&G\)/);
    assert.match(receipt, /finished 135x19 mm/);
    assert.match(receipt, /H3\.2 CCA/);
    assert.match(receipt, /Rough sawn/);
    assert.match(receipt, /Kiln dried/);
  } finally {
    await browser.close();
    server.kill("SIGTERM");
  }
});
