import { test } from "node:test";
import assert from "node:assert/strict";
import { internalNotificationRecipients, staffAlertRecipients, websiteWritesAllowed } from "../lib/website-write-guard.ts";
import { visibleTradeCategories } from "../lib/trade-categories.ts";

test("non-production internal emails go only to the preview test recipients", () => {
  process.env.CONTACT_TO_EMAIL = "staff@fpx.nz";
  process.env.FPX_WEBSITE_TEST_RECIPIENTS = "qa@example.test, buyer@example.test";
  delete process.env.VERCEL_ENV;
  assert.deepEqual(internalNotificationRecipients(), ["qa@example.test", "buyer@example.test"]);
  process.env.VERCEL_ENV = "preview";
  assert.deepEqual(internalNotificationRecipients(), ["qa@example.test", "buyer@example.test"]);
  assert.equal(internalNotificationRecipients().includes("staff@fpx.nz"), false);
});

test("production internal emails keep the staff inbox", () => {
  process.env.VERCEL_ENV = "production";
  process.env.CONTACT_TO_EMAIL = "staff@fpx.nz";
  process.env.FPX_WEBSITE_TEST_RECIPIENTS = "qa@example.test";
  assert.deepEqual(internalNotificationRecipients(), ["staff@fpx.nz"]);
  assert.deepEqual(staffAlertRecipients(), ["staff@fpx.nz", "support@fpx.nz"]);
});

test("production staff alerts include support and dedupe it", () => {
  process.env.VERCEL_ENV = "production";
  delete process.env.CONTACT_TO_EMAIL;
  assert.deepEqual(staffAlertRecipients(), ["support@fpx.nz"]);
  process.env.CONTACT_TO_EMAIL = "support@fpx.nz";
  assert.deepEqual(staffAlertRecipients(), ["support@fpx.nz"]);
});

test("preview writes stay closed unless the submitter is an allowed test recipient", () => {
  process.env.VERCEL_ENV = "preview";
  process.env.FPX_WEBSITE_PREVIEW_LIVE = "true";
  process.env.FPX_WEBSITE_TEST_RECIPIENTS = "qa@example.test";
  assert.equal(websiteWritesAllowed("qa@example.test"), true);
  assert.equal(websiteWritesAllowed("staff@fpx.nz"), false);
});

test("wood processor category visibility matches live Softr", () => {
  assert.equal(visibleTradeCategories([]).length, 0);
  assert.deepEqual(visibleTradeCategories(["Wood Processor"]).map((item) => item.name), ["Manufacturing Grades"]);
  assert.equal(visibleTradeCategories(["Merchant"]).length, 20);
  assert.equal(visibleTradeCategories(["Merchant"]).some((item) => item.name === "Manufacturing Grades"), false);
  assert.equal(visibleTradeCategories(["Wood Processor", "Merchant"]).length, 21);
});
