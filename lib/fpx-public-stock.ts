const BASE = "app5jIfgoCFGgXZHO";
const STOCK_TABLE = "tblx0DNLwNQ2ZEUCe";
const INCOMING_TABLE = "tblGTNf37j2MNa3rT";
const PRODUCT_TABLE = "tblVbaNsGgL8b5sNg";

const PIECES_PHOTO = "fldKVIXipR2bBJgBv";
const LENGTHLESS_PHOTOS = "fldnWdUXaA6YwSU1e";
const PACKET_PHOTO = "fldbQShFn939HdUr6";

const BLOCKED = /supplier|vendor|mill|margin|markup|buy price|cost price|sell price|\$\s?\d/i;

export type PublicLine = {
  title: string;
  length: string;
  grade: string;
  treatment: string;
  availability: string;
  tone: "h12" | "h3" | "untreated";
};

export type PublicProduct = {
  title: string;
  size: string;
  grade: string;
  treatment: string;
  photo: string;
  photoSource: "Pieces Photo" | "Lengthless Product Photos" | "Packet Photo" | "";
};

export type CategoryPhoto = {
  category: string;
  photo: string;
  photoSource: PublicProduct["photoSource"];
};

type AirtableRecord = { id: string; fields?: Record<string, unknown> };

type Candidate = PublicLine & {
  key: string;
  category: string;
  rank: number;
};

function clean(value: unknown): string {
  const raw = Array.isArray(value) ? value.map(clean).filter(Boolean).join(", ") : value == null ? "" : typeof value === "object" && value && "name" in value ? String((value as { name?: unknown }).name || "") : String(value);
  const text = raw.replace(/[\u2014\u2013]/g, "-").replace(/\s+/g, " ").trim();
  if (!text || BLOCKED.test(text)) return "";
  return text.slice(0, 180);
}

function tone(treatment: string): PublicLine["tone"] {
  const value = treatment.toLowerCase();
  if (value.includes("h1.2") || value.includes("boron")) return "h12";
  if (/h3|h4|h5|h6|cca|mca/.test(value)) return "h3";
  return "untreated";
}

function attachmentUrl(value: unknown): string {
  if (!Array.isArray(value) || !value.length) return "";
  const file = value[0];
  if (!file || typeof file !== "object") return "";
  const record = file as { url?: unknown; thumbnails?: { large?: { url?: unknown }; full?: { url?: unknown } } };
  const url = String(record.thumbnails?.large?.url || record.thumbnails?.full?.url || record.url || "");
  return url.startsWith("https://") ? url : "";
}

function field(fields: Record<string, unknown>, ...names: string[]): unknown {
  for (const name of names) {
    if (fields[name] != null && fields[name] !== "") return fields[name];
  }
  return undefined;
}

export function productPhoto(fields: Record<string, unknown>): Pick<PublicProduct, "photo" | "photoSource"> {
  const pieces = attachmentUrl(field(fields, PIECES_PHOTO, "Pieces Photo"));
  if (pieces) return { photo: pieces, photoSource: "Pieces Photo" };
  const lengthless = attachmentUrl(field(fields, LENGTHLESS_PHOTOS, "Lengthless Product Photos"));
  if (lengthless) return { photo: lengthless, photoSource: "Lengthless Product Photos" };
  const packet = attachmentUrl(field(fields, PACKET_PHOTO, "Packet Photo"));
  if (packet) return { photo: packet, photoSource: "Packet Photo" };
  return { photo: "", photoSource: "" };
}

