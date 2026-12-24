import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const home = await readFile(new URL("../public/george-seamless.html", import.meta.url), "utf8");
const requestJs = await readFile(new URL("../public/request-list.js", import.meta.url), "utf8");
const tradeJs = await readFile(new URL("../public/trade-account-form.js", import.meta.url), "utf8");

test("step 3 trade account host sits outside the request list form", () => {
  const formStart = home.indexOf('id="request-list-form"');
  const formEnd = home.indexOf("</form>", formStart);
  const host = home.indexOf('id="request-signup-host"');
  assert.ok(formStart > -1 && formEnd > formStart);
  assert.ok(host > formEnd, "sign-up host must follow the closed request form");
  assert.equal(home.slice(formStart, formEnd).includes("request-signup-host"), false);
  assert.match(requestJs, /getElementById\('request-signup-host'\)/);
});

test("step 3 hides the empty sticky footer and keeps the confirmation in the scroll flow", async () => {
  const css = await readFile(new URL("../public/request-list.css", import.meta.url), "utf8");
  assert.match(css, /\.request-sheet-footer:empty/);
  assert.match(requestJs, /footer\.hidden = true/);
  assert.match(requestJs, /fpx-trade-account-submitted/);
  assert.match(tradeJs, /fpx-trade-account-submitted/);
});

test("continue can save an open spec instead of failing silently", () => {
  assert.match(requestJs, /builderOpen && builderMode === 'spec' && !commitSpec\(/);
  assert.match(requestJs, /We'll add this spec to your request\./);
  assert.match(requestJs, /Enter a width and thickness to continue\./);
  assert.match(requestJs, /Width \(mm\)/);
  assert.match(requestJs, /treated-fields/);
  assert.match(requestJs, /Add profile/);
  assert.match(requestJs, /Tongue and groove \(T&G\)/);
  assert.match(requestJs, /clearProfileFields/);
  assert.match(requestJs, /Finished size \(mm\)/);
  assert.match(requestJs, /For T&amp;G, enter cover width\./);
  assert.equal(requestJs.includes("Optional. Leave blank if you are not sure.</p>"), false);
  assert.equal(requestJs.includes("Finish / Profile"), false);
  assert.match(requestJs, /label for="mar-finish">Finish</);
  assert.match(requestJs, /\['Not sure yet', 'Rough sawn', 'Gauged \/ Dressed', 'Other'\]/);
  assert.match(requestJs, /D4S \/ Gauged/);
  assert.match(requestJs, /Shiplap/);
});

test("domestic delivery does not prefill an export port", () => {
  assert.equal(requestJs.includes("destinationPort || 'Shanghai, China'"), false);
  assert.equal(requestJs.includes("saved.destinationPort || 'Shanghai, China'"), false);
  assert.match(requestJs, /id="export-fields" hidden/);
  assert.match(requestJs, /saved\.supplyRoute === 'Export' \? saved\.destinationPort : ''/);
  assert.match(tradeJs, /data-port-field hidden/);
  assert.match(tradeJs, /route === 'Export' \|\| route === 'Both'/);
  assert.match(tradeJs, /No forklift: HIAB delivery or collection is required\./);
  assert.match(tradeJs, /Port of discharge/);
});
