import { NextResponse } from "next/server";
import { airtableCreate, airtablePatch, requestReferenceFromId } from "@/lib/airtable-write";
import { websiteWritesAllowed } from "@/lib/website-write-guard";

type RequestLine = {
  productId?: string;
  productType?: string;
  name?: string;
  profile?: string;
  grade?: string;
  treatment?: string;
  lengths?: string;
  length?: string;
  quantity?: string | number;
  unit?: string;
  notes?: string;
};

const FPX_CONTACT_EMAIL = "support@fpx.nz";
const ENQUIRY_TABLE = "Enquiries Overview";
const LINE_TABLE = "Enquiry Line Items";

function clean(value: unknown, fallback = ""): string {
  const text = String(value ?? "").replace(/\s+/g, " ").trim();
  return text || fallback;
}

function lineName(item: RequestLine): string {
  return clean(item.name || item.productType || item.profile, "Timber");
}

function lineQuantity(item: RequestLine): string {
  const quantity = clean(item.quantity);
  const unit = clean(item.unit);
  if (quantity && unit && !quantity.toLowerCase().includes(unit.toLowerCase())) return `${quantity} ${unit}`;
  return quantity || "To confirm";
}

function itemLines(items: RequestLine[]): string[] {
  return items.map((item, index) => {
    const detail = [lineName(item), item.profile, item.grade, item.treatment, item.length || item.lengths, lineQuantity(item), item.notes]
      .map((value) => String(value || "").trim())
      .filter(Boolean)
      .join(" | ");
    return `${index + 1}. ${detail}`;
  });
}

function contactName(body: Record<string, unknown>): string {
  const first = clean(body.firstName);
  const last = clean(body.lastName);
  if (first || last) return [first, last].filter(Boolean).join(" ");
  return clean(body.name);
}

export function buildBuyerConfirmation(body: Record<string, unknown>, items: RequestLine[], name: string, reference = ""): string {
  const supplyRoute = clean(body.supplyRoute, "Not chosen");
  const isExport = supplyRoute.toLowerCase() === "export";
  const locationLines = isExport
    ? [`Destination port: ${clean(body.destinationPort, "Not supplied")}`]
    : [`Delivery location: ${clean(body.location, "Not supplied")}`];
  const lines = itemLines(items).map((line) => (/^\d+\.\s*$/.test(line) ? line.trim() + " Product details to be confirmed with FPX" : line));
  return [
    `Hi ${name},`,
    "",
    "Thank you for sending your timber request list to FPX. We have received it and our NZ team will review it and come back to you.",
    "",
    reference ? `Request reference: ${reference}` : "",
    reference ? "" : "",
    "Your request list",
    ...lines,
    "",
    `Supply route: ${supplyRoute}`,
    ...locationLines,
    `Requested delivery date (from): ${clean(body.requestedDate, "Not supplied")}`,
    ...(isExport ? [] : [`Truck access: ${clean(body.truckAccess, "Not supplied")}`, `Forklift on site: ${clean(body.forklift, "Not supplied")}`]),
    `Notes: ${clean(body.notes, "None")}`,
    "",
    "Pricing, availability and delivery dates are confirmed by FPX before any order is placed.",
    "",
    `If you need to change anything, reply to this email or contact us at ${FPX_CONTACT_EMAIL}.`,
    "",
    "Kind regards,",
    "The FPX team",
    "Forest Products Exchange",
    FPX_CONTACT_EMAIL,
    "https://www.fpx.nz",
  ].filter((line, index, all) => line !== "" || all[index - 1] !== "").join("\n");
}

async function sendResend(key: string, payload: Record<string, unknown>): Promise<boolean> {
  try {
    const result = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + key,
      },
      body: JSON.stringify(payload),
    });
    if (!result.ok) {
      console.error("Resend failed", result.status, await result.text().catch(() => ""));
      return false;
    }
    return true;
  } catch (error) {
    console.error("Resend request error", error instanceof Error ? error.message : "unknown error");
    return false;
  }
}

function normaliseLines(body: Record<string, unknown>): RequestLine[] {
  const source = Array.isArray(body.lines) ? body.lines : Array.isArray(body.items) ? body.items : [];
  return source.filter((item): item is RequestLine => Boolean(item) && typeof item === "object");
}

