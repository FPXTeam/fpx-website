import { NextResponse } from "next/server";

type RequestItem = {
  productType?: string;
  profile?: string;
  grade?: string;
  treatment?: string;
  lengths?: string;
  quantity?: string;
};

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

  const lines = items.map((item, index) => {
    const detail = [item.productType, item.profile, item.grade, item.treatment, item.lengths, item.quantity]
      .map((value) => String(value || "").trim())
      .filter(Boolean)
      .join(" | ");
    return `${index + 1}. ${detail}`;
  });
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

  const result = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + key,
    },
    body: JSON.stringify({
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
    }),
  });

  if (!result.ok) {
    console.error("Resend failed", await result.text());
    return NextResponse.json({ error: "Unable to send your request right now." }, { status: 502 });
  }
  return NextResponse.json({ ok: true });
}
