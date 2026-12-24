// R13 tests for /api/fpx-category-photo cache headers (WEB-11). Upstream image fetch is mocked.
import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { GET } from "../app/api/fpx-category-photo/route.ts";

const realFetch = globalThis.fetch;
let upstream: () => Promise<Response>;

beforeEach(() => {
  upstream = async () => new Response("missing", { status: 404 });
  globalThis.fetch = (async (input: unknown) => {
    const url = String(input);
    if (!url.startsWith("https://v5.airtableusercontent.com/")) throw new Error("Unexpected network call: " + url);
    return upstream();
  }) as typeof fetch;
});
afterEach(() => { globalThis.fetch = realFetch; });

const get = (src: string) => GET(new Request("http://localhost/api/fpx-category-photo?src=" + encodeURIComponent(src)));

test("invalid source returns 400 with no-store", async () => {
  const res = await get("https://example.com/x.jpg");
  assert.equal(res.status, 400);
  assert.equal(res.headers.get("cache-control"), "no-store");
});

test("expired upstream photo returns 404 with no-store", async () => {
  const res = await get("https://v5.airtableusercontent.com/expired.jpg");
  assert.equal(res.status, 404);
  assert.equal(res.headers.get("cache-control"), "no-store");
});

test("upstream network failure returns 502 with no-store", async () => {
  upstream = async () => { throw new Error("offline"); };
  const res = await get("https://v5.airtableusercontent.com/a.jpg");
  assert.equal(res.status, 502);
  assert.equal(res.headers.get("cache-control"), "no-store");
});

test("undecodable upstream body returns 502 with no-store", async () => {
  upstream = async () => new Response("not an image", { status: 200 });
  const res = await get("https://v5.airtableusercontent.com/a.jpg");
  assert.equal(res.status, 502);
  assert.equal(res.headers.get("cache-control"), "no-store");
});

test("valid photo stays a cacheable JPEG", async () => {
  const jpeg = await sharp({ create: { width: 120, height: 90, channels: 3, background: "#8a6a45" } }).jpeg().toBuffer();
  upstream = async () => new Response(new Uint8Array(jpeg), { status: 200, headers: { "Content-Type": "image/jpeg" } });
  const res = await get("https://v5.airtableusercontent.com/a.jpg");
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("content-type"), "image/jpeg");
  assert.equal(res.headers.get("cache-control"), "public, s-maxage=86400, stale-while-revalidate=604800");
});