async function writeEnquiry(body: Record<string, unknown>, items: RequestLine[], name: string, email: string): Promise<string> {
  const supplyRoute = clean(body.supplyRoute, "New Zealand delivery");
  const isExport = supplyRoute.toLowerCase() === "export";
  const address = isExport ? `Export: ${clean(body.destinationPort, "port to confirm")}` : clean(body.location, "New Zealand");
  const enquiryText = [
    "Public website timber request",
    `Name: ${name}`,
    `Business: ${clean(body.business, "Not supplied")}`,
    `Email: ${email}`,
    `Phone: ${clean(body.phone, "Not supplied")}`,
    `Supply route: ${supplyRoute}`,
    isExport ? `Destination port: ${clean(body.destinationPort, "Not supplied")}` : `Delivery location: ${clean(body.location, "Not supplied")}`,
    `Truck access: ${clean(body.truckAccess, "Not supplied")}`,
    `Forklift on site: ${clean(body.forklift, "Not supplied")}`,
    `Requested delivery date: ${clean(body.requestedDate, "Not supplied")}`,
    "",
    ...itemLines(items),
  ].join("\n");

  const overview = await airtableCreate(ENQUIRY_TABLE, {
    Source: "Enquiry Form",
    Enquiry: enquiryText,
    "Buyers Notes": clean(body.notes),
    "Delivery Address (manual)": address,
    "New Address": true,
    Frequency: "Spot",
    "Date Required": clean(body.requestedDate) || undefined,
    Submit: false,
  });
  if (!overview) return "";

  for (const item of items) {
    const productId = clean(item.productId);
    const linked = productId.startsWith("rec");
    await airtableCreate(LINE_TABLE, {
      Type: "Enquiry",
      "Customers Product": lineName(item),
      ...(linked ? { "FPX Products": [productId] } : { "Input custom product": true }),
      "Enquired Quantity": Number(item.quantity) || clean(item.quantity) || undefined,
      "UOM (Quantity)": clean(item.unit) || undefined,
      "Length Request": clean(item.length || item.lengths) || undefined,
      "Buyers Notes": clean(item.notes) || undefined,
      "Status override": "Enquired",
      "Enquiries Overview": [overview.id],
    });
  }

  await airtablePatch(ENQUIRY_TABLE, overview.id, { Submit: true });
  return overview.id;
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({})) as Record<string, unknown>;
  const website = String(body.website || "").trim();
  if (website) return NextResponse.json({ ok: true });

  const name = contactName(body);
  const email = String(body.email || "").trim();
  const business = clean(body.business);
  const items = normaliseLines(body);
  if (!name || !email) {
    return NextResponse.json({ error: "Please complete your name and email." }, { status: 400 });
  }
  if (!business) {
    return NextResponse.json({ error: "Please add your business name." }, { status: 400 });
  }
  if (!/^\S+@\S+\.\S+$/.test(email) || email.length > 254) {
    return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
  }
  if (!items.length) {
    return NextResponse.json({ error: "Add at least one product to the request list." }, { status: 400 });
  }
  if (name.length > 120 || business.length > 160) {
    return NextResponse.json({ error: "Please shorten your name and try again." }, { status: 400 });
  }

  const lines = itemLines(items);
  const message = [
    "FPX website timber request",
    "",
    ...lines,
    "",
    `Supply route: ${String(body.supplyRoute || "Not chosen")}`,
    `Delivery location: ${String(body.location || "Not supplied")}`,
    `Destination port: ${String(body.destinationPort || "Not supplied")}`,
    `Requested delivery date (from): ${String(body.requestedDate || "Not supplied")}`,
    `Truck access: ${String(body.truckAccess || "Not supplied")}`,
    `Forklift on site: ${String(body.forklift || "Not supplied")}`,
    `Notes: ${String(body.notes || "None")}`,
  ].join("\n");

  if (message.length > 12000) {
    return NextResponse.json({ error: "Please shorten the request and try again." }, { status: 400 });
  }

  if (!websiteWritesAllowed(email)) {
    return NextResponse.json({
      ok: true,
      reference: "REQ-PREVIEW",
      requestRecordId: "",
      dryRun: true,
      buyerConfirmationSent: false,
    });
  }

  const key = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL;
  const to = process.env.CONTACT_TO_EMAIL;
  if (!key || !from || !to) {
    return NextResponse.json({ error: "The request form is not configured yet." }, { status: 500 });
  }

  const requestRecordId = await writeEnquiry(body, items, name, email);
  const reference = requestRecordId ? requestReferenceFromId(requestRecordId) : "REQ-PENDING";

  const leadSent = await sendResend(key, {
    from: "FPX Website <" + from + ">",
    to: [to],
    reply_to: email,
    subject: `FPX website timber request ${reference}`,
    text: [
      "Reference: " + reference,
      "Name: " + name,
      "Business: " + business,
      "Email: " + email,
      "Phone: " + String(body.phone || "Not supplied"),
      "",
      message,
    ].join("\n"),
  });

  if (!leadSent) {
    return NextResponse.json({ error: "Unable to send your request right now." }, { status: 502 });
  }

  const buyerConfirmationSent = await sendResend(key, {
    from: "FPX <" + from + ">",
    to: [email],
    reply_to: to,
    subject: `We have received your FPX timber request ${reference}`,
    text: buildBuyerConfirmation(body, items, name, reference),
  });

  return NextResponse.json({ ok: true, reference, requestRecordId, dryRun: false, buyerConfirmationSent });
}
