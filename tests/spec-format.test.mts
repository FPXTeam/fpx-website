import { test } from "node:test";
import assert from "node:assert/strict";
import { formatSize, formatTreatment, parseSize, treatmentFieldsVisible, unitLabel } from "../lib/spec-format.ts";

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
  assert.equal(formatTreatment("Treated", "H3.2", "Not sure"), "H3.2");
  assert.equal(formatTreatment("Not sure yet"), "Not sure yet");
});

test("unit labels follow the quantity", () => {
  assert.equal(unitLabel("Packets", 1), "Packet");
  assert.equal(unitLabel("Packets", 2), "Packets");
  assert.equal(unitLabel("Pieces", "1"), "Piece");
  assert.equal(unitLabel("LM", 1), "Length");
  assert.equal(unitLabel("LM", 3), "Lengths");
});
