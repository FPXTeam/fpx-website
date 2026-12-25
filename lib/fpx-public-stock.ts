import { createHash } from "crypto";
import sharp from "sharp";
import { categoryFallbackPhoto } from "@/data/product-category-images";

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
const LENGTHLESS_LINK = "fldeviysKgAnKqWRF";
const PACKET_PHOTO = "fldbQShFn939HdUr6";
const CATEGORY_NAME = "fldpu6yOQ4X3f7mmd";
const CATEGORY_HIDE = "fldnjgsO1UqkmmWZI";
const CATEGORY_LOOKUP_PHOTOS = "fldzILabYjJIsAvSE";
const CATEGORY_PICTURE = "fldR0dgC4ONIXesiK";
const CATEGORY_PACKET_PHOTOS = "fldIWiZhkxZrSganr";
const CATEGORY_END_USE_PHOTOS = "fldlcxPE4mFL8a9Rw";
const CATEGORY_CARD_MIN = 400;
const BLOCKED_CATEGORY_ATTACHMENTS = new Set([
  "attRnGCMnkllziJyg",
  "attpTnyVqdmvgHSYB",
]);
const APPROVED_CATEGORY_ATTACHMENTS: Record<string, string[]> = {
  Roundwood: ["att9pl0OJlm69DFrH"],
  Palings: ["atttb5p9Rj2UfvFtJ"],
  Fencing: ["attPA35n06QdgWgDT"],
  Weatherboard: ["attmjgDK2EXTnTvPF"],
  Screening: ["attV4Kqcd5nVBOYFx"],
};
const CATEGORY_VIEW = "viwsgVZccnZDVgjln";
const LENGTHLESS_TABLE = "tblZXa1daGeeZeDkp";
const LENGTHLESS_POST_EDIT = "flds60Q1m704okhVy";
const LENGTHLESS_PHOTOS_FIELD = "fldNmSsakbCnXDN2m";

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
  LENGTHLESS_LINK,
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
  photo: string;
};

export type PublicProduct = {
  id: string;
  title: string;
  size: string;
  grade: string;
  treatment: string;
  category: string;
  photo: string;
  photoSource: "pieces" | "lengthless" | "packet" | "";
};

export type CatalogueProduct = {
  id: string;
  title: string;
  size: string;
  grade: string;
  treatment: string;
  category: string;
  group: string;
  photo: string;
};

export type CategoryPhoto = {
  category: string;
  photo: string;
  photos: string[];
  labels: string[];
  photoSource: PublicProduct["photoSource"];
};

type AirtableRecord = { id: string; fields?: Record<string, unknown> };

type Candidate = PublicLine & {
  key: string;
  category: string;
  rank: number;
  productId: string;
};

type PhotoChoice = {
  photo: string;
  photoSource: PublicProduct["photoSource"];
  attachmentId: string;
};

type ProductPhotoIndex = {
  byId: Map<string, string>;
  byTitle: Map<string, string>;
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
  if (value == null) return [];
  if (Array.isArray(value)) return value.flatMap((item) => flattenAttachments(item));
  if (typeof value === "object") {
    const record = value as { valuesByLinkedRecordId?: Record<string, unknown>; url?: unknown };
    if (record.valuesByLinkedRecordId) return flattenAttachments(Object.values(record.valuesByLinkedRecordId));
    if (record.url) return [value];
  }
  return [];
}

function httpsUrl(value: unknown): string {
  const url = String(value || "");
  return url.startsWith("https://") ? url : "";
}

function attachmentChoices(value: unknown): { url: string; id: string; width: number; height: number }[] {
  const choices: { url: string; id: string; width: number; height: number }[] = [];
  for (const file of flattenAttachments(value)) {
    if (!file || typeof file !== "object") continue;
    const record = file as {
      id?: unknown;
      url?: unknown;
      width?: unknown;
      height?: unknown;
      thumbnails?: {
        full?: { url?: unknown; width?: unknown; height?: unknown };
        large?: { url?: unknown; width?: unknown; height?: unknown };
      };
    };
    const full = record.thumbnails?.full;
    const large = record.thumbnails?.large;
    const fullUrl = httpsUrl(full?.url);
    const raw = httpsUrl(record.url);
    const largeUrl = httpsUrl(large?.url);
    const largeWidth = Number(large?.width || 0);
    const largeHeight = Number(large?.height || 0);
    const largeIsSharp = Boolean(largeUrl) && largeWidth >= 512 && largeHeight >= 500;
    const url = raw || fullUrl || (largeIsSharp ? largeUrl : "");
    if (!url) continue;
    const width = Number(record.width || full?.width || (url === largeUrl ? largeWidth : 0) || 0);
    const height = Number(record.height || full?.height || (url === largeUrl ? largeHeight : 0) || 0);
    choices.push({ url, id: String(record.id || url), width, height });
  }
  return choices;
}

function sharpEnough(choice: { width: number; height: number }): boolean {
  if (!choice.width && !choice.height) return true;
  return Math.max(choice.width, choice.height) >= 500;
}

function field(fields: Record<string, unknown>, ...names: string[]): unknown {
  for (const name of names) {
    if (fields[name] != null && fields[name] !== "") return fields[name];
  }
  return undefined;
}

function photoChoice(fields: Record<string, unknown>, sharpOnly = false, postEdit?: unknown): PhotoChoice {
  const options: [unknown, PublicProduct["photoSource"]][] = [
    [fields[PIECES_PHOTO], "pieces"],
    [fields[LENGTHLESS_PHOTOS], "lengthless"],
    [postEdit, "lengthless"],
    [fields[PACKET_PHOTO], "packet"],
  ];
  for (const [value, photoSource] of options) {
    for (const choice of attachmentChoices(value)) {
      if (!choice.url) continue;
      if (sharpOnly && !sharpEnough(choice)) continue;
      return { photo: choice.url, photoSource, attachmentId: choice.id };
    }
  }
  return { photo: "", photoSource: "", attachmentId: "" };
}

function customerFacing(value: string): string {
  const text = value.trim();
  if (!text || /^not sur/i.test(text)) return "";
  return text;
}

function timberFallback(): string {
  return "/images/timber-thumb.svg";
}

export function productPhoto(fields: Record<string, unknown>): Pick<PublicProduct, "photo" | "photoSource"> {
  const choice = photoChoice(fields);
  return { photo: choice.photo, photoSource: choice.photoSource };
}

function normaliseTitle(value: string): string {
  return stripLength(value).toLowerCase().replace(/[^a-z0-9+]+/g, " ").trim();
}

