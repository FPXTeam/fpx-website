const DEFAULT_BASE = "app5jIfgoCFGgXZHO";

export type AirtableRecord = { id: string; fields?: Record<string, unknown> };

function baseId(): string {
  return process.env.AIRTABLE_BASE_ID || DEFAULT_BASE;
}

function token(): string {
  return process.env.AIRTABLE_TOKEN || "";
}

async function airtableFetch(path: string, init?: RequestInit): Promise<Response | null> {
  const key = token();
  if (!key) return null;
  return fetch(`https://api.airtable.com/v0/${baseId()}/${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
  });
}

function unknownField(message: string): string {
  const match = message.match(/Unknown field name: "([^"]+)"/i) || message.match(/Field "([^"]+)" cannot accept/i);
  return match?.[1] || "";
}

async function writeWithFallback(
  path: string,
  method: "POST" | "PATCH",
  fields: Record<string, unknown>,
): Promise<AirtableRecord | null> {
  const remaining = { ...fields };
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const response = await airtableFetch(path, {
      method,
      body: JSON.stringify({ fields: remaining, typecast: true }),
    });
    if (!response) return null;
    const payload = await response.json().catch(() => ({})) as { id?: string; fields?: Record<string, unknown>; error?: { message?: string; type?: string } };
    if (response.ok && payload.id) return { id: payload.id, fields: payload.fields };
    const message = payload.error?.message || "";
    const field = unknownField(message);
    if (field && field in remaining) {
      delete remaining[field];
      continue;
    }
    console.error("Airtable write failed", response.status, message || payload.error?.type || "unknown");
    return null;
  }
  return null;
}

export async function airtableFindByFormula(table: string, formula: string): Promise<AirtableRecord[] | null> {
  const params = new URLSearchParams({ filterByFormula: formula, maxRecords: "5" });
  const response = await airtableFetch(`${encodeURIComponent(table)}?${params.toString()}`);
  if (!response) return null;
  if (!response.ok) {
    console.error("Airtable lookup failed", response.status);
    return null;
  }
  const payload = await response.json().catch(() => ({})) as { records?: AirtableRecord[] };
  return Array.isArray(payload.records) ? payload.records : [];
}

export async function airtableCreate(table: string, fields: Record<string, unknown>): Promise<AirtableRecord | null> {
  return writeWithFallback(encodeURIComponent(table), "POST", fields);
}

export async function airtablePatch(table: string, recordId: string, fields: Record<string, unknown>): Promise<AirtableRecord | null> {
  return writeWithFallback(`${encodeURIComponent(table)}/${recordId}`, "PATCH", fields);
}

export function requestReferenceFromId(recordId: string): string {
  const tail = recordId.replace(/[^a-zA-Z0-9]/g, "").slice(-6).toUpperCase();
  return `REQ-${tail || "PENDING"}`;
}
