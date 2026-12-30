import { NextResponse } from "next/server";
import {
  airtableCreate,
  airtableCreateStrict,
  airtableFindByFormula,
  airtableGet,
  airtablePatchStrict,
} from "@/lib/airtable-write";
import { classifyPeople, isDoNotContact, linkIds, PEOPLE_FIELD, readField, type PeopleRecord } from "@/lib/people-classification";
import { businessRecordFields, peopleRecordFields } from "@/lib/trade-account-fields";
import {
  applicationFromBody,
  businessIdFromNotes,
  createdBusinessNote,
  internalNoteDetails,
  leadApplicationEntry,
  leadConversionFields,
  leadWarnings,
  newApplicantNotes,
  noteIsRecentApplication,
  NOTES_FIELD,
  NOTES_TABLE,
  peopleEmailFormula,
  peopleRecordUrl,
  withoutOptionalLeadFields,
  type ApplicationInput,
} from "@/lib/trade-account-existing";
import { categoryIdsFromValues } from "@/lib/trade-categories";
import { internalNotificationRecipients, staffAlertRecipients, websiteWritesAllowed } from "@/lib/website-write-guard";

const hits = new Map<string, number[]>();
const emailLocks = new Map<string, Promise<void>>();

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

async function withEmailLock<T>(email: string, work: () => Promise<T>): Promise<T> {
  const key = email.trim().toLowerCase();
  const previous = emailLocks.get(key) || Promise.resolve();
  let release: () => void = () => {};
  const current = new Promise<void>((resolve) => {
    release = resolve;
  });
  const chained = previous.then(() => current);
  emailLocks.set(key, chained);
  await previous;
  try {
    return await work();
  } finally {
    release();
    if (emailLocks.get(key) === chained) emailLocks.delete(key);
  }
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

function saveFailed() {
  return NextResponse.json({
    error: "We could not save your trade account details right now. Please try again or email support@fpx.nz.",
  }, { status: 502 });
}

async function lookupPeople(email: string): Promise<PeopleRecord[] | null> {
  return airtableFindByFormula("People", peopleEmailFormula(email));
}

async function rereadPeople(records: PeopleRecord[]): Promise<PeopleRecord[] | null> {
  const refreshed: PeopleRecord[] = [];
  for (const record of records) {
    const latest = await airtableGet("People", record.id);
    if (!latest) return null;
    refreshed.push(latest);
  }
  return refreshed;
}

async function verifySignupSaved(recordId: string): Promise<boolean> {
  const saved = await airtableGet("People", recordId);
  if (!saved) return false;
  return readField(saved.fields, PEOPLE_FIELD.requestToSignUp) === true;
}

async function sendApplicantAndStaffEmails(input: ApplicationInput, notes: string, skipApplicant: boolean) {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL;
  const staffTo = internalNotificationRecipients();
  if (!key || !from) return;
  if (!skipApplicant) {
    await sendResend(key, {
      from: "FPX <" + from + ">",
      to: [input.email],
      reply_to: staffTo[0] || "support@fpx.nz",
      subject: "We have your FPX trade account application",
      text: [
        `Hi ${input.firstName},`,
        "",
        "Thanks, we have your application.",
        input.requestReference ? `Your request ${input.requestReference} will be linked to your account once access is approved.` : "We will review your application and come back to you.",
        "",
        "Kind regards,",
        "The FPX team",
        "https://www.fpx.nz",
      ].join("\n"),
    });
  }
  if (staffTo.length) {
    await sendResend(key, {
      from: "FPX Website <" + from + ">",
      to: staffTo,
      reply_to: input.email,
      subject: "FPX website trade account application",
      text: [
        `Name: ${input.firstName} ${input.lastName}`,
        `Business: ${input.businessName}`,
        `Email: ${input.email}`,
        `Phone: ${input.phone || "Not supplied"}`,
        "",
        notes,
      ].join("\n"),
    });
  }
}

async function sendInternalAlert(input: ApplicationInput, reason: string, recordIds: string[]) {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL;
  const staffTo = staffAlertRecipients();
  if (!key || !from || !staffTo.length) return;
  await sendResend(key, {
    from: "FPX Website <" + from + ">",
    to: staffTo,
    reply_to: input.email,
    subject: "FPX website trade account needs review",
    text: [
      `Reason: ${reason}`,
      `Matching People records: ${recordIds.join(", ")}`,
      ...recordIds.map((recordId) => `Airtable: ${peopleRecordUrl(recordId)}`),
      `Name: ${input.firstName} ${input.lastName}`,
      `Business: ${input.businessName}`,
      `Email: ${input.email}`,
      `Phone: ${input.phone || "Not supplied"}`,
    ].join("\n"),
  });
}

async function linkedNotes(personId: string): Promise<PeopleRecord[] | null> {
  const person = await airtableGet("People", personId);
  if (!person) return null;
  const noteIds = linkIds(readField(person.fields, PEOPLE_FIELD.notes));
  const notes: PeopleRecord[] = [];
  for (const noteId of noteIds) {
    const note = await airtableGet(NOTES_TABLE, noteId);
    if (!note) return null;
    notes.push(note);
  }
  return notes;
}

async function recentApplicationNote(personId: string, submittedAt: string): Promise<boolean | null> {
  const notes = await linkedNotes(personId);
  if (!notes) return null;
  return notes.some((note) => noteIsRecentApplication(readField(note.fields, { id: NOTES_FIELD.details, name: "Note Details" }), submittedAt));
}

async function saveInternalNote(personId: string, details: string, submittedAt: string): Promise<boolean> {
  const created = await airtableCreateStrict(NOTES_TABLE, {
    [NOTES_FIELD.details]: details,
    [NOTES_FIELD.dateCreated]: submittedAt.slice(0, 10),
    [NOTES_FIELD.person]: [personId],
  });
  return Boolean(created?.id);
}

async function handleExisting(records: PeopleRecord[], input: ApplicationInput) {
  const submittedAt = new Date().toISOString();
  const refreshed = await rereadPeople(records);
  if (!refreshed) return saveFailed();
  const classified = classifyPeople(refreshed, input.email);
  if (classified.case === "new" || !classified.primary) return saveFailed();

  if (classified.case === "lead") {
    const record = classified.primary;
    const businesses = linkIds(readField(record.fields, PEOPLE_FIELD.businesses));
    let businessId = businesses[0] || "";
    let businessFields: Record<string, unknown> | null = null;
    if (businesses.length === 1) {
      const business = await airtableGet("Businesses", businesses[0]);
      businessFields = business?.fields || null;
    }
    if (!businesses.length) {
      const existingNotes = await linkedNotes(record.id);
      if (!existingNotes) return saveFailed();
      const reusedId = businessIdFromNotes(existingNotes);
      if (reusedId) {
        const reused = await airtableGet("Businesses", reusedId);
        if (reused?.id) businessId = reused.id;
      }
      if (!businessId) {
        const created = await airtableCreate("Businesses", businessRecordFields({
          businessName: input.businessName,
          businessType: input.businessType,
          companyWebsite: input.companyWebsite,
        }));
        if (!created?.id) {
          console.error("Trade account Businesses create failed");
          return saveFailed();
        }
        businessId = created.id;
        const linked = await airtablePatchStrict("People", record.id, {
          [PEOPLE_FIELD.businesses.id]: [businessId],
        });
        if (!linked?.id) {
          await saveInternalNote(record.id, createdBusinessNote(businessId, submittedAt), submittedAt);
          console.error("Trade account Businesses link failed");
          return saveFailed();
        }
      } else {
        const linked = await airtablePatchStrict("People", record.id, {
          [PEOPLE_FIELD.businesses.id]: [businessId],
        });
        if (!linked?.id) {
          console.error("Trade account Businesses reuse link failed");
          return saveFailed();
        }
      }
      const refreshedLead = await airtableGet("People", record.id);
      if (!refreshedLead) return saveFailed();
      Object.assign(record, refreshedLead);
    }
    const warnings = leadWarnings(record, input, businessFields);
    const conversion = leadConversionFields({
      record,
      input,
      businessId,
      warnings,
      submittedAt,
    });
    let patched = await airtablePatchStrict("People", record.id, conversion);
    if (!patched?.id) {
      patched = await airtablePatchStrict("People", record.id, withoutOptionalLeadFields(conversion));
    }
    if (!patched?.id || !(await verifySignupSaved(record.id))) {
      if (businessId && !businesses.length) {
        await saveInternalNote(record.id, createdBusinessNote(businessId, submittedAt), submittedAt);
      }
      console.error("Trade account lead conversion failed");
      return saveFailed();
    }
    await saveInternalNote(record.id, [
      leadApplicationEntry(input, warnings, submittedAt),
      `Matching People records: ${record.id}`,
    ].join("\n"), submittedAt);
    await sendApplicantAndStaffEmails(input, newApplicantNotes(input), isDoNotContact(record));
    return publicSuccess("APP-RECEIVED", false);
  }

  const personId = classified.primary.id;
  const recent = await recentApplicationNote(personId, submittedAt);
  if (recent === null) return saveFailed();
  if (!recent) {
    const saved = await saveInternalNote(personId, internalNoteDetails({
      input,
      reason: classified.reason,
      recordIds: classified.records.map((record) => record.id),
      submittedAt,
    }), submittedAt);
    if (!saved) {
      console.error("Trade account internal note failed");
      return saveFailed();
    }
    if (classified.case !== "live") {
      await sendInternalAlert(input, classified.reason, classified.records.map((record) => record.id));
    }
  }
  return publicSuccess("APP-RECEIVED", false);
}

async function handleNew(input: ApplicationInput, body: Record<string, unknown>, categoryIds: string[]) {
  const again = await lookupPeople(input.email);
  if (!again) return saveFailed();
  if (again.length) return handleExisting(again, input);

  const notes = newApplicantNotes(input);
  const business = await airtableCreate("Businesses", businessRecordFields(body));
  if (!business?.id) {
    console.error("Trade account Businesses create failed");
    return saveFailed();
  }
  const person = await airtableCreate("People", peopleRecordFields({ ...body, categoryIds }, business.id, notes));
  if (!person?.id || !(await verifySignupSaved(person.id))) {
    console.error("Trade account People create failed");
    return saveFailed();
  }
  await sendApplicantAndStaffEmails(input, notes, false);
  return publicSuccess("APP-RECEIVED", false);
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

  const requestReference = clean(body.requestReference);
  const input = applicationFromBody(body, {
    firstName,
    lastName,
    email,
    businessName,
    businessType,
    categories,
    categoryIds,
    supplyRoute,
    requestReference,
  });

  return withEmailLock(email, async () => {
    const existing = await lookupPeople(email);
    if (!existing) {
      console.error("Trade account People lookup failed");
      return saveFailed();
    }
    if (existing.length) return handleExisting(existing, input);
    return handleNew(input, body, categoryIds);
  });
}