function stockAvailability(fields: Record<string, unknown>): string {
  const packets = Number(fields["Packets Available to Add"] || 0);
  const label = clean(fields["Catalogue Availability"]);
  if (packets >= 99 || /^99\+?\s*packets?\b/i.test(label)) return "Available now";
  return label;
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
  const size = clean(field(fields, "Nominal Size", "Size (from Product)", "Size"));
  return [stripLength(title), size, grade, treatment].filter(Boolean).join("|").toLowerCase();
}

function categoryOf(fields: Record<string, unknown>, title: string, grade: string): string {
  const named = clean(field(
    fields,
    "Categories (from Product)",
    "Categories",
    "FPX Category (from Product)",
    "Category",
    "Product Category",
    "FPX Category",
    "Website Category",
  ));
  if (named) return canonicalCategoryName(named);
  const hay = `${title} ${grade}`.toLowerCase();
  const rules: [RegExp, string][] = [
    [/dunnage/, "Dunnage"],
    [/weatherboard|bevelback|rusticated|shiplap weather/, "Weatherboard"],
    [/moulding|molding|scotia|architrave/, "Mouldings"],
    [/fascia/, "Fascia"],
    [/kickboard|scaffold|sole\s?board|toe\s?board/, "Scaffolding Timber"],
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
    next: { revalidate: 300 },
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
  return airtable(table, params, pages);
}

function lineFromStock(record: AirtableRecord, availabilityLabel?: string): Candidate | null {
  const fields = record.fields || {};
  const title = clean(fields["Catalogue Product Specification"] || fields["Product Description"]);
  const treatment = clean(fields["Treatment (from Product)"] || fields["Treatment"]);
  const grade = clean(fields["Grade (from Product)"] || fields["Grade"]);
  const length = clean(fields["Catalogue Length"] || fields["Length m"]);
  const availability = availabilityLabel ? clean(availabilityLabel) : stockAvailability(fields);
  if (!title) return null;
  return {
    title: stripLength(title) || title,
    length,
    grade,
    treatment,
    availability,
    tone: tone(treatment),
    photo: "",
    key: baseProductKey(fields, title, grade, treatment),
    category: categoryOf(fields, title, grade),
    rank: Number(fields["Packets Available to Add"] || 0),
    productId: "",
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

function diversify(lines: Candidate[], limit = 4): Candidate[] {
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
  return picked;
}

function publicLine(line: Candidate): PublicLine {
  return {
    title: line.title,
    length: line.length,
    grade: line.grade,
    treatment: line.treatment,
    availability: line.availability,
    tone: line.tone,
    photo: line.photo,
  };
}

function rememberLine(line: Candidate, usedKeys: Set<string>, usedCategories: Set<string>) {
  usedKeys.add(line.key);
  usedKeys.add(`title:${normaliseTitle(line.title)}`);
  if (line.category) usedCategories.add(line.category);
}

function alreadyShown(line: Candidate, usedKeys: Set<string>): boolean {
  return usedKeys.has(line.key) || usedKeys.has(`title:${normaliseTitle(line.title)}`);
}

function pickAcrossTabs(lines: Candidate[], usedKeys: Set<string>, usedCategories: Set<string>, limit = 4): PublicLine[] {
  const available = collapseLengths(lines).filter((line) => !alreadyShown(line, usedKeys));
  const fresh = available.filter((line) => !usedCategories.has(line.category));
  const picked = diversify(fresh, limit);
  if (picked.length < limit) {
    const taken = new Set(picked.map((line) => line.key));
    picked.push(...diversify(available.filter((line) => !taken.has(line.key)), limit - picked.length));
  }
  for (const line of picked) rememberLine(line, usedKeys, usedCategories);
  return picked.map(publicLine);
}

async function loadProductPhotos(): Promise<ProductPhotoIndex> {
  const records = await airtable(PRODUCT_TABLE, {
    filterByFormula: "NOT({Hide from Marketplace})",
    pageSize: "100",
    returnFieldsByFieldId: "true",
    "fields[]": PRODUCT_FIELDS,
  }, 20);
  const byId = new Map<string, string>();
  const byTitle = new Map<string, string>();
  if (!records) return { byId, byTitle };
  for (const record of records) {
    const fields = record.fields || {};
    if (hiddenFlag(fields[PRODUCT_HIDE])) continue;
    const photo = productPhoto(fields).photo;
    if (!photo) continue;
    byId.set(record.id, photo);
    const title = normaliseTitle(clean(fields[PRODUCT_DESCRIPTION] || fields[PRODUCT_SHORT_DESCRIPTION]));
    if (title && !byTitle.has(title)) byTitle.set(title, photo);
  }
  return { byId, byTitle };
}

async function fillMissingPhotos(index: ProductPhotoIndex, lines: Candidate[]): Promise<ProductPhotoIndex> {
  const missing = [...new Set(lines.map((line) => line.productId).filter((id) => id.startsWith("rec") && !index.byId.has(id)))];
  if (!missing.length) return index;
  for (let offset = 0; offset < missing.length; offset += 40) {
    const slice = missing.slice(offset, offset + 40);
    const records = await airtable(PRODUCT_TABLE, {
      filterByFormula: `OR(${slice.map((id) => `RECORD_ID()='${id}'`).join(",")})`,
      pageSize: "100",
      returnFieldsByFieldId: "true",
      "fields[]": PRODUCT_FIELDS,
    }, 1);
    if (!records) continue;
    for (const record of records) {
      const fields = record.fields || {};
      const photo = productPhoto(fields).photo;
      if (!photo) continue;
      index.byId.set(record.id, photo);
      const title = normaliseTitle(clean(fields[PRODUCT_DESCRIPTION] || fields[PRODUCT_SHORT_DESCRIPTION]));
      if (title && !index.byTitle.has(title)) index.byTitle.set(title, photo);
    }
  }
  return index;
}

function photoForLine(fields: Record<string, unknown>, title: string, index: ProductPhotoIndex, productId = ""): string {
  if (productId && index.byId.has(productId)) return index.byId.get(productId) || "";
  const linked = field(fields, "Lengthless Product", "Lengthless Product ID", "FPX Product", "FPX Product ID", "Product");
  const linkedId = Array.isArray(linked) ? clean(linked[0]) : clean(linked);
  if (linkedId.startsWith("rec") && index.byId.has(linkedId)) return index.byId.get(linkedId) || "";
  return index.byTitle.get(normaliseTitle(title)) || "";
}

function collapseLengths(lines: Candidate[]): Candidate[] {
  const counts = new Map<string, number>();
  for (const line of lines) counts.set(line.key, (counts.get(line.key) || 0) + 1);
  return dedupe(lines).map((line) => ({
    ...line,
    length: (counts.get(line.key) || 0) > 1 ? "" : line.length,
  }));
}

async function liveLines(formula: string, sortField: string, direction: "asc" | "desc"): Promise<Candidate[] | null> {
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
      "Categories (from Product)",
      "Size (from Product)",
    ],
  }, 3);
  if (records === null) return null;
  const lines: Candidate[] = [];
  for (const record of records) {
    const line = lineFromStock(record);
    if (!line) continue;
    const fields = record.fields || {};
    const linked = field(fields, "Lengthless Product", "FPX Product", "FPX Product ID", "Product");
    const productId = Array.isArray(linked) ? clean(linked[0]) : clean(linked);
    lines.push({ ...line, productId: productId.startsWith("rec") ? productId : "" });
  }
  return lines;
}

