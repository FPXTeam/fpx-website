const BASE = "app5jIfgoCFGgXZHO";
const TABLE = "tblIrKEQD30gcwczJ";

const FIELD = {
  name: "fldWs6BYrqqPYgnVx",
  date: "fldPBctCJDYQi3EuP",
  value: "fldVX0qdXNClaks56",
  unit: "fldhfmqO6Qq89Gsba",
  source: "fldXzeDjg0VGvhR8M",
  sourceUrl: "fldegVApa5vIA1nI0",
  status: "fldcTYDQGPV7NuSap",
  public: "fldI2DKxrAYrPORJS",
} as const;

const TOPICS = [
  { id: "diesel", title: "Diesel Price Index", prefixes: ["NZ Diesel ex tax |"] },
  {
    id: "building-consents",
    title: "Building Consents",
    prefixes: [
      "NZ Building consents actual |",
      "NZ Building consents seasonally adjusted |",
      "NZ Building consents 12 month |",
      "NZ Building consents regional 12 month |",
    ],
  },
  { id: "timber-production", title: "Timber Production and Stocks", prefixes: ["NZ Sawn Timber "] },
] as const;

export type IntelligencePoint = { date: string; value: number; status: string };
export type IntelligenceSeries = {
  key: string;
  unit: string;
  source: string;
  sourceUrl: string;
  points: IntelligencePoint[];
  latest: { date: string; value: number; change: number | null; previousDate: string };
};
export type IntelligenceTopic = { id: string; title: string; series: IntelligenceSeries[] };

type AirtableRecord = { fields?: Record<string, unknown> };

function text(value: unknown) {
  if (value == null) return "";
  if (typeof value === "object" && value && "name" in value) return String((value as { name?: unknown }).name || "");
  return String(value).replace(/[—–]/g, "-").trim();
}

function seriesKey(name: string) {
  return name.replace(/\s*\|\s*\d{4}-\d{2}-\d{2}\s*$/, "").trim();
}

function pointDate(name: string, rawDate: string) {
  const named = name.match(/(\d{4}-\d{2}-\d{2})\s*$/)?.[1];
  if (named) return named;
  const parsed = Date.parse(rawDate);
  if (!Number.isFinite(parsed)) return "";
  return new Date(parsed).toISOString().slice(0, 10);
}

async function loadRecords(): Promise<AirtableRecord[] | null> {
  const token = process.env.AIRTABLE_TOKEN;
  if (!token) return null;
  const records: AirtableRecord[] = [];
  let offset = "";
  for (let page = 0; page < 20; page += 1) {
    const url = new URL(`https://api.airtable.com/v0/${BASE}/${TABLE}`);
    url.searchParams.set("pageSize", "100");
    url.searchParams.set("returnFieldsByFieldId", "true");
    for (const id of Object.values(FIELD)) url.searchParams.append("fields[]", id);
    if (offset) url.searchParams.set("offset", offset);
    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
      next: { revalidate: 3600 },
    });
    if (!response.ok) {
      console.error("FPX public intelligence request failed", response.status);
      return null;
    }
    const data = (await response.json()) as { records?: AirtableRecord[]; offset?: string };
    records.push(...(data.records || []));
    offset = data.offset || "";
    if (!offset) break;
  }
  return records;
}

export async function publicIntelligence() {
  const records = await loadRecords();
  if (records === null) return { configured: false, topics: [] as IntelligenceTopic[] };

  const grouped = new Map<string, IntelligencePoint & { unit: string; source: string; sourceUrl: string }>();
  for (const record of records) {
    const fields = record.fields || {};
    if (fields[FIELD.public] !== true) continue;
    const name = text(fields[FIELD.name]);
    const value = Number(fields[FIELD.value]);
    const date = pointDate(name, text(fields[FIELD.date]));
    if (!name || !date || !Number.isFinite(value)) continue;
    const key = seriesKey(name);
    const bucket = grouped.get(`${key}|${date}`) || {
      date,
      value,
      status: text(fields[FIELD.status]),
      unit: text(fields[FIELD.unit]),
      source: text(fields[FIELD.source]),
      sourceUrl: text(fields[FIELD.sourceUrl]).startsWith("http") ? text(fields[FIELD.sourceUrl]) : "",
    };
    bucket.value = value;
    grouped.set(`${key}|${date}`, bucket);
  }

  const topics: IntelligenceTopic[] = TOPICS.map((topic) => {
    const keys = new Set<string>();
    for (const compound of grouped.keys()) {
      const key = compound.slice(0, compound.lastIndexOf("|"));
      if (topic.prefixes.some((prefix) => key === seriesKey(prefix) || `${key} |`.startsWith(prefix) || key.startsWith(prefix.trim()))) keys.add(key);
    }
    const series = [...keys].sort().map((key) => {
      const points = [...grouped.entries()]
        .filter(([compound]) => compound.startsWith(`${key}|`))
        .map(([, point]) => point)
        .sort((a, b) => a.date.localeCompare(b.date));
      const latest = points[points.length - 1];
      const previous = points[points.length - 2];
      return {
        key,
        unit: latest?.unit || "",
        source: latest?.source || "",
        sourceUrl: latest?.sourceUrl || "",
        points: points.map(({ date, value, status }) => ({ date, value, status })),
        latest: {
          date: latest?.date || "",
          value: latest?.value || 0,
          change: previous ? Number((latest.value - previous.value).toFixed(4)) : null,
          previousDate: previous?.date || "",
        },
      };
    }).filter((item) => item.points.length > 0);
    return { id: topic.id, title: topic.title, series };
  }).filter((topic) => topic.series.length > 0);

  return { configured: true, topics };
}
