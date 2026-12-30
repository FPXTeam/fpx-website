import { test } from "node:test";
import assert from "node:assert/strict";
import { classifyPeople, type PeopleRecord } from "../lib/people-classification.ts";
import { mappedPort, mappedTruckAccess } from "../lib/trade-account-existing.ts";

function person(id: string, fields: Record<string, unknown>): PeopleRecord {
  return { id, fields: { Email: "buyer@example.test", ...fields } };
}

test("classifies each convertible lead status", () => {
  for (const status of ["New Lead", "Missing Contact Details", "Ready to Invite", "Invited"]) {
    const result = classifyPeople([person("recLEAD", { "Lead Status": status, "FPX Status": "InActive" })], "buyer@example.test");
    assert.equal(result.case, "lead", status);
  }
});

test("matches email case and surrounding whitespace", () => {
  const result = classifyPeople([person("recLEAD", { Email: " Buyer@Example.TEST ", "Lead Status": "New Lead", "FPX Status": "InActive" })], "buyer@example.test");
  assert.equal(result.case, "lead");
});

test("pending, live, activation, supplier, deactivated and do-not-contact follow the spec order", () => {
  assert.equal(classifyPeople([person("recP", {
    "Request To Sign Up": true,
    "FPX Status": "Pending Approval",
  })], "buyer@example.test").case, "pending");

  assert.equal(classifyPeople([person("recL", {
    "FPX Admin Approved": true,
    Onboarded: true,
    "FPX Status": "Active",
    "User Role": ["Buyer"],
    Businesses: ["recBIZ"],
  })], "buyer@example.test").case, "live");

  assert.equal(classifyPeople([person("recA", {
    "FPX Admin Approved": true,
    "FPX Status": "Approved",
    "User Role": ["Buyer"],
    Businesses: ["recBIZ"],
  })], "buyer@example.test").case, "activation");

  assert.equal(classifyPeople([person("recS", {
    "User Role": ["Seller"],
    "Lead Status": "New Lead",
    "FPX Status": "InActive",
  })], "buyer@example.test").case, "manual");

  assert.equal(classifyPeople([person("recD", {
    DeActivate: true,
    "Lead Status": "New Lead",
    "FPX Status": "InActive",
  })], "buyer@example.test").case, "manual");

  assert.equal(classifyPeople([person("recN", {
    "Lead Status": "Do Not Contact",
    "FPX Status": "InActive",
  })], "buyer@example.test").case, "manual");
});

test("duplicate emails go to manual review", () => {
  const result = classifyPeople([
    person("recB", { "Lead Status": "New Lead", "FPX Status": "InActive" }),
    person("recA", { "Lead Status": "New Lead", "FPX Status": "InActive" }),
  ], "buyer@example.test");
  assert.equal(result.case, "manual");
  assert.equal(result.primary?.id, "recA");
  assert.deepEqual(result.records.map((record) => record.id), ["recA", "recB"]);
});

test("internal accounts that cannot sign in go to manual review", () => {
  const result = classifyPeople([person("recI", {
    Email: "staff@fpx.nz",
    "Lead Status": "New Lead",
    "FPX Status": "InActive",
  })], "staff@fpx.nz");
  assert.equal(result.case, "manual");
});

test("optional multi-select values map onto existing Airtable choices", () => {
  assert.deepEqual(mappedTruckAccess("Truck and trailer"), ["Truck and Trailer"]);
  assert.deepEqual(mappedTruckAccess("Truck (rigid)"), ["Truck"]);
  assert.deepEqual(mappedTruckAccess("HIAB"), ["Hiab"]);
  assert.deepEqual(mappedTruckAccess("Not sure"), []);
  assert.deepEqual(mappedPort("London Gateway"), ["London Gateway"]);
  assert.deepEqual(mappedPort("Shanghai, China"), []);
});
