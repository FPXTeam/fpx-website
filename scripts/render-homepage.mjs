import { readFile, readdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, resolve, relative } from "node:path";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const redesignFiles = [
  "public/george-seamless.html",
  "public/styles.css",
  "public/site.js",
  "content/redesign/fpx-sourcing.html",
  "content/redesign/beat-my-quote.html",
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
  if (text.includes("explore-fpx-sourcing")) fail(`${rel} still links to explore-fpx-sourcing`);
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
if (!home.includes("Source New Zealand timber directly.")) fail("Homepage headline missing");
if (!home.includes('href="/styles.css"') || !home.includes('src="/site.js"')) fail("Homepage must use /styles.css and /site.js");
if (!home.includes("https://app.fpx.nz/stock") || !home.includes('href="/beat-my-quote"')) fail("Homepage CTAs missing");
if ((home.match(/<meta name="description"/g) ?? []).length !== 1) fail("Homepage must contain exactly one meta description");
if (!home.includes("<footer") || !home.includes('href="https://app.fpx.nz/"')) fail("Homepage footer or Login link missing");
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
const rawImagePrefix = ["https://raw.githubusercontent.com/FPXTeam/fpx-website/main/public", "/images/"].join("");
for (const file of await walk(root)) {
  if (relative(root, file) === "scripts/render-homepage.mjs") continue;
  const text = await readFile(file, "utf8");
  if (text.includes(rawImagePrefix)) offenders.push(relative(root, file));
}
if (offenders.length) fail(`raw.githubusercontent.com image URLs remain in ${offenders.join(", ")}`);