async function incomingLines(): Promise<Candidate[] | null> {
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
      "fields[]": ["Product Description", "Nominal Size", "Grade", "Treatment", "Categories", "Lengthless Product Photos"],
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
    if (line) lines.push({ ...line, productId: product.id, rank: days > 0 ? 1000 - days : packets });
  }
  return lines;
}

function withPhotos(lines: Candidate[], index: ProductPhotoIndex): Candidate[] {
  return lines.map((line) => ({
    ...line,
    photo: photoForLine({}, line.title, index, line.productId) || timberFallback(),
  }));
}

export async function publicWeek() {
  const [stock, specials, incoming, photos] = await Promise.all([
    liveLines("AND({Status}='Live',{Packets Available to Add}>0,{Specials Filter Flag}=0)", "Packets Available to Add", "desc"),
    liveLines("AND({Status}='Live',{Packets Available to Add}>0,{Specials Filter Flag}=1)", "Packets Available to Add", "desc"),
    incomingLines(),
    loadProductPhotos(),
  ]);
  if (stock === null || specials === null || incoming === null) {
    return { configured: false, stock: [] as PublicLine[], specials: [] as PublicLine[], incoming: [] as PublicLine[] };
  }
  const photoIndex = await fillMissingPhotos(photos, [...stock, ...incoming, ...specials]);
  const usedKeys = new Set<string>();
  const usedCategories = new Set<string>();
  return {
    configured: true,
    stock: pickAcrossTabs(withPhotos(stock, photoIndex), usedKeys, usedCategories),
    incoming: pickAcrossTabs(withPhotos(incoming, photoIndex), usedKeys, usedCategories),
    specials: pickAcrossTabs(withPhotos(specials, photoIndex), usedKeys, usedCategories),
  };
}

const CATEGORY_SEARCH_ALIASES: Record<string, string[]> = {
  "Manufacturing Grades": ["manufacturing", "manufacturing grades", "merch", "industrial", "clear"],
  "Structural (Stress Graded)": ["structural", "stress graded", "framing", "sg8", "2frame"],
  "Ceiling Batten": ["ceiling batten", "ceiling battens", "tile batten"],
  Mouldings: ["moulding", "mouldings", "molding", "moldings", "architrave", "scotia", "quad", "cornice", "eaves mould", "scriber"],
  Fascia: ["fascia"],
  Weatherboard: ["weatherboard", "weatherboards", "bevelback", "rusticated"],
  "Scaffolding Timber": ["kickboard", "kickboards", "kick board", "scaffold", "scaffolding", "scaffolding timber", "scaffold plank", "scaffold planks", "soleboard", "soleboards", "sole board", "toe board", "toe boards"],
  Retaining: ["retaining", "retain"],
  Posts: ["post", "posts"],
  Decking: ["decking", "deck", "griptread"],
  Rails: ["rail", "rails"],
  Palings: ["paling", "palings", "picket"],
  Fencing: ["fencing", "fence", "fence cap"],
  Pegs: ["peg", "pegs"],
  "House Piles": ["house pile", "house piles", "pile", "piles"],
  Roundwood: ["roundwood", "round wood", "strainer", "half round", "quarter round", "deer post", "round post"],
  "Sleepers, Squares and Beams": ["sleeper", "sleepers", "square", "squares", "beam", "beams"],
  Balustrades: ["balustrade", "balustrades"],
  Screening: ["screening", "screen", "screens"],
  "Trellis Batten": ["trellis", "trellis batten", "trellis battens"],
  Dunnage: ["dunnage", "ispm", "ispm15"],
};

const CATEGORY_NAME_ALIASES: Record<string, string> = {
  Kickboards: "Scaffolding Timber",
};

const FENCING_COLLECTION = ["Fencing", "Palings", "Pegs", "Screening"];

function canonicalCategoryName(name: string): string {
  const cleaned = name.trim();
  return CATEGORY_NAME_ALIASES[cleaned] || cleaned;
}

function inFencingCollection(names: string[]): boolean {
  return names.some((name) => FENCING_COLLECTION.includes(canonicalCategoryName(name)));
}

function stemToken(value: string): string {
  return value.replace(/ies$/, "y").replace(/s$/, "");
}