function stripLength(title: string): string {
  return title
    .replace(/\b\d+(?:\.\d+)?\s*(?:m|lm|metres?|meters?)\b/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function baseProductKey(fields: Record<string, unknown>, title: string, grade: string, treatment: string): string {
  const linked = field(fields, "Lengthless Product", "Lengthless Product ID", "Base Product");
  const linkedId = Array.isArray(linked) ? clean(linked[0]) : clean(linked);
  if (linkedId) return linkedId.toLowerCase();
  const size = clean(field(fields, "Nominal Size", "Size"));
  return [stripLength(title), size, grade, treatment].filter(Boolean).join("|").toLowerCase();
}

function categoryOf(fields: Record<string, unknown>, title: string, grade: string): string {
  const named = clean(field(
    fields,
    "Category (from Product)",
    "Product Category (from Product)",
    "FPX Category (from Product)",
    "Category",
    "Product Category",
    "FPX Category",
    "Website Category",
  ));
  if (named) return named;
  const hay = `${title} ${grade}`.toLowerCase();
  const rules: [RegExp, string][] = [
    [/dunnage/, "Dunnage"],
    [/weatherboard|bevelback|rusticated|shiplap weather/, "Weatherboard"],
    [/moulding|molding|scotia|architrave/, "Mouldings"],
    [/fascia/, "Fascia"],
    [/kickboard/, "Kickboards"],
    [/ceiling batten|tile batten/, "Ceiling Batten"],
    [/trellis/, "Trellis Batten"],
    [/balustrade/, "Balustrades"],
    [/screening|screen board/, "Screening"],
    [/house pile|\bpiles?\b/, "House Piles"],
    [/roundwood|strainer/, "Roundwood"],
    [/sleeper|square|beam/, "Sleepers, Squares and Beams"],
    [/retaining/, "Retaining"],
    [/deck/, "Decking"],
    [/paling|picket/, "Palings"],
    [/rail/, "Rails"],
    [/peg|stake/, "Pegs"],
    [/\bposts?\b/, "Posts"],
    [/fenc/, "Fencing"],
    [/\bsg\s?\d+|structural|framing|2frame/, "Structural (Stress Graded)"],
    [/merch|industrial|clear|dressing|cuttings|manufactur/, "Manufacturing Grades"],
  ];
  for (const [pattern, label] of rules) {
    if (pattern.test(hay)) return label;
  }
  return grade || "Other";
}

async function airtablePage(table: string, params: Record<string, string | string[]>): Promise<{ records: AirtableRecord[]; offset?: string } | null> {
  const token = process.env.AIRTABLE_TOKEN;
  if (!token) return null;
  const url = new URL(`https://api.airtable.com/v0/${BASE}/${table}`);
  for (const [key, value] of Object.entries(params)) {
    for (const item of Array.isArray(value) ? value : [value]) url.searchParams.append(key, item);
  }
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
    next: { revalidate: 120 },
  });
  if (!response.ok) {
    console.error("FPX public stock request failed", response.status);
    return null;
  }
  const data = (await response.json()) as { records?: AirtableRecord[]; offset?: string };
  return { records: data.records || [], offset: data.offset };
}

async function airtable(table: string, params: Record<string, string | string[]>, pages = 1): Promise<AirtableRecord[] | null> {
  const records: AirtableRecord[] = [];
  let offset = "";
  for (let page = 0; page < pages; page += 1) {
    const query = { ...params };
    if (offset) query.offset = offset;
    const result = await airtablePage(table, query);
    if (result === null) return null;
    records.push(...result.records);
    if (!result.offset) break;
    offset = result.offset;
  }
  return records;
}

async function airtableFields(table: string, params: Record<string, string | string[]>, pages = 1): Promise<AirtableRecord[] | null> {
  const first = await airtable(table, params, pages);
  if (first !== null) return first;
  const fallback = { ...params };
  delete fallback["fields[]"];
  return airtable(table, fallback, pages);
}

function lineFromStock(record: AirtableRecord, availabilityLabel?: string): Candidate | null {
  const fields = record.fields || {};
  const title = clean(fields["Catalogue Product Specification"] || fields["Product Description"]);
  const treatment = clean(fields["Treatment (from Product)"] || fields["Treatment"]);
  const grade = clean(fields["Grade (from Product)"] || fields["Grade"]);
  const length = clean(fields["Catalogue Length"] || fields["Length m"]);
  const availability = clean(availabilityLabel || fields["Catalogue Availability"]);
  if (!title) return null;
  return {
    title: stripLength(title) || title,
    length,
    grade,
    treatment,
    availability,
    tone: tone(treatment),
    key: baseProductKey(fields, title, grade, treatment),
    category: categoryOf(fields, title, grade),
    rank: Number(fields["Packets Available to Add"] || 0),
  };
}

