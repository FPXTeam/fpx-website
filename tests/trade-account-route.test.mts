import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { POST } from "../app/api/trade-account/route.ts";
import { TERMS_FIELD, businessRecordFields, peopleRecordFields } from "../lib/trade-account-fields.ts";

const realFetch = globalThis.fetch;
let calls: Array<{ url: string; method: string; body: Record<string, unknown> }> = [];
let peopleLookup: Array<{ id: string }> = [];

beforeEach(() => {
  calls = [];
  peopleLookup = [];
  process.env.RESEND_API_KEY = "test-key-not-real";
  process.env.RESEND_FROM_EMAIL = "website@example.test";
  process.env.CONTACT_TO_EMAIL = "fpx-inbox@example.test";
  process.env.AIRTABLE_TOKEN = "test-airtable-token";
  delete process.env.VERCEL_ENV;
  delete process.env.FPX_WEBSITE_PREVIEW_LIVE;
  delete process.env.FPX_WEBSITE_TEST_RECIPIENTS;
  globalThis.fetch = (async (input: unknown, init?: { method?: string; body?: unknown }) => {
    const url = String(input);
    const method = init?.method || "GET";
    const body = init?.body ? JSON.parse(String(init.body)) : {};
    calls.push({ url, method, body });
    if (url.includes("/People?") || url.includes("/People%3F") || (url.includes("People") && method === "GET")) {
      return new Response(JSON.stringify({ records: peopleLookup }), { status: 200 });
    }
    if (url.startsWith("https://api.airtable.com/")) {
      return new Response(JSON.stringify({ id: "recNEWPERSON01", fields: {} }), { status: 200 });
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
  email: "buyer@example.test",
  phone: "+64 21 000 0000",
  businessName: "Test Timber Co",
  companyWebsite: "https://example.test",
  businessAddress: "Hamilton",
  businessType: "Merchant",
  categories: ["Structural (Stress Graded)", "Decking"],
  categoryIds: ["recBZUeJBcYJVJd4d", "recR0Rtm3bul50Clo"],
  supplyRoute: "New Zealand delivery",
  forklift: "Yes",
  truckAccess: "Truck and trailer",
  notes: "We buy framing each month.",
  agreeTerms: true,
  agreeMarketing: false,
  requestReference: "REQ-PREVIEW",
  requestRecordId: "",
};

function post(body: unknown) {
  return POST(new Request("http://localhost/api/trade-account", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-forwarded-for": "203.0.113." + Math.floor(Math.random() * 200) },
    body: JSON.stringify(body),
  }));
}

test("preview dry run accepts the full six-section payload and writes nothing", async () => {
  const res = await post(validBody);
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true, reference: "APP-PREVIEW", dryRun: true, businessCreated: false, personCreated: false });
  assert.equal(calls.length, 0);
});

test("preview live staff email goes to test recipients only", async () => {
  process.env.VERCEL_ENV = "preview";
  process.env.FPX_WEBSITE_PREVIEW_LIVE = "true";
  process.env.FPX_WEBSITE_TEST_RECIPIENTS = "buyer@example.test";
  const res = await post(validBody);
  assert.equal(res.status, 200);
  const emails = calls.filter((call) => call.url.startsWith("https://api.resend.com/"));
  const staff = emails.find((call) => String(call.body.subject).includes("website trade account"));
  assert.ok(staff);
  assert.deepEqual(staff.body.to, ["buyer@example.test"]);
  assert.equal(JSON.stringify(emails).includes("fpx-inbox@example.test"), false);
});

test("validation rejects a missing terms agreement", async () => {
  const res = await post({ ...validBody, agreeTerms: false });
  assert.equal(res.status, 400);
  assert.equal(calls.length, 0);
});

test("production duplicate email creates nothing and returns the same success", async () => {
  process.env.VERCEL_ENV = "production";
  peopleLookup = [{ id: "recEXISTING" }];
  const res = await post(validBody);
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true, reference: "APP-RECEIVED", dryRun: false, businessCreated: false, personCreated: false });
  assert.equal(calls.filter((call) => call.method === "POST").length, 0);
});

