import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { POST } from "../app/api/trade-account/route.ts";
import { TERMS_FIELD, businessRecordFields, mappedBusinessCategory, peopleRecordFields } from "../lib/trade-account-fields.ts";
import { PEOPLE_FIELD } from "../lib/people-classification.ts";
import { NOTES_FIELD } from "../lib/trade-account-existing.ts";

const realFetch = globalThis.fetch;
let calls: Array<{ url: string; method: string; body: Record<string, unknown> }> = [];
let people: Array<{ id: string; fields: Record<string, unknown> }> = [];
let businesses: Array<{ id: string; fields: Record<string, unknown> }> = [];
let notes: Array<{ id: string; fields: Record<string, unknown> }> = [];
let failLookup = false;
let failPatch = false;
let failNotes = false;
let failOptionalPatch = false;
let dropSignup = false;
let nextId = 1;

const TRUCK_CHOICES = new Set(["Truck and Trailer", "Truck and trailer", "Truck", "Hiab", "Collection"]);
const PORT_CHOICES = new Set(["London Gateway"]);
const FORKLIFT_CHOICES = new Set(["Yes", "No"]);

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status });
}

function recordId(prefix: string) {
  const id = `${prefix}${String(nextId).padStart(8, "0")}`;
  nextId += 1;
  return id;
}

function pathInfo(url: string) {
  const parsed = new URL(url);
  const parts = parsed.pathname.split("/").filter(Boolean);
  return { table: decodeURIComponent(parts[2] || ""), id: parts[3] ? decodeURIComponent(parts[3]) : "", search: parsed.searchParams };
}

