import { NextResponse } from "next/server";

type RequestItem = {
  productType?: string;
  profile?: string;
  grade?: string;
  treatment?: string;
  lengths?: string;
  quantity?: string;
};

const FPX_CONTACT_EMAIL = "support@fpx.nz";

function clean(value: unknown, fallback = ""): string {
  const text = String(value ?? "").replace(/\s+/g, " ").trim();
  return text || fallback;
}

function itemLines(items: RequestItem[]): string[] {
  return items.map((item, index) => {
    const detail = [item.productType, item.profile, item.grade, item.treatment, item.lengths, item.quantity]
      .map((value) => String(value || "").trim())
      .filter(Boolean)
      .join(" | ");
    return `${index + 1}. ${detail}`;
  });
}

export function buildBuyerConfirmation(body: Record<string, unknown>, items: RequestItem[], name: string): string {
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
    "Your request list",
    ...lines,
    "",
    `Supply route: ${supplyRoute}`,
    ...locationLines,
    `Requested delivery date (from): ${clean(body.requestedDate, "Not supplied")}`,
    ...(isExport ? [] : [`Truck access: ${clean(body.truckAccess, "Not supplied")}`]),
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
  ].join("\n");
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

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const website = String(body.website || "").trim();
  if (website) return NextResponse.json({ ok: true });

  const name = String(body.name || "").trim();
  const email = String(body.email || "").trim();
  const items = Array.isArray(body.items) ? (body.items as RequestItem[]) : [];
  if (!name || !email) {
    return NextResponse.json({ error: "Please complete your name and email." }, { status: 400 });
  }
  if (!/^\S+@\S+\.\S+$/.test(email) || email.length > 254) {
    return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
  }
  if (!items.length) {
    return NextResponse.json({ error: "Add at least one product to the request list." }, { status: 400 });
  }
  if (name.length > 120) {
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
    `Notes: ${String(body.notes || "None")}`,
  ].join("\n");

  if (message.length > 12000) {
    return NextResponse.json({ error: "Please shorten the request and try again." }, { status: 400 });
  }

  const key = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL;
  const to = process.env.CONTACT_TO_EMAIL;
  if (!key || !from || !to) {
    return NextResponse.json({ error: "The request form is not configured yet." }, { status: 500 });
  }

  // 1. FPX lead email first. The submission only succeeds if FPX receives the lead.
  const leadSent = await sendResend(key, {
    from: "FPX Website <" + from + ">",
    to: [to],
    reply_to: email,
    subject: "FPX website timber request",
    text: [
      "Name: " + name,
      "Business: " + String(body.business || "Not supplied"),
      "Email: " + email,
      "Phone: " + String(body.phone || "Not supplied"),
      "",
      message,
    ].join("\n"),
  });

  if (!leadSent) {
    return NextResponse.json({ error: "Unable to send your request right now." }, { status: 502 });
  }

  // 2. Buyer confirmation. A failure here never changes the successful FPX lead result.
  const buyerConfirmationSent = await sendResend(key, {
    from: "FPX <" + from + ">",
    to: [email],
    reply_to: to,
    subject: "We have received your FPX timber request",
    text: buildBuyerConfirmation(body as Record<string, unknown>, items, name),
  });

  return NextResponse.json({ ok: true, buyerConfirmationSent });
}
