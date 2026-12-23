import { test } from "node:test";
import assert from "node:assert/strict";
import { formatQuantity, formatRequestLine } from "../lib/request-line-format.ts";

test("quantity wording uses the singular unit for one item", () => {
  assert.equal(formatQuantity(1, "Packets"), "1 Packet");
  assert.equal(formatQuantity("1", "Pieces"), "1 Piece");
  assert.equal(formatQuantity(1, "Loads"), "1 Load");
  assert.equal(formatQuantity(1, "Lengths"), "1 Length");
  assert.equal(formatQuantity(20, "Pieces"), "20 Pieces");
  assert.equal(formatQuantity(5, "Packets"), "5 Packets");
});

test("receipt lines keep the full product spec", () => {
  assert.equal(
    formatRequestLine({ name: "150x25", profile: "150x25", treatment: "H3.2 CCA", length: "5.4 m", quantity: 20, unit: "Pieces" }),
    "150x25 | H3.2 CCA | 5.4 m | 20 Pieces",
  );
  assert.equal(
    formatRequestLine({ name: "100x50", profile: "100x50", treatment: "Untreated", length: "Random lengths", quantity: 1, unit: "Packets" }),
    "100x50 | Untreated | Length: not specified | 1 Packet",
  );
});