beforeEach(() => {
  calls = [];
  people = [];
  businesses = [];
  notes = [];
  failLookup = false;
  failPatch = false;
  failNotes = false;
  failOptionalPatch = false;
  dropSignup = false;
  nextId = 1;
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
    if (url.startsWith("https://api.resend.com/")) return json({ id: "mock" });
    if (!url.startsWith("https://api.airtable.com/")) throw new Error("Unexpected network call in test: " + url);

    const { table, id, search } = pathInfo(url);
    if (method === "GET" && !id) {
      if (failLookup) return json({ error: { message: "lookup failed" } }, 500);
      if (table === "People") return json({ records: people });
      if (table === "Notes") {
        const formula = search.get("filterByFormula") || "";
        const idMatch = formula.match(/FIND\('([^']+)', ARRAYJOIN\(\{Person\}&''\)\)/);
        if (idMatch) {
          // Airtable ARRAYJOIN on a link returns the linked record primary field (People Email), not the record ID.
          const needle = idMatch[1];
          return json({
            records: notes.filter((note) => {
              const personIds = Array.isArray(note.fields[NOTES_FIELD.person]) ? note.fields[NOTES_FIELD.person] as string[] : [];
              return personIds.some((personId) => {
                const person = people.find((record) => record.id === personId);
                return String(person?.fields.Email || "").includes(needle);
              });
            }),
          });
        }
        return json({ records: notes });
      }
      return json({ records: [] });
    }
    if (method === "GET" && id) {
      const collection = table === "People" ? people : table === "Businesses" ? businesses : notes;
      const found = collection.find((record) => record.id === id);
      return found ? json(found) : json({ error: { message: "not found" } }, 404);
    }
    if (method === "POST" && table === "Businesses") {
      if (failPatch && people.length === 0 && calls.filter((call) => call.method === "POST" && call.url.includes("Businesses")).length > 0) {
        // handled below by dedicated failure tests
      }
      const created = { id: recordId("recBIZ"), fields: { ...(body.fields as Record<string, unknown>) } };
      businesses.push(created);
      return json(created);
    }
    if (method === "POST" && table === "People") {
      const fields = { ...(body.fields as Record<string, unknown>) };
      if (dropSignup) delete fields["Request To Sign Up"];
      const created = { id: recordId("recPER"), fields };
      people.push(created);
      return json(created);
    }
    if (method === "POST" && table === "Notes") {
      if (failNotes) return json({ error: { message: "note failed" } }, 422);
      const created = { id: recordId("recNOTE"), fields: { ...(body.fields as Record<string, unknown>) } };
      notes.push(created);
      const personIds = Array.isArray(created.fields[NOTES_FIELD.person]) ? created.fields[NOTES_FIELD.person] as string[] : [];
      for (const personId of personIds) {
        const person = people.find((record) => record.id === personId);
        if (!person) continue;
        const linked = Array.isArray(person.fields.Notes) ? person.fields.Notes as string[] : [];
        person.fields.Notes = [...linked, created.id];
        person.fields[PEOPLE_FIELD.notes.id] = person.fields.Notes;
      }
      return json(created);
    }
    if (method === "PATCH" && table === "People") {
      const fields = (body.fields || {}) as Record<string, unknown>;
      if (failPatch && (fields[PEOPLE_FIELD.requestToSignUp.id] === true || fields["Request To Sign Up"] === true)) {
        return json({ error: { message: "patch failed" } }, 422);
      }
      const truck = fields[PEOPLE_FIELD.truck.id] ?? fields["Truck access (sign up)"];
      const port = fields[PEOPLE_FIELD.port.id] ?? fields["Port of Discharge"];
      const forklift = fields[PEOPLE_FIELD.forklift.id] ?? fields["Forklift on site? (sign up)"];
      if (failOptionalPatch && (truck !== undefined || port !== undefined || forklift !== undefined)) {
        return json({ error: { message: "optional field rejected" } }, 422);
      }
      if (truck !== undefined && (!Array.isArray(truck) || truck.some((value) => !TRUCK_CHOICES.has(String(value))))) {
        return json({ error: { message: "Cannot parse truck access" } }, 422);
      }
      if (port !== undefined && (!Array.isArray(port) || port.some((value) => !PORT_CHOICES.has(String(value))))) {
        return json({ error: { message: "Cannot parse port" } }, 422);
      }
      if (forklift !== undefined && !FORKLIFT_CHOICES.has(String(forklift))) {
        return json({ error: { message: "Cannot parse forklift" } }, 422);
      }
      const found = people.find((record) => record.id === id);
      if (!found) return json({ error: { message: "not found" } }, 404);
      Object.assign(found.fields, fields);
      if (dropSignup) {
        delete found.fields["Request To Sign Up"];
        delete found.fields[PEOPLE_FIELD.requestToSignUp.id];
      } else if (found.fields[PEOPLE_FIELD.requestToSignUp.id] === true || found.fields["Request To Sign Up"] === true) {
        found.fields["Request To Sign Up"] = true;
        found.fields["FPX Status"] = found.fields["FPX Admin Approved"] ? found.fields["FPX Status"] : "Pending Approval";
      }
      return json(found);
    }
    throw new Error("Unexpected Airtable call in test: " + method + " " + url);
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

function leadRecord(overrides: Record<string, unknown> = {}) {
  return {
    id: "recLEAD0001",
    fields: {
      Email: "buyer@example.test",
      "Lead Status": "New Lead",
      "FPX Status": "InActive",
      "First Name": "Existing",
      "Last Name": "Lead",
      "Notes (onboarding)": "Original CRM note",
      ...overrides,
    },
  };
}

function writes() {
  return calls.filter((call) => call.method === "POST" || call.method === "PATCH");
}

function emails() {
  return calls.filter((call) => call.url.startsWith("https://api.resend.com/"));
}

function personWithoutNoteLinks(record: { id: string; fields: Record<string, unknown> }) {
  const fields = { ...record.fields };
  delete fields.Notes;
  delete fields[PEOPLE_FIELD.notes.id];
  return { id: record.id, fields };
}

function assertNoAccessWrites() {
  for (const call of writes()) {
    const fields = (call.body.fields || {}) as Record<string, unknown>;
    assert.equal("FPX Admin Approved" in fields, false);
    assert.equal(PEOPLE_FIELD.adminApproved.id in fields, false);
    assert.equal("Onboarded" in fields, false);
    assert.equal(PEOPLE_FIELD.onboarded.id in fields, false);
    assert.equal("DeActivate" in fields, false);
  }
}

test("preview dry run accepts the full six-section payload and writes nothing", async () => {
  const res = await post(validBody);
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true, reference: "APP-PREVIEW", dryRun: true });
  assert.equal(calls.length, 0);
});

