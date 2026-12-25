import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const home = await readFile(resolve(root, "public/george-seamless.html"), "utf8");
const groups = await readFile(resolve(root, "components/master-products.tsx"), "utf8");

const expected = {
  "Manufacturing Grades": "/manufacturing#manufacturing-grades",
  "Structural (Stress Graded)": "/building-construction#structural-stress-graded",
  "Ceiling Batten": "/building-construction#ceiling-batten",
  Mouldings: "/cladding-mouldings#mouldings",
  Fascia: "/cladding-mouldings#fascia",
  Weatherboard: "/cladding-mouldings#weatherboard",
  "Scaffolding Timber": "/building-construction#scaffolding-timber",
  Retaining: "/outdoor-landscaping#retaining",
  Posts: "/outdoor-landscaping#posts",
  Decking: "/outdoor-landscaping#decking",
  Rails: "/outdoor-landscaping#rails",
  Palings: "/outdoor-landscaping#palings",
  Fencing: "/outdoor-landscaping#fencing",
  Pegs: "/outdoor-landscaping#pegs",
  "House Piles": "/building-construction#house-piles",
  Roundwood: "/outdoor-landscaping#roundwood",
  "Sleepers, Squares and Beams": "/outdoor-landscaping#sleepers-squares-and-beams",
  Balustrades: "/building-construction#balustrades",
  Screening: "/outdoor-landscaping#screening",
  "Trellis Batten": "/outdoor-landscaping#trellis-batten",
  Dunnage: "/dunnage#dunnage",
};

const cards = [...home.matchAll(/class="category-chip" href="([^"]+)" data-category-photo="([^"]+)"/g)];
if (cards.length !== 21) {
  throw new Error(`Expected 21 homepage category cards, found ${cards.length}`);
}

const routes = new Set(["/manufacturing", "/building-construction", "/cladding-mouldings", "/outdoor-landscaping", "/dunnage"]);
for (const [, href, name] of cards) {
  if (expected[name] !== href) throw new Error(`${name} links to ${href}, expected ${expected[name]}`);
  const [route, anchor] = href.split("#");
  if (!routes.has(route) || !anchor) throw new Error(`${name} does not resolve to a group route and anchor`);
  if (!groups.includes(`"${name}"`) && !groups.includes(name)) {
    throw new Error(`${name} is missing from the group page category lists`);
  }
}

if (!groups.includes('id="range"') || !groups.includes("id={category.toLowerCase()")) {
  throw new Error("Group pages are missing range anchors");
}
if (!groups.includes('id="kickboards"')) {
  throw new Error("Building and Construction is missing the kickboards hash alias");
}
if (home.includes("Kickboards") || groups.includes('"Kickboards"')) {
  throw new Error("Public category lists still use the Kickboards name");
}

console.log(`Checked ${cards.length} homepage category links and anchors.`);
