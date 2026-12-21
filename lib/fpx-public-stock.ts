const BASE = "app5jIfgoCFGgXZHO";
const STOCK_TABLE = "tblx0DNLwNQ2ZEUCe";
const INCOMING_TABLE = "tblGTNf37j2MNa3rT";
const PRODUCT_TABLE = "tblVbaNsGgL8b5sNg";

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
};

type AirtableRecord = { id: string; fields?: Record<string, unknown> };

function clean(value: unknown): string {
  const raw = Array.isArray(value) ? value.map(clean).filter(Boolean).join(", ") : value == null ? "" : typeof value === "object" && value && "name" in value ? String((value as { name?: unknown }).name || "") : String(value);
  const text = raw.replace(/[—–]/g, "-").replace(/\s+/g, " ").trim();
  if (!text || BLOCKED.test(text)) return "";
  return text.slice(0, 180);
}

function tone(treatment: string): PublicLine["tone"] {
  const value = treatment.toLowerCase();
  if (value.includes("h1.2") || value.includes("boron")) return "h12";
  if (/h3|h4|h5|h6|cca|mca/.test(value)) return "h3";
  return "untreated";
}

async function airtable(table: string, params: Record<string, string | string[]>): Promise<AirtableRecord[] | null> {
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
  const data = (await response.json()) as { records?: AirtableRecord[] };
  return data.records || [];
}

function lineFromStock(record: AirtableRecord, availabilityLabel?: string): PublicLine | null {
  const fields = record.fields || {};
  const title = clean(fields["Catalogue Product Specification"] || fields["Product Description"]);
  const treatment = clean(fields["Treatment (from Product)"] || fields["Treatment"]);
  const grade = clean(fields["Grade (from Product)"] || fields["Grade"]);
  const length = clean(fields["Catalogue Length"] || fields["Length m"]);
  const availability = clean(availabilityLabel || fields["Catalogue Availability"]);
  if (!title) return null;
  return { title, length, grade, treatment, availability, tone: tone(treatment) };
}

async function liveLines(formula: string): Promise<PublicLine[] | null> {
  const records = await airtable(STOCK_TABLE, {
    filterByFormula: formula,
    maxRecords: "4",
    "sort[0][field]": "Packets Available to Add",
    "sort[0][direction]": "desc",
    "fields[]": [
      "Catalogue Product Specification",
      "Catalogue Length",
      "Catalogue Availability",
      "Grade (from Product)",
      "Treatment (from Product)",
      "Packets Available to Add",
    ],
  });
  if (records === null) return null;
  return records.map((record) => lineFromStock(record)).filter((line): line is PublicLine => Boolean(line));
}

async function incomingLines(): Promise<PublicLine[] | null> {
  const rows = await airtable(INCOMING_TABLE, {
    maxRecords: "12",
    "sort[0][field]": "Expected within days",
    "sort[0][direction]": "asc",
    "fields[]": ["FPX Product ID", "Length m", "Incoming packets", "Expected within days"],
  });
  if (rows === null) return null;
  const usable = rows.filter((row) => Number(row.fields?.["Incoming packets"] || 0) > 0 && clean(row.fields?.["FPX Product ID"]).startsWith("rec"));
  const ids = [...new Set(usable.map((row) => clean(row.fields?.["FPX Product ID"])))].slice(0, 12);
  if (!ids.length) return [];
  const products = await airtable(PRODUCT_TABLE, {
    filterByFormula: `OR(${ids.map((id) => `RECORD_ID()='${id}'`).join(",")})`,
    "fields[]": ["Product Description", "Nominal Size", "Grade", "Treatment"],
  });
  if (products === null) return null;
  const byId = new Map(products.map((product) => [product.id, product]));
  const lines: PublicLine[] = [];
  for (const row of usable) {
    const product = byId.get(clean(row.fields?.["FPX Product ID"]));
    if (!product) continue;
    const packets = Number(row.fields?.["Incoming packets"] || 0);
    const days = Number(row.fields?.["Expected within days"] || 0);
    const availability = packets > 0 ? `${packets} packet${packets === 1 ? "" : "s"} incoming${days > 0 ? `, within ${days} days` : ""}` : "";
    const fields = {
      ...(product.fields || {}),
      "Catalogue Length": row.fields?.["Length m"] ? `${row.fields["Length m"]}m` : "",
    };
    const line = lineFromStock({ id: row.id, fields }, availability);
    if (line) lines.push(line);
    if (lines.length === 4) break;
  }
  return lines;
}

export async function publicWeek() {
  const [stock, specials, incoming] = await Promise.all([
    liveLines("AND({Status}='Live',{Packets Available to Add}>0,{Specials Filter Flag}=0)"),
    liveLines("AND({Status}='Live',{Packets Available to Add}>0,{Specials Filter Flag}=1)"),
    incomingLines(),
  ]);
  if (stock === null || specials === null || incoming === null) {
    return { configured: false, stock: [] as PublicLine[], specials: [] as PublicLine[], incoming: [] as PublicLine[] };
  }
  return { configured: true, stock, specials, incoming };
}

export async function publicProducts(query: string): Promise<{ configured: boolean; products: PublicProduct[] }> {
  const q = query.replace(/["\\]/g, "").trim().toLowerCase().slice(0, 80);
  if (q.length < 2) return { configured: Boolean(process.env.AIRTABLE_TOKEN), products: [] };
  const formula = `AND({Approved}=1,OR({Hide from Marketplace}=0,{Hide from Marketplace}=BLANK()),FIND("${q}",LOWER({Product Description}&" "&{Nominal Size}&" "&{Grade}&" "&{Treatment})))`;
  const records = await airtable(PRODUCT_TABLE, {
    filterByFormula: formula,
    maxRecords: "8",
    "fields[]": ["Product Description", "Nominal Size", "Grade", "Treatment"],
  });
  if (records === null) return { configured: false, products: [] };
  const products = records
    .map((record) => {
      const fields = record.fields || {};
      const title = clean(fields["Product Description"]);
      if (!title) return null;
      return {
        title,
        size: clean(fields["Nominal Size"]),
        grade: clean(fields["Grade"]),
        treatment: clean(fields["Treatment"]),
      };
    })
    .filter((product): product is PublicProduct => Boolean(product));
  return { configured: true, products };
}
