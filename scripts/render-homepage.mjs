import { readFile, readdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, resolve, relative } from "node:path";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const redesignFiles = [
  "public/george-seamless.html",
  "public/styles.css",
  "public/site.js",
  "content/redesign/fpx-sourcing.html",
  "content/redesign/make-a-request.html",
];

function fail(message) {
  throw new Error(message);
}

const assetPattern = /(?:src|href)="(\/[^"]+\.(?:png|jpe?g|webp|gif|svg|ico|css|js|webmanifest))(?:\?[^"]*)?"/gi;

for (const rel of redesignFiles) {
  const text = await readFile(resolve(root, rel), "utf8");
  if (text.includes("\u2014")) fail(`${rel} contains an em dash`);
  if (text.includes("raw.githubusercontent.com")) fail(`${rel} contains a raw.githubusercontent.com URL`);
  if (text.includes("george-mobile-final")) fail(`${rel} references george-mobile-final.css`);
  if (text.includes("explore-fpx-sourcing") || text.includes("app.fpx.nz/stock")) fail(`${rel} still links to a guest app route`);
  if (text.includes("/beat-my-quote") || text.includes("Beat My Quote")) fail(`${rel} still links to Beat My Quote`);
  if (text.includes("LaptopPhone2.webp")) fail(`${rel} still uses LaptopPhone2.webp`);
  if (/https:\/\/app\.fpx\.nz(?![\/?#])/.test(text)) fail(`${rel} has an app.fpx.nz link without a trailing slash or path`);
  const refs = [...text.matchAll(assetPattern)].map((match) => decodeURIComponent(match[1].split("?")[0]));
  for (const asset of refs) {
    const file = resolve(root, "public", asset.slice(1));
    try {
      const bytes = await readFile(file);
      if (bytes.length === 0) fail(`${rel} references empty asset ${asset}`);
    } catch {
      fail(`${rel} references missing asset ${asset}`);
    }
  }
}

const home = await readFile(resolve(root, "public/george-seamless.html"), "utf8");
if (!home.includes("New Zealand Radiata Pine.") || !home.includes("Sourced for you.")) fail("Homepage headline missing");
if (!home.includes('href="/styles.css"') || !home.includes('src="/site.js"')) fail("Homepage must use /styles.css and /site.js");
if (!home.includes('href="/make-a-request"') || !home.includes("https://app.fpx.nz/sourcing-sign-up")) fail("Homepage CTAs missing");
if (home.includes("data-trade-map") || home.includes('class="coast"')) fail("Homepage still contains the supply map");
if (!/curtainsiders/i.test(home) || !/flatdecks/i.test(home)) fail("Domestic delivery copy missing");
if (home.includes("<h3>Domestic supply</h3>") || home.includes("<h3>Export supply</h3>")) fail("Homepage still has separate supply text blocks");
if (!home.includes("40-foot high-cube container")) fail("Export delivery copy missing");
if (!home.includes("Explore some of the categories that can be found on FPX")) fail("Timber range exploration copy missing");
if (home.includes("same categories used in the FPX app")) fail("Homepage still references internal app categories");
if (home.includes("a request from this website")) fail("Homepage still uses request-from-this-website copy");
const desktopNav = home.match(/<nav class="links"[\s\S]*?<\/nav>/)?.[0] || "";
if (desktopNav.includes('href="/industry-insights">Insights</a>')) fail("Homepage still has a standalone Insights nav item");
if (!desktopNav.includes("Resources")) fail("Homepage Resources menu missing");
if (!home.includes("since 1988")) fail("Homepage is missing the remaining since 1988 mention");
if (home.includes("app.fpx.nz/stock") || home.includes("explore-fpx-sourcing")) fail("Homepage still links to a guest app route");
for (const banned of ["unlock", "trade desk", "product groups", "ticket queue", "benchmark", "account continuity", "Source timber your way", "Source New Zealand timber directly", "FPX Trade Portal", "Trade Login", "Apply for Trade Access", "Ask FPX"]) {
  if (home.toLowerCase().includes(banned.toLowerCase())) fail(`Homepage contains banned copy: ${banned}`);
}
if ((home.match(/<meta name="description"/g) ?? []).length !== 1) fail("Homepage must contain exactly one meta description");
const requestPage = await readFile(resolve(root, "content/redesign/make-a-request.html"), "utf8");
if (!requestPage.includes('id="mar-form"') || !requestPage.includes("Add product to list") || !requestPage.includes("Truck and trailer")) fail("Make a Request form missing");
if (!requestPage.includes("Untreated timber") || !requestPage.includes(">Other<")) fail("Make a Request is missing Untreated timber or Other");
if (!requestPage.includes("Requested delivery date (from)") || !requestPage.includes("Shanghai, China")) fail("Make a Request export delivery fields missing");
if (requestPage.includes("Latest acceptable delivery date") || requestPage.includes("Required delivery date")) fail("Make a Request still has split delivery dates");
if (requestPage.includes("mailto:")) fail("Make a Request must not use a mailto fallback");
if (!home.includes("<footer") || !home.includes('href="https://app.fpx.nz/sign-in"')) fail("Homepage footer or Login link missing");
for (const legacy of ["george-polish.css", "george-mobile-pass.css", "george-mobile-nav.css", "george-mobile-experience.css", "george-header-sticky.css", "george-enhancements.js", "source-flow-fix.css"]) {
  if (home.includes(legacy)) fail(`Homepage still references ${legacy}`);
}

async function walk(dir, found = []) {
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name === "node_modules" || entry.name === ".next" || entry.name === ".git") continue;
    const full = resolve(dir, entry.name);
    if (entry.isDirectory()) await walk(full, found);
    else if (/\.(tsx?|jsx?|mjs|cjs|html|css|json)$/.test(entry.name)) found.push(full);
  }
  return found;
}

const offenders = [];
const guestLinks = [];
const rawImagePrefix = ["https://raw.githubusercontent.com/FPXTeam/fpx-website/main/public", "/images/"].join("");
const guestStock = ["https://app.fpx.nz/", "stock"].join("");
const guestExplore = ["explore-fpx-", "sourcing"].join("");
for (const file of await walk(root)) {
  if (relative(root, file) === "scripts/render-homepage.mjs") continue;
  const text = await readFile(file, "utf8");
  const rel = relative(root, file);
  if (text.includes(rawImagePrefix)) offenders.push(rel);
  if (text.includes(guestStock) || text.includes(guestExplore)) guestLinks.push(rel);
}
if (offenders.length) fail(`raw.githubusercontent.com image URLs remain in ${offenders.join(", ")}`);
if (guestLinks.length) fail(`guest app links remain in ${guestLinks.join(", ")}`);