test("preview live staff email goes to test recipients only", async () => {
  process.env.VERCEL_ENV = "preview";
  process.env.FPX_WEBSITE_PREVIEW_LIVE = "true";
  process.env.FPX_WEBSITE_TEST_RECIPIENTS = "buyer@example.test";
  const res = await post(validBody);
  assert.equal(res.status, 200);
  const staff = emails().find((call) => String(call.body.subject).includes("website trade account"));
  assert.ok(staff);
  assert.deepEqual(staff.body.to, ["buyer@example.test"]);
  assert.equal(JSON.stringify(emails()).includes("fpx-inbox@example.test"), false);
});

test("validation rejects a missing terms agreement", async () => {
  const res = await post({ ...validBody, agreeTerms: false });
  assert.equal(res.status, 400);
  assert.equal(calls.length, 0);
});

test("production creates business and person records", async () => {
  process.env.VERCEL_ENV = "production";
  const res = await post(validBody);
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true, reference: "APP-RECEIVED", dryRun: false });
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
  assert.deepEqual(personFields.Businesses, [businesses[0].id]);
  assert.equal(personFields.Business, undefined);
  assert.deepEqual(personFields["User Role"], ["Buyer"]);
  assert.deepEqual(personFields["User Type"], ["Buyer"]);
  assert.equal(personFields.Roles, undefined);
  assert.equal(personFields[TERMS_FIELD], true);
  assert.equal(TERMS_FIELD.endsWith(" "), true);
  assert.equal(personFields["Agree to FPX T's and C's"], undefined);
  assert.equal(personFields["Forklift on site? (sign up)"], "Yes");
  assert.equal(personFields["Truck access (sign up)"], "Truck and trailer");
  assert.deepEqual(personFields["Favorites (Categories)"], ["recBZUeJBcYJVJd4d", "recR0Rtm3bul50Clo"]);
  assert.equal(businessFields["Business User Role"], "Sourcing");
  assert.deepEqual(businessFields["FPX Business User Type"], ["Buyer"]);
  assert.deepEqual(businessFields["Business Category"], ["Merchant"]);
  assert.equal("Account Type" in businessFields, false);
  assert.equal(personFields["Domestic user?"], "Yes");
  assert.equal(personFields["Port of Discharge"], undefined);
  assert.equal(personFields["Business Address Text (Sign Up)"], "Hamilton");
  assert.equal(emails().length, 2);
  assertNoAccessWrites();
});

