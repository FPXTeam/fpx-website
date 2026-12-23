import { test } from "node:test";
import assert from "node:assert/strict";
import { formatProfileLabel, formatSize, formatTreatment, parseSize, treatmentFieldsVisible, unitLabel } from "../lib/spec-format.ts";

test("saved size strings split into width and thickness", () => {
  assert.deepEqual(parseSize("100x50"), { width: "100", thickness: "50" });
  assert.equal(formatSize("100", "50"), "100x50");
});

test("untreated hides hazard class and treated formats the summary", () => {
  assert.equal(treatmentFieldsVisible("Untreated"), false);
  assert.equal(treatmentFieldsVisible("Not sure yet"), false);
  assert.equal(treatmentFieldsVisible("Treated"), true);
  assert.equal(formatTreatment("Untreated", "H3.2", "CCA"), "Untreated");
  assert.equal(formatTreatment("Treated", "H3.2", "CCA"), "H3.2 CCA");
  assert.equal(formatTreatment("Treated", "H3.2", "Not sure"), "H3.2 (preservative not specified)");
  assert.equal(formatTreatment("Treated", "H3.2", ""), "H3.2 (preservative not specified)");
  assert.equal(formatTreatment("Not sure yet"), "Not sure yet");
});

test("profile labels stay hidden unless Add profile is on", () => {
  assert.equal(formatProfileLabel({ addProfile: false, profileType: "Tongue and groove (T&G)", finishedWidth: "135", finishedThickness: "19" }), "");
  assert.equal(formatProfileLabel({ addProfile: true, profileType: "Tongue and groove (T&G)" }), "Tongue and groove (T&G)");
  assert.equal(formatProfileLabel({ addProfile: true, profileType: "Tongue and groove (T&G)", finishedWidth: "135", finishedThickness: "19" }), "Tongue and groove (T&G) (finished 135x19 mm)");
  assert.equal(formatProfileLabel({ addProfile: true, profileType: "Other (describe)", profileDescription: "Custom half-lap" }), "Custom half-lap");
  assert.equal(formatProfileLabel({ addProfile: true, profileType: "" }), "");
});

test("unit labels follow the quantity", () => {
  assert.equal(unitLabel("Packets", 1), "Packet");
  assert.equal(unitLabel("Packets", 2), "Packets");
  assert.equal(unitLabel("Pieces", "1"), "Piece");
  assert.equal(unitLabel("LM", 1), "Length");
  assert.equal(unitLabel("LM", 3), "Lengths");
});
