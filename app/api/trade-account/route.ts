import { NextResponse } from "next/server";
import { airtableCreate, airtableFindByFormula } from "@/lib/airtable-write";
import { businessRecordFields, peopleRecordFields } from "@/lib/trade-account-fields";
import { categoryIdsFromValues } from "@/lib/trade-categories";
import { internalNotificationRecipients, websiteWritesAllowed } from "@/lib/website-write-guard";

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

function publicSuccess(reference: string, dryRun: boolean, businessCreated = false, personCreated = false) {
  return NextResponse.json({ ok: true, reference, dryRun, businessCreated, personCreated });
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
  const skipCategories = body.skipCategories === true || body.skipCategories === "true" || body.skipCategories === "on";
  const categoryIds = categoryIdsFromValues(Array.isArray(body.categoryIds) && body.categoryIds.length ? body.categoryIds : body.categories);
  const categories = Array.isArray(body.categories) ? body.categories.map((item) => clean(item)).filter(Boolean) : [];
  const agreeTerms = body.agreeTerms === true || body.agreeTerms === "true" || body.agreeTerms === "on";

  if (!firstName || !lastName || !email || !businessName) {
    return NextResponse.json({ error: "Please complete your name, email and business name." }, { status: 400 });
  }
  if (!/^\S+@\S+\.\S+$/.test(email) || email.length > 254) {
    return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
  }
  if (!businessType) return NextResponse.json({ error: "Please choose a company type." }, { status: 400 });
  if (!skipCategories && !categoryIds.length && !categories.length) return NextResponse.json({ error: "Please choose at least one timber category." }, { status: 400 });
  if (!supplyRoute) return NextResponse.json({ error: "Please choose a supply route." }, { status: 400 });
  if (!agreeTerms) return NextResponse.json({ error: "Please agree to the FPX terms and privacy policy." }, { status: 400 });
  const domestic = supplyRoute === "New Zealand delivery" || supplyRoute === "Both";
  const exportRoute = supplyRoute === "Export" || supplyRoute === "Both";
  if (domestic && !clean(body.forklift)) {
    return NextResponse.json({ error: "Please confirm whether a forklift is available." }, { status: 400 });
  }
  if (domestic && !clean(body.truckAccess)) {
    return NextResponse.json({ error: "Please choose a truck access option." }, { status: 400 });
  }
  if (domestic && clean(body.forklift) === "No" && !["HIAB", "Hiab", "Collection"].includes(clean(body.truckAccess))) {
    return NextResponse.json({ error: "No forklift: HIAB delivery or collection is required." }, { status: 400 });
  }
  if (exportRoute && !clean(body.port)) {
    return NextResponse.json({ error: "Please add a port of discharge." }, { status: 400 });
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
    `Domestic user?: ${supplyRoute === "Export" ? "No" : "Yes"}`,
    supplyRoute === "Export" ? "" : `Forklift on site: ${clean(body.forklift, "Not supplied")}`,
    supplyRoute === "Export" ? "" : `Truck access: ${clean(body.truckAccess, "Not supplied")}`,
    supplyRoute === "New Zealand delivery" ? "" : (clean(body.port) ? `Port of discharge: ${clean(body.port)}` : ""),
    requestReference ? `From website request ${requestReference}` : "",
    clean(body.notes),
  ].filter(Boolean).join("\n");

  const business = await airtableCreate("Businesses", businessRecordFields(body));
  if (!business?.id) {
    console.error("Trade account Businesses create failed");
    return NextResponse.json({
      error: "We could not save your trade account details right now. Please try again or email info@fpx.nz.",
      businessCreated: false,
      personCreated: false,
    }, { status: 502 });
  }
  const person = await airtableCreate("People", peopleRecordFields({ ...body, categoryIds }, business.id, notes));
  if (!person?.id) {
    console.error("Trade account People create failed");
    return NextResponse.json({
      error: "We could not save your trade account details right now. Please try again or email info@fpx.nz.",
      businessCreated: true,
      personCreated: false,
    }, { status: 502 });
  }
  const businessCreated = true;
  const personCreated = true;

  const key = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL;
  const staffTo = internalNotificationRecipients();
  if (key && from) {
    await sendResend(key, {
      from: "FPX <" + from + ">",
      to: [email],
      reply_to: staffTo[0] || "support@fpx.nz",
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
    if (staffTo.length) {
      await sendResend(key, {
        from: "FPX Website <" + from + ">",
        to: staffTo,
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

  return publicSuccess("APP-RECEIVED", false, businessCreated, personCreated);
}
