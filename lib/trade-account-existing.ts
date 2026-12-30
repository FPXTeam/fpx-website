import {
  PEOPLE_FIELD,
  checked,
  isBlank,
  linkIds,
  listValue,
  normalizeEmail,
  readField,
  textValue,
  type PeopleRecord,
} from "@/lib/people-classification";

export const APPLICATION_NOTE_MARKER = "FPX website trade-account";
export const CREATED_BUSINESS_MARKER = "Created business";
export const NOTES_TABLE = "Notes";
export const NOTES_FIELD = {
  details: "fld5CKt7zKVSLV345",
  dateCreated: "fldyAB6SWWEUKUiEY",
  person: "fldeHZh5SslKTK24g",
} as const;
export const AIRTABLE_BASE_ID = "app5jIfgoCFGgXZHO";
export const PEOPLE_TABLE_ID = "tblQpht4TY2e1KkNs";

const TRUCK_ACCESS_MAP: Record<string, string> = {
  "Truck and trailer": "Truck and Trailer",
  "Truck and Trailer": "Truck and Trailer",
  "Truck (rigid)": "Truck",
  Truck: "Truck",
  HIAB: "Hiab",
  Hiab: "Hiab",
  Collection: "Collection",
};

const PORT_CHOICES = new Set(["London Gateway"]);
const FORKLIFT_CHOICES = new Set(["Yes", "No"]);
const OPTIONAL_LEAD_FIELDS = [
  "fldBmqv0Ibz0syUTx",
  "flddS9MxzgY2Ue0kT",
  "fld80kLIxpk6s28cC",
];

export type ApplicationInput = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  businessName: string;
  businessType: string;
  businessAddress: string;
  companyWebsite: string;
  categories: string[];
  categoryIds: string[];
  supplyRoute: string;
  forklift: string;
  truckAccess: string;
  port: string;
  notes: string;
  agreeMarketing: boolean;
  requestReference: string;
};

function clean(value: unknown, fallback = ""): string {
  const text = String(value ?? "").replace(/\s+/g, " ").trim();
  return text || fallback;
}

export function applicationFromBody(body: Record<string, unknown>, extras: {
  firstName: string;
  lastName: string;
  email: string;
  businessName: string;
  businessType: string;
  categories: string[];
  categoryIds: string[];
  supplyRoute: string;
  requestReference: string;
}): ApplicationInput {
  return {
    firstName: extras.firstName,
    lastName: extras.lastName,
    email: extras.email,
    phone: clean(body.phone),
    businessName: extras.businessName,
    businessType: extras.businessType,
    businessAddress: clean(body.businessAddress),
    companyWebsite: clean(body.companyWebsite),
    categories: extras.categories,
    categoryIds: extras.categoryIds,
    supplyRoute: extras.supplyRoute,
    forklift: extras.supplyRoute === "Export" ? "" : clean(body.forklift),
    truckAccess: extras.supplyRoute === "Export" ? "" : clean(body.truckAccess),
    port: extras.supplyRoute === "New Zealand delivery" ? "" : clean(body.port),
    notes: clean(body.notes),
    agreeMarketing: body.agreeMarketing === true,
    requestReference: extras.requestReference,
  };
}

export function submittedApplicationLines(input: ApplicationInput): string[] {
  return [
    `Name: ${input.firstName} ${input.lastName}`.trim(),
    `Email: ${input.email}`,
    `Phone: ${input.phone || "Not supplied"}`,
    `Business: ${input.businessName}`,
    input.companyWebsite ? `Website: ${input.companyWebsite}` : "",
    input.businessAddress ? `Address: ${input.businessAddress}` : "",
    `Company type: ${input.businessType}`,
    `Timber categories: ${input.categories.join(", ") || "Not supplied"}`,
    `Supply route: ${input.supplyRoute}`,
    `Domestic user?: ${input.supplyRoute === "Export" ? "No" : "Yes"}`,
    input.supplyRoute === "Export" ? "" : `Forklift on site: ${input.forklift || "Not supplied"}`,
    input.supplyRoute === "Export" ? "" : `Truck access: ${input.truckAccess || "Not supplied"}`,
    input.supplyRoute === "New Zealand delivery" ? "" : (input.port ? `Port of discharge: ${input.port}` : ""),
    `Marketing preference submitted: ${input.agreeMarketing ? "yes" : "no"}`,
    input.requestReference ? `From website request ${input.requestReference}` : "",
    input.notes,
  ].filter(Boolean);
}