test("live field builders use the verified Airtable names", () => {
  const business = businessRecordFields(validBody);
  const person = peopleRecordFields(validBody, "recBIZ", "notes");
  assert.equal(business["Business Name"], "Test Timber Co");
  assert.equal(business["Business User Role"], "Sourcing");
  assert.deepEqual(business["FPX Business User Type"], ["Buyer"]);
  assert.deepEqual(business["Business Category"], ["Merchant"]);
  assert.equal("Account Type" in business, false);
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
  assert.deepEqual(await preview.json(), { ok: true, reference: "APP-PREVIEW", dryRun: true });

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

test("business category mapping uses exact Airtable choices", () => {
  assert.equal(mappedBusinessCategory({ businessType: "Wood Processor" }), "Manufacturer");
  assert.equal(mappedBusinessCategory({ businessType: "Frame & Truss" }), "Frame & Truss");
  assert.equal(mappedBusinessCategory({ businessType: "Merchant" }), "Merchant");
  assert.equal(mappedBusinessCategory({ businessType: "Importer" }), "Export");
  assert.equal(mappedBusinessCategory({ businessType: "End User" }), "End User");
  assert.equal(mappedBusinessCategory({ businessType: "Civil & Infrastructure" }), "Civil & Infrastructure ");
  assert.equal(mappedBusinessCategory({ businessType: "Civil & Infrastructure" }).endsWith(" "), true);
  assert.deepEqual(businessRecordFields({ businessName: "Mill Co", businessType: "Wood Processor" })["Business Category"], ["Manufacturer"]);
  assert.equal(businessRecordFields({ businessName: "Mill Co", businessType: "Wood Processor" })["Business User Role"], "Sourcing");
  assert.deepEqual(businessRecordFields({ businessName: "Mill Co", businessType: "Wood Processor" })["FPX Business User Type"], ["Buyer"]);
  assert.equal("Account Type" in businessRecordFields({ businessName: "Mill Co", businessType: "Wood Processor" }), false);
});

test("failed Businesses create returns 502 and does not create People or send email", async () => {
  process.env.VERCEL_ENV = "production";
  globalThis.fetch = (async (input: unknown, init?: { method?: string; body?: unknown }) => {
    const url = String(input);
    const method = init?.method || "GET";
    const body = init?.body ? JSON.parse(String(init.body)) : {};
    calls.push({ url, method, body });
    if (url.includes("People") && method === "GET") return json({ records: [] });
    if (url.includes("Businesses") && method === "POST") {
      return json({ error: { type: "INVALID_VALUE_FOR_COLUMN", message: "Cannot parse value for field Business User Role" } }, 422);
    }
    if (url.startsWith("https://api.airtable.com/")) return json({ id: "recSHOULDNOT", fields: {} });
    if (url.startsWith("https://api.resend.com/")) return json({ id: "mock" });
    throw new Error("Unexpected network call in test: " + url);
  }) as typeof fetch;
  const res = await post(validBody);
  assert.equal(res.status, 502);
  assert.deepEqual(await res.json(), {
    error: "We could not save your trade account details right now. Please try again or email support@fpx.nz.",
  });
  assert.equal(calls.some((call) => call.url.includes("People") && call.method === "POST"), false);
  assert.equal(emails().length, 0);
});

test("failed People create returns 502 and does not send email", async () => {
  process.env.VERCEL_ENV = "production";
  globalThis.fetch = (async (input: unknown, init?: { method?: string; body?: unknown }) => {
    const url = String(input);
    const method = init?.method || "GET";
    const body = init?.body ? JSON.parse(String(init.body)) : {};
    calls.push({ url, method, body });
    if (url.includes("People") && method === "GET" && !url.includes("/People/")) return json({ records: [] });
    if (url.includes("Businesses") && method === "POST") return json({ id: "recBIZOK", fields: {} });
    if (url.includes("People") && method === "POST") return json({ error: { message: "create failed" } }, 422);
    if (url.startsWith("https://api.resend.com/")) return json({ id: "mock" });
    throw new Error("Unexpected network call in test: " + url);
  }) as typeof fetch;
  const res = await post(validBody);
  assert.equal(res.status, 502);
  assert.equal(emails().length, 0);
});

test("domestic validation requires forklift and truck access", async () => {
  const missingForklift = await post({ ...validBody, forklift: "" });
  assert.equal(missingForklift.status, 400);
  const missingTruck = await post({ ...validBody, truckAccess: "" });
  assert.equal(missingTruck.status, 400);
  const noForkliftTruck = await post({ ...validBody, forklift: "No", truckAccess: "Truck and trailer" });
  assert.equal(noForkliftTruck.status, 400);
});

test("lookup failure does not report success or create records", async () => {
  process.env.VERCEL_ENV = "production";
  failLookup = true;
  const res = await post(validBody);
  assert.equal(res.status, 502);
  assert.equal(writes().length, 0);
  assert.equal(emails().length, 0);
});

test("existing lead is converted in one People write and notified", async () => {
  process.env.VERCEL_ENV = "production";
  people = [leadRecord({ Businesses: ["recEXISTBIZ"] })];
  businesses = [{ id: "recEXISTBIZ", fields: { "Business Name": "Existing Mill", "FPX Business User Type": ["Buyer"] } }];
  const res = await post({ ...validBody, email: " Buyer@Example.TEST " });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true, reference: "APP-RECEIVED", dryRun: false });
  const patches = calls.filter((call) => call.method === "PATCH");
  assert.equal(patches.length, 1);
  const fields = patches[0].body.fields as Record<string, unknown>;
  assert.equal(fields[PEOPLE_FIELD.requestToSignUp.id], true);
  assert.equal(fields[PEOPLE_FIELD.businessNameText.id], "Test Timber Co");
  assert.equal(fields[PEOPLE_FIELD.firstName.id], undefined);
  assert.equal(PEOPLE_FIELD.businesses.id in fields, false);
  assert.match(String(fields[PEOPLE_FIELD.notesOnboarding.id]), /Original CRM note/);
  assert.match(String(fields[PEOPLE_FIELD.notesOnboarding.id]), /Test Timber Co/);
  assert.equal(calls.some((call) => call.method === "POST" && call.url.includes("Businesses")), false);
  assert.equal(emails().length, 2);
  assert.equal(people[0].fields["First Name"], "Existing");
  assert.equal(notes.length, 1);
  assert.match(String(notes[0].fields[NOTES_FIELD.details]), /Test Timber Co/);
  assert.deepEqual(fields[PEOPLE_FIELD.truck.id], ["Truck and Trailer"]);
  assertNoAccessWrites();
});

