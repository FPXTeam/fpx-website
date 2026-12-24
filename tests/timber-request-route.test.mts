import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { POST, buildBuyerConfirmation } from "../app/api/timber-request/route.ts";

const realFetch = globalThis.fetch;
let calls: Array<{ url: string; body: Record<string, unknown> }> = [];

beforeEach(() => {
  calls = [];
  process.env.RESEND_API_KEY = "test-key-not-real";
  process.env.RESEND_FROM_EMAIL = "website@example.test";
  process.env.CONTACT_TO_EMAIL = "fpx-inbox@example.test";
  process.env.AIRTABLE_TOKEN = "test-airtable-token";
  delete process.env.VERCEL_ENV;
  delete process.env.FPX_WEBSITE_PREVIEW_LIVE;
  delete process.env.FPX_WEBSITE_TEST_RECIPIENTS;
  globalThis.fetch = (async (input: unknown, init?: { body?: unknown }) => {
    const url = String(input);
    const call = { url, body: JSON.parse(String(init?.body || "{}")) };
    calls.push(call);
    if (url.startsWith("https://api.airtable.com/")) {
      return new Response(JSON.stringify({ id: "recTEST12AB34", fields: {} }), { status: 200 });
    }
    if (url.startsWith("https://api.resend.com/")) {
      return new Response(JSON.stringify({ id: "mock" }), { status: 200 });
    }
    throw new Error("Unexpected network call in test: " + url);
  }) as typeof fetch;
});

afterEach(() => {
  globalThis.fetch = realFetch;
});

const validBody = {
  firstName: "Test",
  lastName: "Buyer",
  name: "Test Buyer",
  business: "Test Timber Co",
  email: "buyer@example.test",
  phone: "021 000 0000",
  lines: [
    { productId: "recPRODUCT1", name: "Structural", profile: "90x45", grade: "SG8", treatment: "H1.2", length: "4.8 m", quantity: 10, unit: "Packets" },
  ],
  supplyRoute: "New Zealand delivery",
  location: "Hamilton",
  truckAccess: "Truck and trailer",
  forklift: "Yes",
  notes: "Please quote delivered.",
};

function post(body: unknown) {
  return POST(new Request("http://localhost/api/timber-request", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }));
}

test("preview dry run validates and writes nothing", async () => {
  const res = await post(validBody);
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), {
    ok: true,
    reference: "REQ-PREVIEW",
    requestRecordId: "",
    dryRun: true,
    buyerConfirmationSent: false,
    airtableWriteOk: false,
  });
  assert.equal(calls.length, 0);
});

test("production writes the enquiry and sends both emails", async () => {
  process.env.VERCEL_ENV = "production";
  const res = await post({ ...validBody, lines: [{ ...validBody.lines[0], quantity: 1, unit: "Packets" }] });
  assert.equal(res.status, 200);
  const json = await res.json();
  assert.equal(json.ok, true);
  assert.equal(json.dryRun, false);
  assert.match(json.reference, /^REQ-[A-Z0-9]{6}$/);
  assert.equal(json.requestRecordId, "recTEST12AB34");
  assert.equal(json.buyerConfirmationSent, true);
  assert.equal(json.airtableWriteOk, true);
  assert.ok(calls.some((call) => call.url.includes("Enquiries")));
  assert.equal(calls.filter((call) => call.url.startsWith("https://api.resend.com/")).length, 2);
  const emails = calls.filter((call) => call.url.startsWith("https://api.resend.com/"));
  assert.ok(String(emails[0].body.text).includes("Structural | 90x45 | SG8 | H1.2 | 4.8 m | 1 Packet"));
  assert.ok(String(emails[1].body.text).includes("Structural | 90x45 | SG8 | H1.2 | 4.8 m | 1 Packet"));
});

test("validation rejects incomplete payloads without network calls", async () => {
  const cases: Array<[unknown, string]> = [
    [{ ...validBody, firstName: "", lastName: "", name: "" }, "Please complete your name and email."],
    [{ ...validBody, business: "" }, "Please add your business name."],
    [{ ...validBody, email: "not-an-email" }, "Please enter a valid email address."],
    [{ ...validBody, lines: [], items: [] }, "Add at least one product to the request list."],
  ];
  for (const [body, error] of cases) {
    const res = await post(body);
    assert.equal(res.status, 400);
    assert.equal((await res.json()).error, error);
  }
  assert.equal(calls.length, 0);
});

test("preview live internal email goes to test recipients only", async () => {
  process.env.VERCEL_ENV = "preview";
  process.env.FPX_WEBSITE_PREVIEW_LIVE = "true";
  process.env.FPX_WEBSITE_TEST_RECIPIENTS = "buyer@example.test";
  const res = await post(validBody);
  assert.equal(res.status, 200);
  const emails = calls.filter((call) => call.url.startsWith("https://api.resend.com/"));
  assert.equal(emails.length, 2);
  assert.deepEqual(emails[0].body.to, ["buyer@example.test"]);
  assert.equal(JSON.stringify(emails).includes("fpx-inbox@example.test"), false);
});

test("honeypot returns ok without network calls", async () => {
  const res = await post({ ...validBody, website: "spam" });
  assert.equal(res.status, 200);
  assert.equal(calls.length, 0);
});

test("buildBuyerConfirmation includes the request reference and full spec", () => {
  const text = buildBuyerConfirmation(validBody, validBody.lines, "Test Buyer", "REQ-PREVIEW");
  assert.ok(text.includes("REQ-PREVIEW"));
  assert.ok(text.includes("Structural | 90x45 | SG8 | H1.2 | 4.8 m | 10 Packets"));
  assert.ok(!text.includes("\u2014"));
});

test("buildBuyerConfirmation keeps profile and finish without duplicating placeholders", () => {
  const text = buildBuyerConfirmation(validBody, [{
    name: "150x25",
    profile: "150x25",
    profileLabel: "Shiplap",
    treatment: "Untreated",
    dryness: "Kiln dried",
    finish: "Rough sawn",
    length: "Random lengths",
    quantity: 1,
    unit: "Packets",
  }], "Test Buyer", "REQ-PREVIEW");
  assert.ok(text.includes("150x25 | Shiplap | Untreated | Kiln dried | Rough sawn | Length: not specified | 1 Packet"));
  assert.equal(text.includes("Finish / Profile"), false);
  assert.equal(text.includes("Not sure yet"), false);
});