export function newApplicantNotes(input: ApplicationInput): string {
  return [
    "Trade account application (FPX website)",
    `Company type: ${input.businessType}`,
    `Timber categories: ${input.categories.join(", ")}`,
    `Supply route: ${input.supplyRoute}`,
    `Domestic user?: ${input.supplyRoute === "Export" ? "No" : "Yes"}`,
    input.supplyRoute === "Export" ? "" : `Forklift on site: ${input.forklift || "Not supplied"}`,
    input.supplyRoute === "Export" ? "" : `Truck access: ${input.truckAccess || "Not supplied"}`,
    input.supplyRoute === "New Zealand delivery" ? "" : (input.port ? `Port of discharge: ${input.port}` : ""),
    input.requestReference ? `From website request ${input.requestReference}` : "",
    input.notes,
  ].filter(Boolean).join("\n");
}

export function leadApplicationEntry(input: ApplicationInput, warnings: string[], submittedAt: string): string {
  return [
    `${APPLICATION_NOTE_MARKER} ${submittedAt}`,
    "Existing lead converted to pending approval from the FPX website.",
    ...submittedApplicationLines(input),
    ...warnings.map((warning) => `Warning: ${warning}`),
  ].join("\n");
}

export function internalNoteDetails(options: {
  input: ApplicationInput;
  reason: string;
  recordIds: string[];
  submittedAt: string;
}): string {
  return [
    `${APPLICATION_NOTE_MARKER} ${options.submittedAt}`,
    `Reason: ${options.reason}`,
    `Matching People records: ${options.recordIds.join(", ")}`,
    ...submittedApplicationLines(options.input),
  ].join("\n");
}

export function appendOnboardingNotes(existing: unknown, entry: string): string {
  const current = textValue(existing);
  return current ? `${current}\n\n${entry}` : entry;
}

function fillIfBlank(fields: Record<string, unknown>, fieldId: string, current: unknown, next: unknown) {
  if (!isBlank(next) && isBlank(current)) fields[fieldId] = next;
}

export function leadConversionFields(options: {
  record: PeopleRecord;
  input: ApplicationInput;
  businessId: string;
  warnings: string[];
  submittedAt: string;
}): Record<string, unknown> {
  const { record, input, businessId, warnings, submittedAt } = options;
  const fields: Record<string, unknown> = {
    [PEOPLE_FIELD.requestToSignUp.id]: true,
    [PEOPLE_FIELD.businessNameText.id]: input.businessName,
    [PEOPLE_FIELD.terms.id]: true,
    [PEOPLE_FIELD.notesOnboarding.id]: appendOnboardingNotes(
      readField(record.fields, PEOPLE_FIELD.notesOnboarding),
      leadApplicationEntry(input, warnings, submittedAt),
    ),
  };

  fillIfBlank(fields, PEOPLE_FIELD.firstName.id, readField(record.fields, PEOPLE_FIELD.firstName), input.firstName);
  fillIfBlank(fields, PEOPLE_FIELD.lastName.id, readField(record.fields, PEOPLE_FIELD.lastName), input.lastName);
  fillIfBlank(fields, PEOPLE_FIELD.phone.id, readField(record.fields, PEOPLE_FIELD.phone), input.phone);

  const roles = listValue(readField(record.fields, PEOPLE_FIELD.userRole));
  if (!roles.length) fields[PEOPLE_FIELD.userRole.id] = ["Buyer"];

  const businesses = linkIds(readField(record.fields, PEOPLE_FIELD.businesses));
  if (!businesses.length && businessId) fields[PEOPLE_FIELD.businesses.id] = [businessId];

  fillIfBlank(fields, PEOPLE_FIELD.businessAddress.id, readField(record.fields, PEOPLE_FIELD.businessAddress), input.businessAddress);
  fillIfBlank(
    fields,
    PEOPLE_FIELD.domestic.id,
    readField(record.fields, PEOPLE_FIELD.domestic),
    input.supplyRoute === "Export" ? "No" : "Yes",
  );
  if (input.supplyRoute !== "Export") {
    const forklift = mappedForklift(input.forklift);
    const truck = mappedTruckAccess(input.truckAccess);
    if (forklift) fillIfBlank(fields, PEOPLE_FIELD.forklift.id, readField(record.fields, PEOPLE_FIELD.forklift), forklift);
    if (truck.length) fillIfBlank(fields, PEOPLE_FIELD.truck.id, readField(record.fields, PEOPLE_FIELD.truck), truck);
  }
  if (input.supplyRoute !== "New Zealand delivery") {
    const port = mappedPort(input.port);
    if (port.length) fillIfBlank(fields, PEOPLE_FIELD.port.id, readField(record.fields, PEOPLE_FIELD.port), port);
  }
  const categoryIds = input.categoryIds.filter((value) => value.startsWith("rec"));
  fillIfBlank(fields, PEOPLE_FIELD.favorites.id, readField(record.fields, PEOPLE_FIELD.favorites), categoryIds);

  return fields;
}