test("lead without a business creates one and links it in the same People write", async () => {
  process.env.VERCEL_ENV = "production";
  people = [leadRecord()];
  const res = await post(validBody);
  assert.equal(res.status, 200);
  const patches = calls.filter((call) => call.method === "PATCH");
  assert.equal(patches.length, 2);
  assert.deepEqual((patches[0].body.fields as Record<string, unknown>)[PEOPLE_FIELD.businesses.id], [businesses[0].id]);
  assert.equal((patches[1].body.fields as Record<string, unknown>)[PEOPLE_FIELD.requestToSignUp.id], true);
  assert.deepEqual((patches[1].body.fields as Record<string, unknown>)[PEOPLE_FIELD.userRole.id], ["Buyer"]);
});

test("pending, live and manual-review cases leave the person unchanged", async () => {
  process.env.VERCEL_ENV = "production";
  const cases = [
    leadRecord({ "Request To Sign Up": true, "FPX Status": "Pending Approval", "Lead Status": "New Lead" }),
    leadRecord({
      "FPX Admin Approved": true,
      Onboarded: true,
      "FPX Status": "Active",
      "User Role": ["Buyer"],
      Businesses: ["recLIVEBIZ"],
    }),
    leadRecord({ "Lead Status": "Do Not Contact" }),
    leadRecord({ DeActivate: true }),
    leadRecord({ "User Role": ["Seller"] }),
  ];
  for (const record of cases) {
    people = [structuredClone(record)];
    notes = [];
    calls = [];
    const before = personWithoutNoteLinks(structuredClone(people[0]));
    const res = await post(validBody);
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { ok: true, reference: "APP-RECEIVED", dryRun: false });
    assert.deepEqual(personWithoutNoteLinks(people[0]), before);
    assert.equal(calls.some((call) => call.method === "PATCH"), false);
    assert.equal(notes.length, 1);
    assert.equal(emails().some((call) => Array.isArray(call.body.to) && call.body.to.includes("buyer@example.test")), false);
  }
});

test("repeat pending applications are rate-limited by recent notes", async () => {
  process.env.VERCEL_ENV = "production";
  people = [leadRecord({ "Request To Sign Up": true, "FPX Status": "Pending Approval" })];
  const first = await post(validBody);
  assert.equal(first.status, 200);
  assert.equal(notes.length, 1);
  assert.equal(emails().filter((call) => String(call.body.subject).includes("needs review")).length, 1);
  const second = await post(validBody);
  assert.equal(second.status, 200);
  assert.equal(notes.length, 1);
  assert.equal(emails().filter((call) => String(call.body.subject).includes("needs review")).length, 1);
});

test("live users get a note and no staff alert or applicant email", async () => {
  process.env.VERCEL_ENV = "production";
  people = [leadRecord({
    "FPX Admin Approved": true,
    Onboarded: true,
    "FPX Status": "Active",
    "User Role": ["Buyer"],
    Businesses: ["recLIVEBIZ"],
  })];
  const res = await post(validBody);
  assert.equal(res.status, 200);
  assert.equal(notes.length, 1);
  assert.equal(emails().length, 0);
});