function normaliseSearch(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function categoryAliases(name: string): string[] {
  const aliases = CATEGORY_SEARCH_ALIASES[name] || [];
  return [name, ...aliases].map(normaliseSearch).filter(Boolean);
}

function queryMatchesCategory(query: string, category: string): boolean {
  const q = normaliseSearch(query);
  const qStem = stemToken(q);
  return categoryAliases(category).some((alias) => alias === q || stemToken(alias) === qStem);
}

function matchedWebsiteCategory(query: string): string {
  const q = normaliseSearch(query);
  if (!q) return "";
  const canonical = canonicalCategoryName(query);
  if (CATEGORY_SEARCH_ALIASES[canonical] && normaliseSearch(canonical) === q) return canonical;
  if (normaliseSearch(canonical) !== q && CATEGORY_SEARCH_ALIASES[canonical]) return canonical;
  for (const name of Object.keys(CATEGORY_SEARCH_ALIASES)) {
    if (queryMatchesCategory(query, name)) return name;
  }
  return "";
}

function titleNamesCategory(title: string, category: string): boolean {
  const hay = normaliseSearch(title);
  const name = normaliseSearch(category);
  if (!hay || !name) return false;
  if (hay.includes(name)) return true;
  const parts = name.split(" ").filter((part) => part.length > 2);
  if (parts.length > 1) return parts.every((part) => hay.includes(part) || hay.includes(stemToken(part)));
  return hay.split(" ").some((token) => token === name || stemToken(token) === stemToken(name));
}

async function loadCategoryNames(): Promise<Map<string, string>> {
  const records = await airtable(CATEGORY_TABLE, {
    filterByFormula: "NOT({Hide from Marketplace})",
    maxRecords: "100",
    pageSize: "100",
    returnFieldsByFieldId: "true",
    "fields[]": [CATEGORY_NAME, CATEGORY_HIDE],
  }, 2);
  const names = new Map<string, string>();
  if (!records) return names;
  for (const record of records) {
    const fields = record.fields || {};
    if (hiddenFlag(fields[CATEGORY_HIDE])) continue;
    const name = canonicalCategoryName(clean(fields[CATEGORY_NAME]));
    if (name) names.set(record.id, name);
  }
  return names;
}

function publicProduct(record: AirtableRecord, categoryNames = new Map<string, string>()): PublicProduct | null {
  const fields = record.fields || {};
  if (hiddenFlag(fields[PRODUCT_HIDE])) return null;
  const title = clean(fields[PRODUCT_DESCRIPTION] || fields[PRODUCT_SHORT_DESCRIPTION]);
  if (!title) return null;
  const photo = productPhoto(fields);
  const linked = linkedIds(fields[PRODUCT_CATEGORIES]).map((id) => categoryNames.get(id)).filter((name): name is string => Boolean(name));
  const websiteCategory = canonicalCategoryName(linked.find((name) => CATEGORY_SEARCH_ALIASES[canonicalCategoryName(name)]) || linked[0] || "");
  return {
    id: record.id,
    title,
    size: customerFacing(clean(fields[PRODUCT_PROFILE])),
    grade: customerFacing(clean(fields[PRODUCT_GRADE])),
    treatment: customerFacing(clean(fields[PRODUCT_TREATMENT])),
    category: websiteCategory || title,
    photo: photo.photo || timberFallback(),
    photoSource: photo.photoSource,
  };
}

function productMatchesQuery(product: PublicProduct, linked: string[], query: string): boolean {
  const tokens = normaliseSearch(query).split(/\s+/).filter(Boolean);
  if (!tokens.length) return false;
  const category = matchedWebsiteCategory(query);
  if (category) {
    const linkedCanonical = linked.map((name) => canonicalCategoryName(name));
    if (category === "Fencing") {
      if (inFencingCollection(linkedCanonical)) return true;
    } else if (linkedCanonical.some((name) => normaliseSearch(name) === normaliseSearch(category))) {
      return true;
    }
    const linkedWebsite = linkedCanonical.some((name) => Boolean(CATEGORY_SEARCH_ALIASES[name]));
    return !linkedWebsite && titleNamesCategory(product.title, category);
  }
  const hay = normaliseSearch([product.title, product.size, product.grade, product.treatment, ...linked].join(" "));
  return tokens.every((token) => hay.includes(token) || hay.includes(stemToken(token)));
}

async function postEditPhotos(records: AirtableRecord[]): Promise<Map<string, unknown>> {
  const photos = new Map<string, unknown>();
  const missing = records.filter((record) => {
    const fields = record.fields || {};
    if (hiddenFlag(fields[PRODUCT_HIDE])) return false;
    return !productPhoto(fields).photo && linkedIds(fields[LENGTHLESS_LINK]).length > 0;
  });
  const linkIds = [...new Set(missing.flatMap((record) => linkedIds(record.fields?.[LENGTHLESS_LINK])))];
  if (!linkIds.length) return photos;
  const byLink = new Map<string, unknown>();
  for (let offset = 0; offset < linkIds.length; offset += 40) {
    const slice = linkIds.slice(offset, offset + 40);
    const rows = await airtable(LENGTHLESS_TABLE, {
      filterByFormula: `OR(${slice.map((id) => `RECORD_ID()='${id}'`).join(",")})`,
      pageSize: "100",
      returnFieldsByFieldId: "true",
      "fields[]": [LENGTHLESS_POST_EDIT, LENGTHLESS_PHOTOS_FIELD],
    }, 1);
    if (!rows) continue;
    for (const row of rows) {
      const fields = row.fields || {};
      byLink.set(row.id, fields[LENGTHLESS_POST_EDIT] || fields[LENGTHLESS_PHOTOS_FIELD]);
    }
  }
  for (const record of missing) {
    const postEdit = linkedIds(record.fields?.[LENGTHLESS_LINK]).map((id) => byLink.get(id)).find(Boolean);
    if (postEdit) photos.set(record.id, postEdit);
  }
  return photos;
}

export async function publicProducts(query: string): Promise<{ configured: boolean; products: PublicProduct[] }> {
  const q = query.replace(/["\\]/g, "").trim().toLowerCase().slice(0, 80);
  if (q.length < 2) return { configured: Boolean(process.env.AIRTABLE_TOKEN), products: [] };
  const [records, categoryNames] = await Promise.all([
    airtable(PRODUCT_TABLE, {
      filterByFormula: "NOT({Hide from Marketplace})",
      pageSize: "100",
      returnFieldsByFieldId: "true",
      "fields[]": PRODUCT_FIELDS,
    }, 20),
    loadCategoryNames(),
  ]);
  if (records === null) return { configured: false, products: [] };
  const postEdit = await postEditPhotos(records);
  const products: PublicProduct[] = [];
  for (const record of records) {
    const fields = { ...(record.fields || {}) };
    if (!productPhoto(fields).photo && postEdit.has(record.id)) fields[LENGTHLESS_PHOTOS] = postEdit.get(record.id);
    const product = publicProduct({ ...record, fields }, categoryNames);
    if (!product) continue;
    const linked = linkedIds(fields[PRODUCT_CATEGORIES]).map((id) => categoryNames.get(id)).filter((name): name is string => Boolean(name));
    if (!productMatchesQuery(product, linked, q)) continue;
    const matchedCategory = matchedWebsiteCategory(q) || linked.find((name) => queryMatchesCategory(q, name));
    products.push(matchedCategory ? { ...product, category: matchedCategory } : product);
  }
  products.sort((left, right) => {
    const leftPrimary = queryMatchesCategory(q, left.category) ? 0 : 1;
    const rightPrimary = queryMatchesCategory(q, right.category) ? 0 : 1;
    return leftPrimary - rightPrimary;
  });
  return { configured: true, products: products.slice(0, 24) };
}

const CATEGORY_GROUPS: Record<string, string> = {
  "Manufacturing Grades": "manufacturing",
  "Structural (Stress Graded)": "building-construction",
  "Ceiling Batten": "building-construction",
  Mouldings: "cladding-mouldings",
  Fascia: "cladding-mouldings",
  Weatherboard: "cladding-mouldings",
  "Scaffolding Timber": "building-construction",
  Kickboards: "building-construction",
  Retaining: "outdoor-landscaping",
  Posts: "outdoor-landscaping",
  Decking: "outdoor-landscaping",
  Rails: "outdoor-landscaping",
  Palings: "outdoor-landscaping",
  Fencing: "outdoor-landscaping",
  Pegs: "outdoor-landscaping",
  "House Piles": "outdoor-landscaping",
  Roundwood: "outdoor-landscaping",
  "Sleepers, Squares and Beams": "outdoor-landscaping",
  Balustrades: "outdoor-landscaping",
  Screening: "outdoor-landscaping",
  "Trellis Batten": "outdoor-landscaping",
  Dunnage: "dunnage",
};

function firstPhotoUrl(value: unknown): string {
  return attachmentChoices(value)[0]?.url || "";
}

export async function publicCatalogue(filters: { q?: string; group?: string; category?: string } = {}): Promise<{ configured: boolean; products: CatalogueProduct[] }> {
  const [records, categoryNames] = await Promise.all([
    airtable(PRODUCT_TABLE, {
      filterByFormula: "NOT({Hide from Marketplace})",
      pageSize: "100",
      returnFieldsByFieldId: "true",
      "fields[]": PRODUCT_FIELDS,
    }, 20),
    loadCategoryNames(),
  ]);
  if (records === null) return { configured: false, products: [] };
  const postEdit = await postEditPhotos(records);
  const query = (filters.q || "").trim().toLowerCase();
  const group = (filters.group || "").trim();
  const category = (filters.category || "").trim();
  const products: CatalogueProduct[] = [];
  for (const record of records) {
    const fields = { ...(record.fields || {}) };
    if (hiddenFlag(fields[PRODUCT_HIDE])) continue;
    const title = clean(fields[PRODUCT_DESCRIPTION] || fields[PRODUCT_SHORT_DESCRIPTION]);
    if (!title) continue;
    const linked = linkedIds(fields[PRODUCT_CATEGORIES]).map((id) => categoryNames.get(id)).filter((name): name is string => Boolean(name));
    const websiteCategory = canonicalCategoryName(linked.find((name) => CATEGORY_SEARCH_ALIASES[canonicalCategoryName(name)]) || linked[0] || "");
    const piecePhoto = firstPhotoUrl(fields[PIECES_PHOTO]);
    const lengthlessPhoto = firstPhotoUrl(fields[LENGTHLESS_PHOTOS]) || firstPhotoUrl(postEdit.get(record.id));
    const product: CatalogueProduct = {
      id: record.id,
      title,
      size: customerFacing(clean(fields[PRODUCT_PROFILE])),
      grade: customerFacing(clean(fields[PRODUCT_GRADE])),
      treatment: customerFacing(clean(fields[PRODUCT_TREATMENT])),
      category: websiteCategory || title,
      group: CATEGORY_GROUPS[websiteCategory] || "",
      photo: piecePhoto || lengthlessPhoto,
    };
    if (group && product.group !== group) continue;
    if (category) {
      const wanted = canonicalCategoryName(category);
      if (normaliseSearch(wanted) === "fencing") {
        if (!inFencingCollection(linked.map((name) => canonicalCategoryName(name)))) continue;
      } else if (normaliseSearch(product.category) !== normaliseSearch(wanted)) {
        continue;
      }
    }
    if (query) {
      const hay = normaliseSearch([product.title, product.size, product.grade, product.treatment, product.category].join(" "));
      const compact = hay.replace(/\s+/g, "");
      if (!query.split(/\s+/).filter(Boolean).every((token) => {
        const needle = normaliseSearch(token);
        return hay.includes(needle) || compact.includes(needle.replace(/\s+/g, ""));
      })) continue;
    }
    products.push(product);
  }
  products.sort((left, right) => left.title.localeCompare(right.title, "en-NZ"));
  return { configured: true, products };
}

type PieceVisual = { ok: boolean; hash: string; white: number; components: number };

const pieceVisualCache = new Map<string, Promise<PieceVisual>>();

async function inspectPiecePhoto(url: string): Promise<PieceVisual> {
  const cached = pieceVisualCache.get(url);
  if (cached) return cached;
  const pending = (async () => {
    try {
      const response = await fetch(url);
      if (!response.ok) return { ok: false, hash: "", white: 0, components: 0 };
      const buffer = Buffer.from(await response.arrayBuffer());
      const image = sharp(buffer, { failOn: "none" });
      const meta = await image.metadata();
      if (Math.max(meta.width || 0, meta.height || 0) < 500) return { ok: false, hash: "", white: 0, components: 0 };
      const sample = await sharp(buffer, { failOn: "none" }).resize(64, 64, { fit: "fill" }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
      const width = sample.info.width;
      const height = sample.info.height;
      const pixels = sample.data;
      const light = (index: number) => pixels[index] > 232 && pixels[index + 1] > 232 && pixels[index + 2] > 232;
      let border = 0;
      let borderLight = 0;
      let red = 0;
      let white = 0;
      const mask = new Uint8Array(width * height);
      for (let y = 0; y < height; y += 1) {
        for (let x = 0; x < width; x += 1) {
          const index = (y * width + x) * 3;
          const edge = x < 3 || y < 3 || x >= width - 3 || y >= height - 3;
          if (edge) {
            border += 1;
            if (light(index)) borderLight += 1;
          }
          if (pixels[index] > 140 && pixels[index] > pixels[index + 1] + 40 && pixels[index] > pixels[index + 2] + 40) red += 1;
          if (pixels[index] > 245 && pixels[index + 1] > 245 && pixels[index + 2] > 245) white += 1;
          if (!light(index)) mask[y * width + x] = 1;
        }
      }
      const seen = new Uint8Array(width * height);
      let components = 0;
      for (let start = 0; start < mask.length; start += 1) {
        if (!mask[start] || seen[start]) continue;
        let size = 0;
        const stack = [start];
        seen[start] = 1;
        while (stack.length) {
          const current = stack.pop() || 0;
          size += 1;
          const x = current % width;
          const y = Math.floor(current / width);
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const nx = x + dx;
            const ny = y + dy;
            if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
            const next = ny * width + nx;
            if (mask[next] && !seen[next]) {
              seen[next] = 1;
              stack.push(next);
            }
          }
        }
        if (size >= 8) components += 1;
      }
      const grey = await sharp(buffer, { failOn: "none" }).resize(9, 8, { fit: "fill" }).greyscale().raw().toBuffer();
      let hash = "";
      for (let y = 0; y < 8; y += 1) {
        for (let x = 0; x < 8; x += 1) hash += grey[y * 9 + x] < grey[y * 9 + x + 1] ? "1" : "0";
      }
      const whiteRatio = white / (width * height);
      const ok = border > 0 && borderLight / border >= 0.82 && whiteRatio >= 0.5 && components > 0 && components <= 2 && red / (width * height) < 0.08;
      return { ok, hash, white: whiteRatio, components };
    } catch {
      return { ok: false, hash: "", white: 0, components: 0 };
    }
  })();
  pieceVisualCache.set(url, pending);
  return pending;
}

type CategoryAttachment = {
  url: string;
  id: string;
  filename: string;
  size: number;
  width: number;
  height: number;
  label?: string;
  attrs?: string[];
};

function categoryAttachments(value: unknown): CategoryAttachment[] {
  const unique = new Map<string, CategoryAttachment>();
  for (const file of flattenAttachments(value)) {
    if (!file || typeof file !== "object") continue;
    const record = file as { id?: unknown; url?: unknown; filename?: unknown; size?: unknown; width?: unknown; height?: unknown; thumbnails?: { full?: { url?: unknown; width?: unknown; height?: unknown } } };
    const url = httpsUrl(record.url) || httpsUrl(record.thumbnails?.full?.url);
    if (!url) continue;
    const filename = String(record.filename || url.split("/").pop() || url).toLowerCase();
    const size = Number(record.size || 0);
    const width = Number(record.width || record.thumbnails?.full?.width || 0);
    const height = Number(record.height || record.thumbnails?.full?.height || 0);
    const key = `${filename}|${size}`;
    const next = { url, id: String(record.id || key), filename, size, width, height };
    const current = unique.get(key);
    if (!current || width * height > current.width * current.height) unique.set(key, next);
  }
  return [...unique.values()];
}

function categoryPhotoScore(photo: CategoryAttachment, visual?: PieceVisual): number {
  const landscape = photo.width > photo.height && photo.width > 0 ? 10_000_000 : 0;
  const resolution = Math.max(photo.width, 0) * Math.max(photo.height, 0);
  const clarity = visual?.ok ? 250_000 : 0;
  const paleSheet = visual && visual.white >= 0.72 ? -8_000_000 : 0;
  const specSheet = visual && visual.components >= 4 ? -9_000_000 : 0;
  return landscape + resolution + clarity + paleSheet + specSheet;
}

function photoKey(photo: CategoryAttachment): string {
  return `${photo.filename}|${photo.size}`;
}

function lengthlessScore(photo: CategoryAttachment): number {
  const landscape = photo.width > photo.height && photo.width > 0 ? 10_000_000 : 0;
  const resolution = Math.max(photo.width, 0) * Math.max(photo.height, 0);
  const faceStrip = photo.width > 0 && photo.height > 0 && photo.width / photo.height >= 3.2 ? -8_000_000 : 0;
  return landscape + resolution + faceStrip;
}

function lengthlessRowPhotos(fields: Record<string, unknown>): { photos: CategoryAttachment[]; preEdit: boolean } {
  const approved = categoryAttachments(fields["Approved Photos"]);
  if (approved.length) return { photos: approved, preEdit: false };
  const post = categoryAttachments(fields["Photos (post edit)"] || fields[LENGTHLESS_POST_EDIT]);
  if (post.length) return { photos: post, preEdit: false };
  const lengthless = categoryAttachments(fields["Lengthless Product Photos"] || fields[LENGTHLESS_PHOTOS_FIELD]);
  if (lengthless.length) return { photos: lengthless, preEdit: false };
  return { photos: categoryAttachments(fields["Photos (pre edit)"]), preEdit: true };
}

function categoryFromLengthlessName(name: string): string {
  const hay = normaliseSearch(name);
  if (!hay) return "";
  for (const category of Object.keys(CATEGORY_SEARCH_ALIASES)) {
    if (titleNamesCategory(name, category)) return category;
  }
  if (/roundwood|round wood|\brounds?\b/.test(hay) && !/pencil/.test(hay)) return "Roundwood";
  const guessed = categoryOf({}, name, "");
  return CATEGORY_SEARCH_ALIASES[guessed] ? guessed : "";
}

async function lengthlessTablePhotos(records: AirtableRecord[]): Promise<Map<string, CategoryAttachment[]>> {
  const photos = new Map<string, CategoryAttachment[]>();
  const rows = await airtable(LENGTHLESS_TABLE, { pageSize: "100" }, 5);
  if (!rows) return photos;
  const byLink = new Map<string, CategoryAttachment[]>();
  for (const row of rows) byLink.set(row.id, lengthlessRowPhotos(row.fields || {}).photos);
  for (const record of records) {
    const linked = linkedIds(record.fields?.[LENGTHLESS_LINK]).flatMap((id) => byLink.get(id) || []);
    if (linked.length) photos.set(record.id, linked);
  }
  return photos;
}

type PhotoLook = { white: number; corner: number; stamp: boolean; sha: string; hash: string };

function hashDistance(left: string, right: string): number {
  if (!left || !right || left.length !== right.length) return 64;
  let distance = 0;
  for (let index = 0; index < left.length; index += 1) if (left[index] !== right[index]) distance += 1;
  return distance;
}

function categoryCardSharp(photo: { width: number; height: number }): boolean {
  if (!photo.width || !photo.height) return true;
  return Math.min(photo.width, photo.height) >= CATEGORY_CARD_MIN;
}

function usableCategoryPhoto(photo: CategoryAttachment): boolean {
  if (BLOCKED_CATEGORY_ATTACHMENTS.has(photo.id)) return false;
  return categoryCardSharp(photo);
}

function realMouldingLabel(label: string): boolean {
  return /moulding|molding|architrave|scotia|\bquad\b|cornice|eaves mould|scriber/.test(normaliseSearch(label));
}

function fallbackCategoryPhoto(category: string): CategoryPhoto | null {
  const photo = categoryFallbackPhoto[category];
  if (!photo) return null;
  return { category, photo, photos: [photo], labels: [category], photoSource: "" };
}

async function loadCategoryPhotoRecords(): Promise<AirtableRecord[]> {
  const records = await airtable(CATEGORY_TABLE, {
    pageSize: "100",
    returnFieldsByFieldId: "true",
    "fields[]": [CATEGORY_NAME, CATEGORY_HIDE, CATEGORY_PICTURE, CATEGORY_PACKET_PHOTOS, CATEGORY_END_USE_PHOTOS],
  }, 2);
  return records || [];
}

function categoryRecordAttachments(records: AirtableRecord[], category: string): CategoryAttachment[] {
  const photos: CategoryAttachment[] = [];
  for (const record of records) {
    const fields = record.fields || {};
    if (canonicalCategoryName(clean(fields[CATEGORY_NAME])) !== category) continue;
    photos.push(
      ...categoryAttachments(fields[CATEGORY_PACKET_PHOTOS]),
      ...categoryAttachments(fields[CATEGORY_PICTURE]),
      ...categoryAttachments(fields[CATEGORY_END_USE_PHOTOS]),
    );
  }
  return photos.filter(usableCategoryPhoto);
}

function approvedCategoryPhoto(records: AirtableRecord[], category: string): CategoryAttachment | null {
  const wanted = APPROVED_CATEGORY_ATTACHMENTS[category] || [];
  if (!wanted.length) return null;
  const photos = categoryRecordAttachments(records, category);
  for (const id of wanted) {
    const match = photos.find((photo) => photo.id === id);
    if (match) return match;
  }
  return null;
}

function replaceCategoryPhoto(categories: CategoryPhoto[], next: CategoryPhoto) {
  const index = categories.findIndex((item) => item.category === next.category);
  if (index >= 0) categories[index] = next;
  else categories.push(next);
}

function preferCategoryPhoto(categories: CategoryPhoto[], category: string, photo: string, label: string, photoSource: CategoryPhoto["photoSource"]) {
  const current = categories.find((item) => item.category === category);
  if (!current) {
    categories.push({ category, photo, photos: [photo], labels: [label], photoSource });
    return;
  }
  current.photo = photo;
  current.photos = [photo, ...current.photos.filter((url) => url !== photo)];
  current.labels = [label, ...current.labels.filter((item) => item !== label)].slice(0, current.photos.length);
  current.photoSource = photoSource;
}

async function inspectCategoryPhoto(url: string): Promise<PhotoLook> {
  try {
    const response = await fetch(url);
    if (!response.ok) return { white: 0, corner: 0, stamp: false, sha: "", hash: "" };
    const buffer = Buffer.from(await response.arrayBuffer());
    const sha = createHash("sha256").update(buffer).digest("hex");
    const grey = await sharp(buffer).resize(8, 8, { fit: "fill" }).greyscale().raw().toBuffer();
    const average = grey.reduce((sum, value) => sum + value, 0) / grey.length;
    const hash = [...grey].map((value) => (value >= average ? "1" : "0")).join("");
    const { data, info } = await sharp(buffer).resize(80, 60, { fit: "fill" }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    let white = 0;
    let corner = 0;
    let cornerCount = 0;
    let stamp = 0;
    for (let y = 0; y < info.height; y += 1) {
      for (let x = 0; x < info.width; x += 1) {
        const index = (y * info.width + x) * info.channels;
        const red = data[index];
        const green = data[index + 1];
        const blue = data[index + 2];
        const pale = red > 235 && green > 235 && blue > 235;
        if (pale) white += 1;
        if (x < 12 && y < 12) {
          cornerCount += 1;
          if (pale) corner += 1;
        }
        if (x > 56 && y > 42 && green > 120 && green > red + 40 && green > blue + 40) stamp += 1;
      }
    }
    return { white: white / (info.width * info.height), corner: cornerCount ? corner / cornerCount : 0, stamp: stamp >= 4, sha, hash };
  } catch {
    return { white: 0, corner: 0, stamp: false, sha: "", hash: "" };
  }
}

export async function publicCategoryPhotos(): Promise<{ configured: boolean; categories: CategoryPhoto[] }> {
  const [categoryNames, visible, hidden, lengthlessRows, categoryRecords] = await Promise.all([
    loadCategoryNames(),
    airtable(PRODUCT_TABLE, {
      filterByFormula: "NOT({Hide from Marketplace})",
      pageSize: "100",
      returnFieldsByFieldId: "true",
      "fields[]": [PRODUCT_DESCRIPTION, PRODUCT_SHORT_DESCRIPTION, PRODUCT_CATEGORIES, PRODUCT_HIDE, PIECES_PHOTO, LENGTHLESS_PHOTOS, LENGTHLESS_LINK],
    }, 20),
    airtable(PRODUCT_TABLE, {
      filterByFormula: "{Hide from Marketplace}",
      pageSize: "100",
      returnFieldsByFieldId: "true",
      "fields[]": [PRODUCT_DESCRIPTION, PRODUCT_SHORT_DESCRIPTION, PRODUCT_CATEGORIES, PRODUCT_HIDE, PIECES_PHOTO, LENGTHLESS_PHOTOS, LENGTHLESS_LINK],
    }, 20),
    airtable(LENGTHLESS_TABLE, { pageSize: "100" }, 5),
    loadCategoryPhotoRecords(),
  ]);
  if (visible === null) return { configured: false, categories: [] };
  const records = [...visible, ...(hidden || [])];
  const productCategories = new Map<string, string[]>();
  for (const record of records) {
    const fields = record.fields || {};
    const linked = linkedIds(fields[PRODUCT_CATEGORIES]).map((id) => categoryNames.get(id) || "").filter(Boolean);
    const title = clean(fields[PRODUCT_DESCRIPTION] || fields[PRODUCT_SHORT_DESCRIPTION]);
    const named = categoryFromLengthlessName(title);
    productCategories.set(record.id, [...new Set([...linked, named].filter(Boolean))]);
  }
  const candidates = new Map<string, Map<string, CategoryAttachment & { preEdit?: boolean }>>();
  const addPhoto = (category: string, photo: CategoryAttachment, preEdit = false, label = "") => {
    category = canonicalCategoryName(category);
    if (!category || !CATEGORY_SEARCH_ALIASES[category]) return;
    if (!usableCategoryPhoto(photo)) return;
    if (category === "Mouldings" && !realMouldingLabel(`${label} ${photo.filename}`)) return;
    if (category === "Dunnage") return;
    const key = photo.id || photoKey(photo);
    const bucket = candidates.get(category) || new Map<string, CategoryAttachment & { preEdit?: boolean }>();
    const current = bucket.get(key) || bucket.get(photoKey(photo));
    if (!current || photo.width * photo.height > current.width * current.height) bucket.set(key, { ...photo, preEdit, label: label || photo.label || current?.label, attrs: photo.attrs || current?.attrs });
    candidates.set(category, bucket);
  };
  for (const record of visible) {
    const fields = record.fields || {};
    if (hiddenFlag(fields[PRODUCT_HIDE])) continue;
    const photos = categoryAttachments(fields[LENGTHLESS_PHOTOS]);
    const title = clean(fields[PRODUCT_DESCRIPTION] || fields[PRODUCT_SHORT_DESCRIPTION]);
    const named = categoryFromLengthlessName(title);
    const categoriesForProduct = [...new Set([...(productCategories.get(record.id) || []), named].filter(Boolean))];
    for (const category of categoriesForProduct) {
      for (const photo of photos) {
        if (category === "Mouldings" && /weatherboard|bevelback|fascia/.test(photo.filename)) continue;
        addPhoto(category, photo, false, title);
      }
    }
  }
  for (const row of lengthlessRows || []) {
    const fields = row.fields || {};
    const chosen = lengthlessRowPhotos(fields);
    if (!chosen.photos.length) continue;
    const linked = linkedIds(fields["FPX Products"]).flatMap((id) => productCategories.get(id) || []);
    const named = categoryFromLengthlessName(clean(fields.Name));
    const categoriesForRow = named ? [named] : [...new Set(linked)];
    for (const category of categoriesForRow) {
      for (const photo of chosen.photos) {
        if (category === "Mouldings" && /weatherboard|bevelback|fascia/.test(`${photo.filename} ${clean(fields.Name)}`.toLowerCase())) continue;
        const name = clean(fields.Name) || category;
        const attrs = ["Grade", "Treatment", "Profile", "Finish", "Surface", "Dressing", "Moisture Content", "Dryness", "Length"]
          .map((key) => clean(fields[key]))
          .filter((value) => value && !name.toLowerCase().includes(value.toLowerCase()));
        addPhoto(category, { ...photo, attrs }, chosen.preEdit, name);
      }
    }
  }
  const categories: CategoryPhoto[] = [];
  for (const [category, photos] of candidates) {
    const unique = new Map<string, CategoryAttachment & { preEdit?: boolean }>();
    for (const photo of photos.values()) {
      const key = photo.id || photoKey(photo);
      if (!unique.has(key) && ![...unique.values()].some((item) => photoKey(item) === photoKey(photo))) unique.set(key, photo);
    }
    const preferred = [...unique.values()].filter((photo) => !photo.preEdit);
    const poolSource = category === "Balustrades" ? [...unique.values()] : (preferred.length ? preferred : [...unique.values()]);
    const pool = poolSource.sort((left, right) => lengthlessScore(right) - lengthlessScore(left)).slice(0, 16);
    const looks = await Promise.all(pool.map(async (photo) => [photo.url, await inspectCategoryPhoto(photo.url)] as const));
    const lookByUrl = new Map(looks);
    const usable = pool.filter((photo) => (lookByUrl.get(photo.url)?.white || 0) < 0.62);
    const ranked = (usable.length ? usable : pool).sort((left, right) => {
      const leftLook = lookByUrl.get(left.url);
      const rightLook = lookByUrl.get(right.url);
      const leftWhite = leftLook?.white || 0;
      const rightWhite = rightLook?.white || 0;
      if (category === "Scaffolding Timber") {
        const leftCorner = leftLook?.corner || 0;
        const rightCorner = rightLook?.corner || 0;
        if (Math.abs(leftCorner - rightCorner) > 0.08) return leftCorner - rightCorner;
      }
      if (Math.abs(leftWhite - rightWhite) > 0.08) return leftWhite - rightWhite;
      return lengthlessScore(right) - lengthlessScore(left);
    }).slice(0, 12);
    const distinct: typeof ranked = [];
    const seenSha = new Set<string>();
    const seenHash: string[] = [];
    for (const photo of ranked) {
      const look = lookByUrl.get(photo.url);
      if (look?.sha && seenSha.has(look.sha)) continue;
      if (look?.hash && seenHash.some((hash) => hashDistance(hash, look.hash) <= 6)) continue;
      if (look?.sha) seenSha.add(look.sha);
      if (look?.hash) seenHash.push(look.hash);
      distinct.push(photo);
    }
    const shown = distinct.length ? distinct : ranked;
    if (category === "Weatherboard") {
      const packs = shown.filter((photo) => photo.height > photo.width);
      if (packs.length) shown.splice(0, shown.length, ...packs);
      else shown.sort((left, right) => Number(right.height > right.width) - Number(left.height > left.width));
    }
    const choice = shown[0];
    if (!choice) continue;
    const labels = shown.map((item) => item.label || category);
    const labelCounts = new Map<string, number>();
    for (const label of labels) labelCounts.set(label, (labelCounts.get(label) || 0) + 1);
    const distinctLabels = labels.map((label, index) => {
      if ((labelCounts.get(label) || 0) < 2) return label;
      const attrs = (shown[index].attrs || []).filter((attr) => labels.filter((other, otherIndex) => other === label && (shown[otherIndex].attrs || []).includes(attr)).length < (labelCounts.get(label) || 0));
      return attrs.length ? `${label} ${attrs.join(" ")}` : label;
    });
    categories.push({ category, photo: choice.url, photos: shown.map((item) => item.url), labels: distinctLabels, photoSource: "lengthless" });
  }
  const manufacturing = categories.find((item) => item.category === "Manufacturing Grades");
  const mouldings = categories.find((item) => item.category === "Mouldings");
  if (manufacturing && mouldings && manufacturing.photos[1] && mouldings.photo === manufacturing.photos[1]) {
    const next = mouldings.photos.findIndex((url) => url !== manufacturing.photos[1] && !manufacturing.photos.includes(url));
    if (next > 0) {
      const photos = [...mouldings.photos];
      const labels = [...mouldings.labels];
      const [photo] = photos.splice(next, 1);
      const [label] = labels.splice(next, 1);
      photos.unshift(photo);
      labels.unshift(label);
      mouldings.photos = photos;
      mouldings.labels = labels;
      mouldings.photo = photo;
    }
  }
  for (const category of Object.keys(APPROVED_CATEGORY_ATTACHMENTS)) {
    const approved = approvedCategoryPhoto(categoryRecords, category);
    if (approved) preferCategoryPhoto(categories, category, approved.url, category, "lengthless");
    else {
      const fallback = fallbackCategoryPhoto(category);
      if (fallback) replaceCategoryPhoto(categories, fallback);
    }
  }
  const fascia = categories.find((item) => item.category === "Fascia");
  if (fascia) {
    const preferred = fascia.labels.findIndex((label) => /180\s*x\s*30/i.test(label) && /h3\.1/i.test(label));
    if (preferred > 0) {
      const photos = [...fascia.photos];
      const labels = [...fascia.labels];
      const [photo] = photos.splice(preferred, 1);
      const [label] = labels.splice(preferred, 1);
      photos.unshift(photo);
      labels.unshift(label);
      fascia.photo = photo;
      fascia.photos = photos;
      fascia.labels = labels;
    }
  } else {
    const fallback = fallbackCategoryPhoto("Fascia");
    if (fallback) replaceCategoryPhoto(categories, fallback);
  }
  for (const category of ["Mouldings", "Scaffolding Timber", "Trellis Batten", "Dunnage"]) {
    const fallback = fallbackCategoryPhoto(category);
    if (fallback) replaceCategoryPhoto(categories, fallback);
  }
  for (const category of Object.keys(CATEGORY_SEARCH_ALIASES)) {
    const current = categories.find((item) => item.category === category);
    if (current?.photo) continue;
    const fallback = fallbackCategoryPhoto(category);
    if (fallback) replaceCategoryPhoto(categories, fallback);
  }
  const palings = categories.find((item) => item.category === "Palings");
  const fencing = categories.find((item) => item.category === "Fencing");
  if (palings && fencing && palings.photo === fencing.photo) {
    const palingsFallback = fallbackCategoryPhoto("Palings");
    const fencingFallback = fallbackCategoryPhoto("Fencing");
    if (palingsFallback) replaceCategoryPhoto(categories, palingsFallback);
    if (fencingFallback) replaceCategoryPhoto(categories, fencingFallback);
  }
  return { configured: true, categories };
}