export function leadWarnings(record: PeopleRecord, input: ApplicationInput, business?: Record<string, unknown> | null): string[] {
  const warnings: string[] = [];
  const existingFirst = textValue(readField(record.fields, PEOPLE_FIELD.firstName));
  const existingLast = textValue(readField(record.fields, PEOPLE_FIELD.lastName));
  const existingPhone = textValue(readField(record.fields, PEOPLE_FIELD.phone));
  const existingBusiness = textValue(readField(record.fields, PEOPLE_FIELD.businessNameText));
  if (existingFirst && existingFirst !== input.firstName) warnings.push(`Submitted first name differs from stored value (${existingFirst})`);
  if (existingLast && existingLast !== input.lastName) warnings.push(`Submitted last name differs from stored value (${existingLast})`);
  if (existingPhone && input.phone && existingPhone !== input.phone) warnings.push(`Submitted phone differs from stored value (${existingPhone})`);
  if (existingBusiness && existingBusiness !== input.businessName) warnings.push(`Submitted business name differs from stored sign-up name (${existingBusiness})`);
  if (checked(readField(record.fields, PEOPLE_FIELD.unsubscribed))) warnings.push("Person is unsubscribed from marketing");
  const marketingStatus = textValue(readField(record.fields, PEOPLE_FIELD.marketingStatus));
  if (marketingStatus) warnings.push(`Marketing Status is ${marketingStatus}`);
  const existingMarketing = readField(record.fields, PEOPLE_FIELD.marketing);
  if (existingMarketing === true || existingMarketing === false) {
    warnings.push(`Existing marketing consent left unchanged (${existingMarketing ? "yes" : "no"})`);
  }
  if (business) {
    const types = listValue(business["FPX Business User Type"] ?? business.fldniSXMOQf4WxuGb);
    if (types.includes("Seller")) warnings.push("Linked business is a supplier");
    const statuses = listValue(business["FPX Users Status"] ?? business.fldATFb5f9GgIRm1X);
    if (statuses.some((status) => status === "Active" || status === "Approved")) {
      warnings.push("Linked business already has approved users");
    }
    const linkedName = textValue(business["Business Name"] ?? business.fld8VknMRWv2YsW3x);
    if (linkedName && linkedName !== input.businessName) {
      warnings.push(`Submitted business name differs from linked business (${linkedName})`);
    }
  } else if (linkIds(readField(record.fields, PEOPLE_FIELD.businesses)).length === 1) {
    warnings.push("Linked business could not be checked");
  }
  return warnings;
}

export function noteIsRecentApplication(details: unknown, submittedAt: string, windowMs = 24 * 60 * 60 * 1000): boolean {
  const text = textValue(details);
  if (!text.includes(APPLICATION_NOTE_MARKER)) return false;
  const match = text.match(new RegExp(`${APPLICATION_NOTE_MARKER} ([0-9T:.Z+-]+)`));
  if (!match) return false;
  const then = Date.parse(match[1]);
  const now = Date.parse(submittedAt);
  if (!Number.isFinite(then) || !Number.isFinite(now)) return false;
  return now - then < windowMs;
}

export function mappedTruckAccess(value: string): string[] {
  const mapped = TRUCK_ACCESS_MAP[value];
  return mapped ? [mapped] : [];
}

export function mappedPort(value: string): string[] {
  return PORT_CHOICES.has(value) ? [value] : [];
}

export function mappedForklift(value: string): string {
  return FORKLIFT_CHOICES.has(value) ? value : "";
}

export function withoutOptionalLeadFields(fields: Record<string, unknown>): Record<string, unknown> {
  const next = { ...fields };
  for (const fieldId of OPTIONAL_LEAD_FIELDS) delete next[fieldId];
  return next;
}

export function peopleRecordUrl(recordId: string): string {
  return `https://airtable.com/${AIRTABLE_BASE_ID}/${PEOPLE_TABLE_ID}/${recordId}`;
}

export function createdBusinessNote(businessId: string, submittedAt: string): string {
  return [
    `${APPLICATION_NOTE_MARKER} ${submittedAt}`,
    `${CREATED_BUSINESS_MARKER} ${businessId} for a website trade account application.`,
  ].join("\n");
}

export function businessIdFromNotes(notes: Array<{ fields?: Record<string, unknown> }>): string {
  for (const note of notes) {
    const text = textValue(readField(note.fields, { id: NOTES_FIELD.details, name: "Note Details" }));
    const match = text.match(new RegExp(`${CREATED_BUSINESS_MARKER} (rec[a-zA-Z0-9]+)`));
    if (match) return match[1];
  }
  return "";
}

export function peopleEmailFormula(email: string): string {
  const safe = normalizeEmail(email).replace(/\\/g, "\\\\").replace(/'/g, "\\'");
  return `LOWER(TRIM({Email}&''))='${safe}'`;
}