test("internal alerts go to CONTACT_TO_EMAIL and support, with an Airtable link", async () => {
  process.env.VERCEL_ENV = "production";
  people = [leadRecord({ "Request To Sign Up": true, "FPX Status": "Pending Approval" })];
  const res = await post(validBody);
  assert.equal(res.status, 200);
  const alert = emails().find((call) => String(call.body.subject).includes("needs review"));
  assert.ok(alert);
  assert.deepEqual(alert.body.to, ["fpx-inbox@example.test", "support@fpx.nz"]);
  assert.match(String(alert.body.text), /https:\/\/airtable.com\/app5jIfgoCFGgXZHO\/tblQpht4TY2e1KkNs\/recLEAD0001/);
});

test("internal alerts use support only when CONTACT_TO_EMAIL is unset", async () => {
  process.env.VERCEL_ENV = "production";
  delete process.env.CONTACT_TO_EMAIL;
  people = [leadRecord({ "Request To Sign Up": true, "FPX Status": "Pending Approval" })];
  const res = await post(validBody);
  assert.equal(res.status, 200);
  const alert = emails().find((call) => String(call.body.subject).includes("needs review"));
  assert.ok(alert);
  assert.deepEqual(alert.body.to, ["support@fpx.nz"]);
});

test("duplicate emails save one internal note and do not change either person", async () => {
  process.env.VERCEL_ENV = "production";
  people = [
    leadRecord({ Email: "buyer@example.test" }),
    { ...leadRecord({ Email: "buyer@example.test" }), id: "recLEAD0002" },
  ];
  const before = people.map((record) => personWithoutNoteLinks(structuredClone(record)));
  const res = await post(validBody);
  assert.equal(res.status, 200);
  assert.deepEqual(people.map((record) => personWithoutNoteLinks(record)), before);
  assert.equal(notes.length, 1);
  assert.match(String(notes[0].fields[NOTES_FIELD.details] || notes[0].fields["Note Details"]), /recLEAD0001/);
  assert.match(String(notes[0].fields[NOTES_FIELD.details] || notes[0].fields["Note Details"]), /recLEAD0002/);
});

test("failed lead save and failed note save do not report success", async () => {
  process.env.VERCEL_ENV = "production";
  people = [leadRecord()];
  failPatch = true;
  const leadFail = await post(validBody);
  assert.equal(leadFail.status, 502);
  failPatch = false;
  people = [leadRecord({ "Request To Sign Up": true, "FPX Status": "Pending Approval" })];
  failNotes = true;
  const noteFail = await post(validBody);
  assert.equal(noteFail.status, 502);
});

test("partial write that drops Request To Sign Up does not report success", async () => {
  process.env.VERCEL_ENV = "production";
  dropSignup = true;
  const created = await post(validBody);
  assert.equal(created.status, 502);
  people = [leadRecord()];
  dropSignup = true;
  const converted = await post(validBody);
  assert.equal(converted.status, 502);
});

test("concurrent lead submissions convert once", async () => {
  process.env.VERCEL_ENV = "production";
  people = [leadRecord()];
  const [first, second] = await Promise.all([post(validBody), post(validBody)]);
  assert.equal(first.status, 200);
  assert.equal(second.status, 200);
  assert.equal(calls.filter((call) => call.method === "PATCH" && (call.body.fields as Record<string, unknown>)[PEOPLE_FIELD.requestToSignUp.id] === true).length, 1);
  assert.equal(people[0].fields["Request To Sign Up"] === true || people[0].fields[PEOPLE_FIELD.requestToSignUp.id] === true, true);
});

test("identical public responses for new, lead, pending and live cases", async () => {
  process.env.VERCEL_ENV = "production";
  const bodies = [];
  people = [];
  notes = [];
  bodies.push(await (await post(validBody)).json());
  people = [leadRecord()];
  notes = [];
  bodies.push(await (await post({ ...validBody, email: "buyer@example.test" })).json());
  people = [leadRecord({ "Request To Sign Up": true, "FPX Status": "Pending Approval" })];
  notes = [];
  bodies.push(await (await post(validBody)).json());
  people = [leadRecord({
    "FPX Admin Approved": true,
    Onboarded: true,
    "FPX Status": "Active",
    "User Role": ["Buyer"],
    Businesses: ["recLIVEBIZ"],
  })];
  notes = [];
  bodies.push(await (await post(validBody)).json());
  for (const body of bodies) {
    assert.deepEqual(body, { ok: true, reference: "APP-RECEIVED", dryRun: false });
  }
});

