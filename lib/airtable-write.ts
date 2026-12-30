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

async function writeStrict(
  path: string,
  method: "POST" | "PATCH",
  fields: Record<string, unknown>,
): Promise<AirtableRecord | null> {
  const response = await airtableFetch(path, {
    method,
    body: JSON.stringify({ fields, typecast: true }),
  });
  if (!response) return null;
  const payload = await response.json().catch(() => ({})) as { id?: string; fields?: Record<string, unknown>; error?: { message?: string; type?: string } };
  if (response.ok && payload.id) return { id: payload.id, fields: payload.fields };
  console.error("Airtable write failed", response.status, payload.error?.message || payload.error?.type || "unknown");
  return null;
}

export async function airtableFindByFormula(table: string, formula: string): Promise<AirtableRecord[] | null> {
  const records: AirtableRecord[] = [];
  let offset = "";
  for (let page = 0; page < 20; page += 1) {
    const params = new URLSearchParams({ filterByFormula: formula, pageSize: "100" });
    if (offset) params.set("offset", offset);
    const response = await airtableFetch(`${encodeURIComponent(table)}?${params.toString()}`);
    if (!response) return null;
    if (!response.ok) {
      console.error("Airtable lookup failed", response.status);
      return null;
    }
    const payload = await response.json().catch(() => ({})) as { records?: AirtableRecord[]; offset?: string };
    if (!Array.isArray(payload.records)) {
      console.error("Airtable lookup returned no records array");
      return null;
    }
    records.push(...payload.records);
    offset = String(payload.offset || "");
    if (!offset) return records;
  }
  console.error("Airtable lookup exceeded pagination limit");
  return null;
}

export async function airtableGet(table: string, recordId: string): Promise<AirtableRecord | null> {
  const response = await airtableFetch(`${encodeURIComponent(table)}/${encodeURIComponent(recordId)}`);
  if (!response) return null;
  if (!response.ok) {
    console.error("Airtable read failed", response.status);
    return null;
  }
  const payload = await response.json().catch(() => ({})) as { id?: string; fields?: Record<string, unknown> };
  if (!payload.id) return null;
  return { id: payload.id, fields: payload.fields };
}

export async function airtableCreate(table: string, fields: Record<string, unknown>): Promise<AirtableRecord | null> {
  return writeWithFallback(encodeURIComponent(table), "POST", fields);
}

export async function airtableCreateStrict(table: string, fields: Record<string, unknown>): Promise<AirtableRecord | null> {
  return writeStrict(encodeURIComponent(table), "POST", fields);
}

export async function airtablePatch(table: string, recordId: string, fields: Record<string, unknown>): Promise<AirtableRecord | null> {
  return writeWithFallback(`${encodeURIComponent(table)}/${recordId}`, "PATCH", fields);
}

export async function airtablePatchStrict(table: string, recordId: string, fields: Record<string, unknown>): Promise<AirtableRecord | null> {
  return writeStrict(`${encodeURIComponent(table)}/${encodeURIComponent(recordId)}`, "PATCH", fields);
}

export function requestReferenceFromId(recordId: string): string {
  const tail = recordId.replace(/[^a-zA-Z0-9]/g, "").slice(-6).toUpperCase();
  return `REQ-${tail || "PENDING"}`;
}

export function escapeFormulaValue(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
}
