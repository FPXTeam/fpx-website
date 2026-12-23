// R13 route tests for /api/timber-request (WEB-12). Resend is fully mocked: no real email is sent.
import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { POST, buildBuyerConfirmation } from "../app/api/timber-request/route.ts";

const realFetch = globalThis.fetch;
let calls: Array<{ url: string; body: Record<string, unknown> }> = [];
let responder: (call: { url: string; body: Record<string, unknown> }, index: number) => Response | Promise<Response>;

beforeEach(() => {
  calls = [];
  responder = () => new Response(JSON.stringify({ id: "mock" }), { status: 200 });
  process.env.RESEND_API_KEY = "test-key-not-real";
  process.env.RESEND_FROM_EMAIL = "website@example.test";
  process.env.CONTACT_TO_EMAIL = "fpx-inbox@example.test";
  globalThis.fetch = (async (input: unknown, init?: { body?: unknown }) => {
    const url = String(input);
    if (!url.startsWith("https://api.resend.com/")) throw new Error("Unexpected network call in test: " + url);
    const call = { url, body: JSON.parse(String(init?.body || "{}")) };
    calls.push(call);
    return responder(call, calls.length - 1);
  }) as typeof fetch;
});

afterEach(() => {
  globalThis.fetch = realFetch;
});

const validBody = {
  name: "Test Buyer",
  business: "Test Timber Co",
  email: "buyer@example.test",
  phone: "021 000 0000",
  items: [
    { productType: "Structural", profile: "90x45", grade: "SG8", treatment: "H1.2", lengths: "4.8 m", quantity: "10 pkts" },
    { productType: "Decking", profile: "90x19", grade: "", treatment: "H3.2", lengths: "", quantity: "5 pkts" },
  ],
  supplyRoute: "NZ delivery",
  location: "Hamilton",
  destinationPort: "",
  requestedDate: "2027-01-20",
  truckAccess: "Truck and trailer",
  notes: "Please quote delivered.",
};

function post(body: unknown) {
  return POST(new Request("http://localhost/api/timber-request", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }));
}

test("both succeed: FPX lead first, then buyer confirmation with summary", async () => {
  const res = await post(validBody);
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true, buyerConfirmationSent: true });
  assert.equal(calls.length, 2);

  const lead = calls[0].body;
  assert.deepEqual(lead.to, ["fpx-inbox@example.test"]);
  assert.equal(lead.reply_to, "buyer@example.test");
  assert.equal(lead.subject, "FPX website timber request");
  assert.match(lead.text, /90x45/);

  const buyer = calls[1].body;
  assert.deepEqual(buyer.to, ["buyer@example.test"]);
  assert.equal(buyer.reply_to, "fpx-inbox@example.test");
  assert.equal(buyer.subject, "We have received your FPX timber request");
  assert.equal(buyer.html, undefined);
  for (const expected of ["Hi Test Buyer,", "Structural | 90x45 | SG8 | H1.2 | 4.8 m | 10 pkts", "Decking | 90x19 | H3.2 | 5 pkts", "Supply route: NZ delivery", "Delivery location: Hamilton", "Requested delivery date (from): 2027-01-20", "Truck access: Truck and trailer", "Notes: Please quote delivered.", "support@fpx.nz"]) {
    assert.ok(buyer.text.includes(expected), "missing: " + expected);
  }
  assert.ok(!buyer.text.includes("\u2014") && !buyer.text.includes("\u2013"), "no em or en dashes");
  assert.ok(!/platform|trade buyers/i.test(buyer.text));
});

test("export route confirmation shows destination port", async () => {
  const res = await post({ ...validBody, supplyRoute: "Export", destinationPort: "Shanghai, China", location: "" });
  assert.equal(res.status, 200);
  const text = calls[1].body.text;
  assert.ok(text.includes("Destination port: Shanghai, China"));
  assert.ok(!text.includes("Delivery location:"));
});

test("buyer confirmation fails with Resend 500: FPX lead still succeeds", async () => {
  responder = (_call, index) => index === 1 ? new Response("server error", { status: 500 }) : new Response("{}", { status: 200 });
  const res = await post(validBody);
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true, buyerConfirmationSent: false });
  assert.equal(calls.length, 2);
  assert.deepEqual(calls[0].body.to, ["fpx-inbox@example.test"]);
});

test("buyer confirmation throws network error: FPX lead still succeeds", async () => {
  responder = (_call, index) => { if (index === 1) throw new Error("network down"); return new Response("{}", { status: 200 }); };
  const res = await post(validBody);
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true, buyerConfirmationSent: false });
  assert.equal(calls.length, 2);
});

test("FPX lead fails: returns 502 and no buyer confirmation is sent", async () => {
  responder = () => new Response("bad", { status: 422 });
  const res = await post(validBody);
  assert.equal(res.status, 502);
  assert.deepEqual(await res.json(), { error: "Unable to send your request right now." });
  assert.equal(calls.length, 1);
});

test("FPX lead network error: returns 502 cleanly", async () => {
  responder = () => { throw new Error("network down"); };
  const res = await post(validBody);
  assert.equal(res.status, 502);
  assert.equal(calls.length, 1);
});

test("validation rejects invalid payloads without calling Resend", async () => {
  const cases: Array<[unknown, string]> = [
    [{ ...validBody, name: "" }, "Please complete your name and email."],
    [{ ...validBody, email: "not-an-email" }, "Please enter a valid email address."],
    [{ ...validBody, items: [] }, "Add at least one product to the request list."],
    [{ ...validBody, name: "x".repeat(121) }, "Please shorten your name and try again."],
  ];
  for (const [body, error] of cases) {
    const res = await post(body);
    assert.equal(res.status, 400);
    assert.equal((await res.json()).error, error);
  }
  assert.equal(calls.length, 0);
});

test("honeypot returns ok without calling Resend", async () => {
  const res = await post({ ...validBody, website: "spam" });
  assert.equal(res.status, 200);
  assert.equal(calls.length, 0);
});

test("missing Resend configuration returns 500 without calling Resend", async () => {
  delete process.env.RESEND_API_KEY;
  const res = await post(validBody);
  assert.equal(res.status, 500);
  assert.equal(calls.length, 0);
});

test("buildBuyerConfirmation is plain text NZ English", () => {
  const text = buildBuyerConfirmation(validBody, validBody.items, "Test Buyer");
  assert.ok(text.startsWith("Hi Test Buyer,"));
  assert.ok(!text.includes("<"));
});