test("lead conversion maps truck values and leaves unknown ports in the notes", async () => {
  process.env.VERCEL_ENV = "production";
  people = [leadRecord({ Businesses: ["recEXISTBIZ"] })];
  businesses = [{ id: "recEXISTBIZ", fields: { "Business Name": "Existing Mill" } }];
  const res = await post({ ...validBody, truckAccess: "Truck (rigid)" });
  assert.equal(res.status, 200);
  const patch = calls.find((call) => call.method === "PATCH");
  assert.ok(patch);
  assert.deepEqual((patch.body.fields as Record<string, unknown>)[PEOPLE_FIELD.truck.id], ["Truck"]);

  people = [leadRecord({ Businesses: ["recEXISTBIZ"] })];
  notes = [];
  calls = [];
  const exportRes = await post({
    ...validBody,
    supplyRoute: "Export",
    forklift: "",
    truckAccess: "",
    port: "Shanghai, China",
  });
  assert.equal(exportRes.status, 200);
  const exportPatch = calls.find((call) => call.method === "PATCH");
  assert.ok(exportPatch);
  assert.equal(PEOPLE_FIELD.port.id in (exportPatch.body.fields as Record<string, unknown>), false);
  assert.match(String((exportPatch.body.fields as Record<string, unknown>)[PEOPLE_FIELD.notesOnboarding.id]), /Shanghai, China/);
});

test("lead conversion retries without optional fields if Airtable rejects them", async () => {
  process.env.VERCEL_ENV = "production";
  people = [leadRecord({ Businesses: ["recEXISTBIZ"] })];
  businesses = [{ id: "recEXISTBIZ", fields: { "Business Name": "Existing Mill" } }];
  failOptionalPatch = true;
  const res = await post(validBody);
  assert.equal(res.status, 200);
  const patches = calls.filter((call) => call.method === "PATCH");
  assert.equal(patches.length, 2);
  assert.equal(PEOPLE_FIELD.truck.id in (patches[1].body.fields as Record<string, unknown>), false);
  assert.equal((patches[1].body.fields as Record<string, unknown>)[PEOPLE_FIELD.requestToSignUp.id], true);
});

test("converted lead note failure still reports success", async () => {
  process.env.VERCEL_ENV = "production";
  people = [leadRecord({ Businesses: ["recEXISTBIZ"] })];
  businesses = [{ id: "recEXISTBIZ", fields: { "Business Name": "Existing Mill" } }];
  failNotes = true;
  const res = await post(validBody);
  assert.equal(res.status, 200);
  assert.equal(people[0].fields["Request To Sign Up"], true);
});

test("immediate resubmit after lead conversion does not send a review alert", async () => {
  process.env.VERCEL_ENV = "production";
  people = [leadRecord({ Businesses: ["recEXISTBIZ"] })];
  businesses = [{ id: "recEXISTBIZ", fields: { "Business Name": "Existing Mill" } }];
  const first = await post(validBody);
  assert.equal(first.status, 200);
  assert.equal(notes.length, 1);
  const second = await post(validBody);
  assert.equal(second.status, 200);
  assert.equal(notes.length, 1);
  assert.equal(emails().filter((call) => String(call.body.subject).includes("needs review")).length, 0);
});

test("retry after a failed lead conversion reuses the business already created", async () => {
  process.env.VERCEL_ENV = "production";
  people = [leadRecord()];
  failPatch = true;
  const first = await post(validBody);
  assert.equal(first.status, 502);
  assert.equal(businesses.length, 1);
  failPatch = false;
  const second = await post(validBody);
  assert.equal(second.status, 200);
  assert.equal(businesses.length, 1);
  assert.deepEqual(people[0].fields[PEOPLE_FIELD.businesses.id] || people[0].fields.Businesses, [businesses[0].id]);
});
