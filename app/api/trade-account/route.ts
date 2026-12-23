import { NextResponse } from "next/server";
import { airtableCreate, airtableFindByFormula } from "@/lib/airtable-write";
import { websiteWritesAllowed } from "@/lib/website-write-guard";

const hits = new Map<string, number[]>();

function clean(value: unknown, fallback = ""): string {
  const text = String(value ?? "").replace(/\s+/g, " ").trim();
  return text || fallback;
}

function clientKey(request: Request): string {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
}

function rateLimited(key: string): boolean {
  const now = Date.now();
  const recent = (hits.get(key) || []).filter((time) => now - time < 10 * 60 * 1000);
  if (recent.length >= 8) {
    hits.set(key, recent);
    return true;
  }
  recent.push(now);
  hits.set(key, recent);
  return false;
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
    return result.ok;
  } catch {
    return false;
  }
}

function publicSuccess(reference: string, dryRun: boolean) {
  return NextResponse.json({ ok: true, reference, dryRun });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({})) as Record<string, unknown>;
  if (clean(body.website)) return publicSuccess("APP-PREVIEW", true);
  if (rateLimited(clientKey(request))) {
    return NextResponse.json({ error: "Please wait a few minutes before sending another application." }, { status: 429 });
  }

  const firstName = clean(body.firstName);
  const lastName = clean(body.lastName);
  const email = clean(body.email);
  const businessName = clean(body.businessName);
  const businessType = clean(body.businessType);
  const supplyRoute = clean(body.supplyRoute);
  const categories = Array.isArray(body.categories) ? body.categories.map((item) => clean(item)).filter(Boolean) : [];
  const agreeTerms = body.agreeTerms === true || body.agreeTerms === "true" || body.agreeTerms === "on";

  if (!firstName || !lastName || !email || !businessName) {
    return NextResponse.json({ error: "Please complete your name, email and business name." }, { status: 400 });
  }
  if (!/^\S+@\S+\.\S+$/.test(email) || email.length > 254) {
    return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
  }
  if (!businessType) return NextResponse.json({ error: "Please choose a company type." }, { status: 400 });
  if (!categories.length) return NextResponse.json({ error: "Please choose at least one timber category." }, { status: 400 });
  if (!supplyRoute) return NextResponse.json({ error: "Please choose a supply route." }, { status: 400 });
  if (!agreeTerms) return NextResponse.json({ error: "Please agree to the FPX terms and privacy policy." }, { status: 400 });
  if ((supplyRoute === "Export" || supplyRoute === "Both") && !clean(body.port)) {
    return NextResponse.json({ error: "Please add an export destination port." }, { status: 400 });
  }

  if (!websiteWritesAllowed(email)) {
    return publicSuccess("APP-PREVIEW", true);
  }

  const safeEmail = email.replace(/'/g, "\\'");
  const existing = await airtableFindByFormula("People", `LOWER({Email})='${safeEmail.toLowerCase()}'`);
  if (existing && existing.length) {
    return publicSuccess("APP-RECEIVED", false);
  }

  const requestReference = clean(body.requestReference);
  const notes = [
    "Trade account application (FPX website)",
    `Company type: ${businessType}`,
    `Timber categories: ${categories.join(", ")}`,
    `Supply route: ${supplyRoute}`,
    `Forklift on site: ${clean(body.forklift, "Not supplied")}`,
    `Truck access: ${clean(body.truckAccess, "Not supplied")}`,
    clean(body.port) ? `Export destination port: ${clean(body.port)}` : "",
    requestReference ? `From website request ${requestReference}` : "",
    clean(body.notes),
  ].filter(Boolean).join("\n");

  const business = await airtableCreate("Businesses", {
    Name: businessName,
    "Business Category": businessType,
    "Business User Role": "Sourcing",
    Roles: "Buyer",
    Website: clean(body.companyWebsite) || undefined,
    Address: clean(body.businessAddress) || undefined,
  });

  await airtableCreate("People", {
    Email: email,
    "First Name": firstName,
    "Last Name": lastName,
    Phone: clean(body.phone) || undefined,
    ...(business ? { Business: [business.id] } : {}),
    "Business Name Text (sign up)": businessName,
    "New Address": clean(body.businessAddress) || undefined,
    Roles: "Buyer",
    "Lead Status": "New Lead",
    "Lead Type": "Cold Lead",
    "Request To Sign Up": true,
    "Agree to FPX T's and C's": true,
    "Agree to marketing emails": body.agreeMarketing === true,
    "Notes (onboarding)": notes,
  });

  const key = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL;
  const to = process.env.CONTACT_TO_EMAIL;
  if (key && from) {
    await sendResend(key, {
      from: "FPX <" + from + ">",
      to: [email],
      reply_to: to || "support@fpx.nz",
      subject: "We have your FPX trade account application",
      text: [
        `Hi ${firstName},`,
        "",
        "Thanks, we have your application.",
        requestReference ? `Your request ${requestReference} will be linked to your account once access is approved.` : "We will review your application and come back to you.",
        "",
        "Kind regards,",
        "The FPX team",
        "https://www.fpx.nz",
      ].join("\n"),
    });
    if (to) {
      await sendResend(key, {
        from: "FPX Website <" + from + ">",
        to: [to],
        reply_to: email,
        subject: "FPX website trade account application",
        text: [
          `Name: ${firstName} ${lastName}`,
          `Business: ${businessName}`,
          `Email: ${email}`,
          `Phone: ${clean(body.phone, "Not supplied")}`,
          "",
          notes,
        ].join("\n"),
      });
    }
  }

  return publicSuccess("APP-RECEIVED", false);
}
