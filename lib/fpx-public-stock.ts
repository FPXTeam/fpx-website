const BASE = "app5jIfgoCFGgXZHO";
const STOCK_TABLE = "tblx0DNLwNQ2ZEUCe";
const INCOMING_TABLE = "tblGTNf37j2MNa3rT";
const PRODUCT_TABLE = "tblVbaNsGgL8b5sNg";
const CATEGORY_TABLE = "tblcrc2yYJLfBic7v";

const PRODUCT_DESCRIPTION = "flddPrPPlBgChjmMq";
const PRODUCT_SHORT_DESCRIPTION = "fldusymfifMfXo0kG";
const PRODUCT_CATEGORIES = "fld2vdKKOm5MFGVMN";
const PRODUCT_GRADE = "fldpOoymRZhDGfnxi";
const PRODUCT_TREATMENT = "fldiNXNi5JN988Ovs";
const PRODUCT_PROFILE = "fldLtYbFXzH0IbhIr";
const PRODUCT_HIDE = "fldFUcQjcR9hgxLT2";
const PIECES_PHOTO = "fldKVIXipR2bBJgBv";
const LENGTHLESS_PHOTOS = "fldnWdUXaA6YwSU1e";
const PACKET_PHOTO = "fldbQShFn939HdUr6";
const CATEGORY_NAME = "fldpu6yOQ4X3f7mmd";
const CATEGORY_HIDE = "fldnjgsO1UqkmmWZI";

const PRODUCT_FIELDS = [
  PRODUCT_DESCRIPTION,
  PRODUCT_SHORT_DESCRIPTION,
  PRODUCT_CATEGORIES,
  PRODUCT_GRADE,
  PRODUCT_TREATMENT,
  PRODUCT_PROFILE,
  PRODUCT_HIDE,
  PIECES_PHOTO,
  LENGTHLESS_PHOTOS,
  PACKET_PHOTO,
];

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
  photoSource: "pieces" | "lengthless" | "packet" | "";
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

function flattenAttachments(value: unknown): unknown[] {
  if (!Array.isArray(value)) return value == null ? [] : [value];
  return value.flatMap((item) => flattenAttachments(item));
}

function attachmentUrl(value: unknown): string {
  for (const file of flattenAttachments(value)) {
    if (!file || typeof file !== "object") continue;
    const record = file as { url?: unknown; thumbnails?: { large?: { url?: unknown } } };
    const url = String(record.thumbnails?.large?.url || record.url || "");
    if (url.startsWith("https://")) return url;
  }
  return "";
}

function field(fields: Record<string, unknown>, ...names: string[]): unknown {
  for (const name of names) {
    if (fields[name] != null && fields[name] !== "") return fields[name];
  }
  return undefined;
}

export function productPhoto(fields: Record<string, unknown>): Pick<PublicProduct, "photo" | "photoSource"> {
  const pieces = attachmentUrl(fields[PIECES_PHOTO]);
  if (pieces) return { photo: pieces, photoSource: "pieces" };
  const lengthless = attachmentUrl(fields[LENGTHLESS_PHOTOS]);
  if (lengthless) return { photo: lengthless, photoSource: "lengthless" };
  const packet = attachmentUrl(fields[PACKET_PHOTO]);
  if (packet) return { photo: packet, photoSource: "packet" };
  return { photo: "", photoSource: "" };
}

function hiddenFlag(value: unknown): boolean {
  return value === true || value === 1 || value === "1";
}

function linkedIds(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.map((item) => String(item || "")).filter((item) => item.startsWith("rec"));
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

function publicProduct(record: AirtableRecord): PublicProduct | null {
  const fields = record.fields || {};
  if (hiddenFlag(fields[PRODUCT_HIDE])) return null;
  const title = clean(fields[PRODUCT_DESCRIPTION] || fields[PRODUCT_SHORT_DESCRIPTION]);
  if (!title) return null;
  const photo = productPhoto(fields);
  return {
    title,
    size: clean(fields[PRODUCT_PROFILE]),
    grade: clean(fields[PRODUCT_GRADE]),
    treatment: clean(fields[PRODUCT_TREATMENT]),
    photo: photo.photo,
    photoSource: photo.photoSource,
  };
}

export async function publicProducts(query: string): Promise<{ configured: boolean; products: PublicProduct[] }> {
  const q = query.replace(/["\\]/g, "").trim().toLowerCase().slice(0, 80);
  if (q.length < 2) return { configured: Boolean(process.env.AIRTABLE_TOKEN), products: [] };
  const records = await airtable(PRODUCT_TABLE, {
    filterByFormula: "NOT({Hide from Marketplace})",
    maxRecords: "100",
    pageSize: "100",
    returnFieldsByFieldId: "true",
    "fields[]": PRODUCT_FIELDS,
  }, 4);
  if (records === null) return { configured: false, products: [] };
  const products = records
    .map((record) => {
      const product = publicProduct(record);
      if (!product) return null;
      const fields = record.fields || {};
      const haystack = [product.title, clean(fields[PRODUCT_SHORT_DESCRIPTION]), product.size, product.grade, product.treatment].join(" ").toLowerCase();
      return haystack.includes(q) ? product : null;
    })
    .filter((product): product is PublicProduct => Boolean(product))
    .slice(0, 8);
  return { configured: true, products };
}

export async function publicCategoryPhotos(): Promise<{ configured: boolean; categories: CategoryPhoto[] }> {
  const [categoryRecords, productRecords] = await Promise.all([
    airtable(CATEGORY_TABLE, {
      filterByFormula: "NOT({Hide from Marketplace})",
      maxRecords: "100",
      pageSize: "100",
      returnFieldsByFieldId: "true",
      "fields[]": [CATEGORY_NAME, CATEGORY_HIDE],
    }, 2),
    airtable(PRODUCT_TABLE, {
      filterByFormula: "NOT({Hide from Marketplace})",
      maxRecords: "100",
      pageSize: "100",
      returnFieldsByFieldId: "true",
      "fields[]": PRODUCT_FIELDS,
    }, 4),
  ]);
  if (categoryRecords === null || productRecords === null) return { configured: false, categories: [] };
  const names = new Map<string, string>();
  for (const record of categoryRecords) {
    const fields = record.fields || {};
    if (hiddenFlag(fields[CATEGORY_HIDE])) continue;
    const name = clean(fields[CATEGORY_NAME]);
    if (name) names.set(record.id, name);
  }
  const best = new Map<string, CategoryPhoto>();
  const rank = (source: PublicProduct["photoSource"]) => source === "pieces" ? 3 : source === "lengthless" ? 2 : source === "packet" ? 1 : 0;
  for (const record of productRecords) {
    const fields = record.fields || {};
    if (hiddenFlag(fields[PRODUCT_HIDE])) continue;
    const photo = productPhoto(fields);
    if (!photo.photo) continue;
    for (const categoryId of linkedIds(fields[PRODUCT_CATEGORIES])) {
      const category = names.get(categoryId);
      if (!category) continue;
      const current = best.get(category);
      if (!current || rank(photo.photoSource) > rank(current.photoSource)) {
        best.set(category, { category, photo: photo.photo, photoSource: photo.photoSource });
      }
    }
  }
  return { configured: true, categories: [...best.values()] };
}