test("production creates business and person records", async () => {
  process.env.VERCEL_ENV = "production";
  const res = await post(validBody);
  assert.equal(res.status, 200);
  const created = await res.json();
  assert.equal(created.reference, "APP-RECEIVED");
  assert.equal(created.businessCreated, true);
  assert.equal(created.personCreated, true);
  const business = calls.find((call) => call.url.includes("Businesses") && call.method === "POST");
  const person = calls.find((call) => call.url.includes("People") && call.method === "POST");
  assert.ok(business);
  assert.ok(person);
  const businessFields = business.body.fields as Record<string, unknown>;
  const personFields = person.body.fields as Record<string, unknown>;
  assert.equal(businessFields["Business Name"], "Test Timber Co");
  assert.equal(businessFields.Name, undefined);
  assert.equal(businessFields.Roles, undefined);
  assert.equal(businessFields.Address, undefined);
  assert.deepEqual(personFields.Businesses, ["recNEWPERSON01"]);
  assert.equal(personFields.Business, undefined);
  assert.deepEqual(personFields["User Role"], ["Buyer"]);
  assert.equal(personFields.Roles, undefined);
  assert.equal(personFields[TERMS_FIELD], true);
  assert.equal(TERMS_FIELD.endsWith(" "), true);
  assert.equal(personFields["Agree to FPX T's and C's"], undefined);
  assert.equal(personFields["Forklift on site? (sign up)"], "Yes");
  assert.equal(personFields["Truck access (sign up)"], "Truck and trailer");
  assert.deepEqual(personFields["Favorites (Categories)"], ["recBZUeJBcYJVJd4d", "recR0Rtm3bul50Clo"]);
  assert.deepEqual(businessFields["Business User Role"], ["Buyer"]);
  assert.equal(personFields["Domestic user?"], "Yes");
  assert.equal(personFields["Port of Discharge"], undefined);
  assert.equal(personFields["Business Address Text (Sign Up)"], "Hamilton");
  assert.equal(calls.filter((call) => call.url.startsWith("https://api.resend.com/")).length, 2);
});

test("live field builders use the verified Airtable names", () => {
  const business = businessRecordFields(validBody);
  const person = peopleRecordFields(validBody, "recBIZ", "notes");
  assert.equal(business["Business Name"], "Test Timber Co");
  assert.deepEqual(business["Business User Role"], ["Buyer"]);
  assert.equal("Name" in business, false);
  assert.equal("Roles" in business, false);
  assert.equal("Address" in business, false);
  assert.deepEqual(person.Businesses, ["recBIZ"]);
  assert.deepEqual(person["User Role"], ["Buyer"]);
  assert.equal(person[TERMS_FIELD], true);
  assert.equal(Object.keys(person).includes("Agree to FPX T's and C's / Policy "), true);
  assert.equal(person["Forklift on site? (sign up)"], "Yes");
  assert.equal(person["Truck access (sign up)"], "Truck and trailer");
  assert.deepEqual(person["Favorites (Categories)"], ["recBZUeJBcYJVJd4d", "recR0Rtm3bul50Clo"]);
  assert.equal(person["Domestic user?"], "Yes");
});

test("export applications omit forklift and truck and keep the port", async () => {
  const exportBody = {
    ...validBody,
    supplyRoute: "Export",
    forklift: "Yes",
    truckAccess: "Truck and trailer",
    port: "Shanghai, China",
    domesticUser: "No",
  };
  const preview = await post(exportBody);
  assert.equal(preview.status, 200);
  assert.deepEqual(await preview.json(), { ok: true, reference: "APP-PREVIEW", dryRun: true, businessCreated: false, personCreated: false });

  process.env.VERCEL_ENV = "production";
  const res = await post(exportBody);
  assert.equal(res.status, 200);
  const person = calls.find((call) => call.url.includes("People") && call.method === "POST");
  assert.ok(person);
  const personFields = person.body.fields as Record<string, unknown>;
  assert.equal(personFields["Domestic user?"], "No");
  assert.equal(personFields["Port of Discharge"], "Shanghai, China");
  assert.equal(personFields["Forklift on site? (sign up)"], undefined);
  assert.equal(personFields["Truck access (sign up)"], undefined);
});

test("export validation does not require forklift or truck", async () => {
  const res = await post({
    ...validBody,
    supplyRoute: "Export",
    forklift: "",
    truckAccess: "",
    port: "Suva, Fiji",
  });
  assert.equal(res.status, 200);
});

test("domestic validation requires forklift and truck access", async () => {
  const missingForklift = await post({ ...validBody, forklift: "" });
  assert.equal(missingForklift.status, 400);
  const missingTruck = await post({ ...validBody, truckAccess: "" });
  assert.equal(missingTruck.status, 400);
  const noForkliftTruck = await post({ ...validBody, forklift: "No", truckAccess: "Truck and trailer" });
  assert.equal(noForkliftTruck.status, 400);
});
