import { readFile, readdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, resolve, relative } from "node:path";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const redesignFiles = [
  "public/george-seamless.html",
  "public/styles.css",
  "public/home-v3.css",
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
  if (text.includes("\u2013")) fail(`${rel} contains an en dash`);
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
if (!home.includes("New Zealand timber,") || !home.includes("delivered direct from the mill.")) fail("Homepage headline missing");
if (/sorted in one place/i.test(home)) fail("Homepage still uses sorted in one place");
if (!home.includes('href="/styles.css"') || !home.includes('src="/site.js"') || !home.includes('href="/home-v3.css"')) fail("Homepage must use /styles.css, /home-v3.css and /site.js");
if (!home.includes('href="/make-a-request"') && !home.includes('href="#request"')) fail("Homepage Make a Request CTA missing");
if (!home.includes("/open-a-trade-account") || !home.includes("Open a trade account")) fail("Homepage CTAs missing");
if (home.includes("data-trade-map") || home.includes('class="coast"')) fail("Homepage still contains the supply map");
if (!/curtainsider/i.test(home) || !/flatdeck/i.test(home)) fail("Domestic delivery copy missing");
if (!home.includes("40ft container")) fail("Export delivery copy missing");
if (!home.includes("CIF") || !home.includes("CFR")) fail("Export incoterm copy missing");
if (!home.includes("wood processors") && !home.includes("Wood Processors")) fail("Homepage is missing wood processor trade account messaging");
if (!home.includes("credit application") || !home.includes("terms of trade") || !home.includes("request list")) fail("Homepage onboarding steps missing");
if (!home.includes("Manufacturing Grades") || !home.includes("Structural (Stress Graded)") || !home.includes("Dunnage") || home.includes("All product groups") || home.includes("range-group-card")) fail("Homepage category row missing");
if (home.includes("range-board") || home.includes("Also available to request") || home.includes("request-cats")) fail("Homepage still contains the hidden category board or request chips");
if (home.includes("Appearance Grades")) fail("Homepage still shows hidden Appearance Grades");
if (home.includes("same categories used in the FPX app")) fail("Homepage still references internal app categories");
if (home.includes("a request from this website")) fail("Homepage still uses request-from-this-website copy");
const desktopNav = home.match(/<nav class="george-links"[\s\S]*?<\/nav>/)?.[0] || "";
if (!desktopNav.includes("Products") || !desktopNav.includes("Who we supply") || !desktopNav.includes("How FPX works") || !desktopNav.includes("About")) fail("Homepage V3 navigation missing");
if (!home.includes("since 1988")) fail("Homepage is missing the remaining since 1988 mention");
if (!home.includes("Sutcliffe Trading")) fail("Homepage is missing Sutcliffe Trading");
if (home.includes("app.fpx.nz/stock") || home.includes("explore-fpx-sourcing")) fail("Homepage still links to a guest app route");
const bannedHome = [
  "unlock",
  "trade desk",
  "ticket queue",
  "benchmark",
  "account continuity",
  "Source timber your way",
  "Source New Zealand timber directly",
  "FPX Trade Portal",
  "Trade Login",
  "Apply for Trade Access",
  "Ask FPX",
  "direct to trade",
  "Working Stock",
  "WorkingStock",
  "Free Interstore",
  "Two ways to buy",
  "Two ways to start",
  "platform",
  "Order on account, or send us a request",
  "Independent merchant",
  "Independent merchants",
  "Send the size, grade, treatment",
  "Sign up for a trade account",
  "marketplace",
];
for (const banned of bannedHome) {
  if (home.toLowerCase().includes(banned.toLowerCase())) fail(`Homepage contains banned copy: ${banned}`);
}
if (/\bFIS\b/.test(home)) fail("Homepage still uses FIS as a delivery term");
if (home.includes("Construction3.png")) fail("Homepage outdoor cards still use mismatched timber photos");
if (home.includes("Export Buyers") || home.includes("Sample lines") || home.includes("90 x 45 SG8")) fail("Homepage still shows a removed buyer type or sample stock");
if (!home.includes("Volume pricing and specials") || !home.includes("Sutcliffe Trading since 1988") || !home.includes("Live stock or a quote") || !home.includes("Freight with your order") || home.includes("instead of a fixed single-packet price list") || !home.includes("domestic-truck-sawn-timber.jpg") || !home.includes("export-ocean-freight.jpg")) fail("Homepage value or freight updates missing");
if (home.includes(">Price<") || home.includes(">Ease<") || home.includes(">Speed<") || home.includes(">Trust<")) fail("Homepage still uses the old value strip headings");
if (!home.includes("across New Zealand or offshore")) fail("Homepage hero subheading missing domestic and export delivery");
if (home.includes("with NZ trade support from Sutcliffe Trading")) fail("Homepage hero still leads with Sutcliffe Trading");
if (home.includes("Send a request list.") || home.includes("mill-to-site deliveries")) fail("Homepage still shows the removed request banner or mill-to-site copy");
if (!home.includes('id="home-categories"') || !home.includes("data-category-photo")) fail("Homepage category photos are not wired to the category lookup");
if (home.includes("Manufacturing2.png") || home.includes("ConstructionUse1.png") || home.includes("app-manufacturing1.png") || home.includes("outdoor-steps.png") || home.includes("outdoor-boardwalk.png") || home.includes("outdoor-driveway-fence.png") || home.includes("outdoor-cedar-fence.png")) fail("Homepage category cards still use mismatched photos");
if (home.includes("stock-processed-remanufactured.webp") || home.includes("stock-premium-appearance.webp") || home.includes("stock-fencing-outdoor.webp") || home.includes("cca-h3-") || home.includes("george-cca-h3-timber.png")) fail("Homepage category cards still use mismatched stock fallback photos");
if ((home.match(/Make a request/g) ?? []).length < 2) fail("Domestic and export cards must both offer Make a request");
if (!home.includes('id="request-list-form"') || !home.includes('id="request-modal"') || !home.includes("/request-list.js")) fail("Homepage request list missing");
if (home.includes("On FPX this week") || home.includes('id="week-status"')) fail("Homepage still shows the On FPX this week card");
if (!home.includes("Manufacturing Grades") || home.includes("H1.2 Boron, pink")) fail("Homepage product groups or treatment legend is out of date");
if (!home.includes("See how FPX works") || home.includes("account-benefits")) fail("Homepage still repeats the How FPX works list");
if (!home.includes("Built for timber businesses in New Zealand and offshore.")) fail("Homepage audience heading missing");
if (/trade buyers/i.test(home)) fail("Homepage still refers to trade buyers");
if (/track every delivery|follow deliveries|Order and track in FPX/i.test(home)) fail("Homepage still claims delivery tracking");
if (home.includes("Public lines from live stock. Trade pricing stays on your account.")) fail("Homepage still shows the removed week-card line");
if (home.includes("cat-placeholder") || home.includes("outdoor-pegs-and-stakes.png")) fail("Homepage still uses a placeholder tile or an application photo");
if (home.includes('href="/fpx-sourcing"')) fail("Homepage still links How FPX works to /fpx-sourcing");
if (!home.includes('href="/how-fpx-works"')) fail("Homepage How FPX works link missing");
if (/aftercare/i.test(home)) fail("Homepage still says aftercare");
if (!home.includes("FPX at fpx.nz")) fail("Homepage FPX copy missing");
if (/\bportal\b|\bplatform\b/i.test(home)) fail("Homepage still says portal or platform");
if (!home.includes("Applications reviewed by our NZ team.")) fail("Homepage trade account approval copy missing");
if (/within one business day|one business day/i.test(home)) fail("Homepage still states an approval timeframe");
if (!home.includes("merchants-two-trucks-treated-yard.webp")) fail("Homepage Merchants photo missing");
const homeCss = await readFile(resolve(root, "public/home-v3.css"), "utf8");
if (!home.includes("george-footer") || !home.includes("Who we supply") || !home.includes("your New Zealand timber trading partner since 1988")) fail("Homepage footer is missing the shared V5 footer");
if (!homeCss.includes("#040E0E") || !homeCss.includes("#53C396") || !homeCss.includes("#F7F4EA")) fail("Homepage CSS is missing the 2026 brand palette");
if (/#0E2A1B|#143A26|#1F6B3A|#CDE9A0|#F5F4EC|#0A2115|#16241B/i.test(homeCss)) fail("Homepage CSS still uses off-brand colours");
if (!homeCss.includes("trust-icon") || !homeCss.includes("#0C251A") || !homeCss.includes("#53C396")) fail("Homepage value cards or forest palette missing");
const sourcingPage = await readFile(resolve(root, "content/redesign/fpx-sourcing.html"), "utf8");
if (/two ways to start/i.test(sourcingPage)) fail("FPX sourcing still uses Two ways to start");
if (/trade and export/i.test(sourcingPage) || /ongoing and export supply/i.test(sourcingPage)) fail("FPX sourcing still splits trade and export");
if (!sourcingPage.includes("Domestic and export")) fail("FPX sourcing domestic and export heading missing");
if (!sourcingPage.includes("Open a trade account for your business.")) fail("FPX sourcing trade account heading missing");
if (/follow orders|Follow the order/i.test(sourcingPage)) fail("FPX sourcing still uses follow-orders tracking copy");
if (/trade buyers/i.test(sourcingPage)) fail("FPX sourcing still refers to trade buyers");
if ((home.match(/<meta name="description"/g) ?? []).length !== 1) fail("Homepage must contain exactly one meta description");
const requestPage = await readFile(resolve(root, "content/redesign/make-a-request.html"), "utf8");
if (!home.includes("REQUEST LIST") || !home.includes("1. Add products") || !home.includes("/request-list.js") || !home.includes("/trade-account-form.js")) fail("Request modal search or delivery fields missing");
const requestJs = await readFile(resolve(root, "public/request-list.js"), "utf8");
if (!requestJs.includes("Add at least one product to continue.") || !requestJs.includes("aria-disabled") || !requestJs.includes("request-signup-host")) fail("Request list script is missing the disabled continue state or sign-up mount");
if (!home.includes('id="request-signup-host"')) fail("Request list sign-up host missing");
if (!requestJs.includes("We could not send your request. Please try again, or email support@fpx.nz.")) fail("Request list script still exposes raw network errors");
if (requestPage.includes("Choose a product type")) fail("Make a Request still asks to choose a product type");
if (!requestPage.includes("Untreated")) fail("Make a Request is missing untreated treatment");
if (!requestPage.includes("Requested delivery date (from)") || !requestPage.includes("Shanghai, China")) fail("Make a Request export delivery fields missing");
if (requestPage.includes("Latest acceptable delivery date") || requestPage.includes("Required delivery date")) fail("Make a Request still has split delivery dates");
if (requestPage.includes("mailto:")) fail("Make a Request must not use a mailto fallback");
if (requestPage.includes("Timber Range") || requestPage.includes('href="/timber"') || requestPage.includes('href="/fpx-sourcing"')) fail("Make a Request still uses Timber Range or the old How FPX works link");
if (!requestPage.includes('href="/products">Products') || !requestPage.includes('href="/how-fpx-works"')) fail("Make a Request footer links missing");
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
  if (text.includes("https://app.fpx.nz/sourcing-sign-up")) guestLinks.push(rel + " (old trade sign-up)");
}
if (offenders.length) fail(`raw.githubusercontent.com image URLs remain in ${offenders.join(", ")}`);
if (guestLinks.length) fail(`guest app links remain in ${guestLinks.join(", ")}`);
