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

test("domestic delivery does not prefill an export port", () => {
  assert.equal(requestJs.includes("destinationPort || 'Shanghai, China'"), false);
  assert.equal(requestJs.includes("saved.destinationPort || 'Shanghai, China'"), false);
  assert.match(requestJs, /id="export-fields" hidden/);
  assert.match(requestJs, /saved\.supplyRoute === 'Export' \? saved\.destinationPort : ''/);
  assert.match(tradeJs, /data-port-field hidden/);
  assert.match(tradeJs, /route === 'Export' \|\| route === 'Both'/);
});