function dedupe(lines: Candidate[]): Candidate[] {
  const best = new Map<string, Candidate>();
  for (const line of lines) {
    const current = best.get(line.key);
    if (!current || line.rank > current.rank) best.set(line.key, line);
  }
  return [...best.values()];
}

function diversify(lines: Candidate[], limit = 4): PublicLine[] {
  const groups = new Map<string, Candidate[]>();
  for (const line of lines) {
    const list = groups.get(line.category) || [];
    list.push(line);
    groups.set(line.category, list);
  }
  const categories = [...groups.keys()];
  const picked: Candidate[] = [];
  let progressed = true;
  while (picked.length < limit && progressed) {
    progressed = false;
    for (const category of categories) {
      const next = groups.get(category)?.shift();
      if (!next) continue;
      picked.push(next);
      progressed = true;
      if (picked.length === limit) break;
    }
  }
  return picked.map(({ title, length, grade, treatment, availability, tone: lineTone }) => ({
    title,
    length,
    grade,
    treatment,
    availability,
    tone: lineTone,
  }));
}

function collapseLengths(lines: Candidate[]): Candidate[] {
  const counts = new Map<string, number>();
  for (const line of lines) counts.set(line.key, (counts.get(line.key) || 0) + 1);
  return dedupe(lines).map((line) => ({
    ...line,
    length: (counts.get(line.key) || 0) > 1 ? "" : line.length,
  }));
}

async function liveLines(formula: string, sortField: string, direction: "asc" | "desc"): Promise<PublicLine[] | null> {
  const records = await airtableFields(STOCK_TABLE, {
    filterByFormula: formula,
    maxRecords: "100",
    pageSize: "100",
    "sort[0][field]": sortField,
    "sort[0][direction]": direction,
    "fields[]": [
      "Catalogue Product Specification",
      "Catalogue Length",
      "Catalogue Availability",
      "Grade (from Product)",
      "Treatment (from Product)",
      "Packets Available to Add",
      "Category (from Product)",
      "Product Category (from Product)",
      "Lengthless Product",
      "Nominal Size",
    ],
  }, 3);
  if (records === null) return null;
  const lines = records.map((record) => lineFromStock(record)).filter((line): line is Candidate => Boolean(line));
  return diversify(collapseLengths(lines));
}

async function incomingLines(): Promise<PublicLine[] | null> {
  const rows = await airtable(INCOMING_TABLE, {
    maxRecords: "100",
    pageSize: "100",
    "sort[0][field]": "Expected within days",
    "sort[0][direction]": "asc",
    "fields[]": ["FPX Product ID", "Length m", "Incoming packets", "Expected within days"],
  }, 2);
  if (rows === null) return null;
  const usable = rows.filter((row) => Number(row.fields?.["Incoming packets"] || 0) > 0 && clean(row.fields?.["FPX Product ID"]).startsWith("rec"));
  const ids = [...new Set(usable.map((row) => clean(row.fields?.["FPX Product ID"])))];
  if (!ids.length) return [];
  const products: AirtableRecord[] = [];
  for (let index = 0; index < ids.length; index += 40) {
    const slice = ids.slice(index, index + 40);
    const batch = await airtableFields(PRODUCT_TABLE, {
      filterByFormula: `OR(${slice.map((id) => `RECORD_ID()='${id}'`).join(",")})`,
      "fields[]": ["Product Description", "Nominal Size", "Grade", "Treatment", "Category", "Product Category", "Lengthless Product"],
    });
    if (batch === null) return null;
    products.push(...batch);
  }
  const byId = new Map(products.map((product) => [product.id, product]));
  const lines: Candidate[] = [];
  for (const row of usable) {
    const product = byId.get(clean(row.fields?.["FPX Product ID"]));
    if (!product) continue;
    const packets = Number(row.fields?.["Incoming packets"] || 0);
    const days = Number(row.fields?.["Expected within days"] || 0);
    const availability = packets > 0 ? `${packets} packet${packets === 1 ? "" : "s"} incoming${days > 0 ? `, within ${days} days` : ""}` : "";
    const fields = {
      ...(product.fields || {}),
      "Catalogue Length": row.fields?.["Length m"] ? `${row.fields["Length m"]}m` : "",
      "Packets Available to Add": packets,
    };
    const line = lineFromStock({ id: row.id, fields }, availability);
    if (line) lines.push({ ...line, rank: days > 0 ? 1000 - days : packets });
  }
  return diversify(collapseLengths(lines));
}

export async function publicWeek() {
  const [stock, specials, incoming] = await Promise.all([
    liveLines("AND({Status}='Live',{Packets Available to Add}>0,{Specials Filter Flag}=0)", "Packets Available to Add", "desc"),
    liveLines("AND({Status}='Live',{Packets Available to Add}>0,{Specials Filter Flag}=1)", "Packets Available to Add", "desc"),
    incomingLines(),
  ]);
  if (stock === null || specials === null || incoming === null) {
    return { configured: false, stock: [] as PublicLine[], specials: [] as PublicLine[], incoming: [] as PublicLine[] };
  }
  return { configured: true, stock, specials, incoming };
}

function publicProduct(record: AirtableRecord): (PublicProduct & { category: string }) | null {
  const fields = record.fields || {};
  const title = clean(fields["Product Description"]);
  if (!title) return null;
  const photo = productPhoto(fields);
  return {
    title,
    size: clean(fields["Nominal Size"]),
    grade: clean(fields["Grade"]),
    treatment: clean(fields["Treatment"]),
    photo: photo.photo,
    photoSource: photo.photoSource,
    category: categoryOf(fields, title, clean(fields["Grade"])),
  };
}

export async function publicProducts(query: string): Promise<{ configured: boolean; products: PublicProduct[] }> {
  const q = query.replace(/["\\]/g, "").trim().toLowerCase().slice(0, 80);
  if (q.length < 2) return { configured: Boolean(process.env.AIRTABLE_TOKEN), products: [] };
  const formula = `AND({Approved}=1,OR({Hide from Marketplace}=0,{Hide from Marketplace}=BLANK()),FIND("${q}",LOWER({Product Description}&" "&{Nominal Size}&" "&{Grade}&" "&{Treatment})))`;
  const records = await airtableFields(PRODUCT_TABLE, {
    filterByFormula: formula,
    maxRecords: "8",
    "fields[]": ["Product Description", "Nominal Size", "Grade", "Treatment", "Category", "Product Category", PIECES_PHOTO, LENGTHLESS_PHOTOS, PACKET_PHOTO],
  });
  if (records === null) return { configured: false, products: [] };
  if (records[0]?.fields) console.error("FPX product fields", Object.keys(records[0].fields).join(" | "));
  const products = records
    .map((record) => publicProduct(record))
    .filter((product): product is PublicProduct & { category: string } => Boolean(product))
    .map(({ category: _category, ...product }) => product);
  return { configured: true, products };
}

export async function publicCategoryPhotos(): Promise<{ configured: boolean; categories: CategoryPhoto[] }> {
  const records = await airtableFields(PRODUCT_TABLE, {
    filterByFormula: "AND({Approved}=1,OR({Hide from Marketplace}=0,{Hide from Marketplace}=BLANK()))",
    maxRecords: "100",
    pageSize: "100",
    "fields[]": ["Product Description", "Grade", "Category", "Product Category", PIECES_PHOTO, LENGTHLESS_PHOTOS, PACKET_PHOTO],
  }, 5);
  if (records === null) return { configured: false, categories: [] };
  const best = new Map<string, CategoryPhoto>();
  const rank = (source: PublicProduct["photoSource"]) => source === "Pieces Photo" ? 3 : source === "Lengthless Product Photos" ? 2 : source === "Packet Photo" ? 1 : 0;
  for (const record of records) {
    const product = publicProduct(record);
    if (!product?.photo || !product.category) continue;
    const current = best.get(product.category);
    if (!current || rank(product.photoSource) > rank(current.photoSource)) {
      best.set(product.category, { category: product.category, photo: product.photo, photoSource: product.photoSource });
    }
  }
  return { configured: true, categories: [...best.values()] };
}
