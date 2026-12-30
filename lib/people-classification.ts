export type AirtableFields = Record<string, unknown>;

export type PeopleRecord = {
  id: string;
  fields?: AirtableFields;
};

export type SignupCase =
  | "new"
  | "lead"
  | "pending"
  | "live"
  | "activation"
  | "manual";

export type Classification = {
  case: SignupCase;
  reason: string;
  records: PeopleRecord[];
  primary: PeopleRecord | null;
};

const LEAD_STATUSES = new Set([
  "New Lead",
  "Missing Contact Details",
  "Ready to Invite",
  "Invited",
]);

const INTERNAL_DOMAINS = new Set(["fpx.nz", "sutcliffetrading.com"]);

export const PEOPLE_FIELD = {
  email: { id: "fldVVXyHdyASvokOG", name: "Email" },
  firstName: { id: "fldQHMBsXd9eeSTmW", name: "First Name" },
  lastName: { id: "fld85s9e8asOMDFwJ", name: "Last Name" },
  phone: { id: "fldTB1oOgY2mPHtq3", name: "Phone" },
  leadStatus: { id: "fldxV5ElmvfEFfs9d", name: "Lead Status" },
  fpxStatus: { id: "fldEtcrzOsvWUDI9O", name: "FPX Status" },
  requestToSignUp: { id: "fldJEMsCwNH9EawOK", name: "Request To Sign Up" },
  adminApproved: { id: "fldOOGBQcvi2jaP0a", name: "FPX Admin Approved" },
  onboarded: { id: "fldsCrJfTQshCLy3V", name: "Onboarded" },
  sentActivation: { id: "fldyE5r5eUAp8A0sW", name: "Sent Activation Link?" },
  invited: { id: "fldDVCGlqIBniMGyz", name: "Invited?" },
  deactivate: { id: "fldrtJSNPooZMLmD0", name: "DeActivate" },
  userRole: { id: "fldY09pO39TylwmkO", name: "User Role" },
  businesses: { id: "fldhl6HFXBLtf0wDS", name: "Businesses" },
  testUsers: { id: "fldnMEqZFu1wh7hD2", name: "Test Users" },
  firstLogin: { id: "fldcFKLqISNFlFvX6", name: "First time log in" },
  lastLogin: { id: "fld8EJC5VnVMkhW1i", name: "Last Login Date" },
  lastSeen: { id: "fldsDSDjslh7kkgsS", name: "Last Seen Activity" },
  unsubscribed: { id: "fldRoJSt87zyb7bsV", name: "Unsubscribed" },
  marketingStatus: { id: "fldfxFGhAHotAKIVu", name: "Marketing Status" },
  notesOnboarding: { id: "fldBxL3nRi4CEewrG", name: "Notes (onboarding)" },
  notes: { id: "fldCiehG1kagklZil", name: "Notes" },
  businessNameText: { id: "fldFYvZ2Fbofk1kud", name: "Business Name Text (sign up)" },
  businessAddress: { id: "fldFcOC5fRLgWSorN", name: "Business Address Text (Sign Up)" },
  domestic: { id: "fldgb67ppB6nQwaL6", name: "Domestic user?" },
  forklift: { id: "fldBmqv0Ibz0syUTx", name: "Forklift on site? (sign up)" },
  truck: { id: "flddS9MxzgY2Ue0kT", name: "Truck access (sign up)" },
  port: { id: "fld80kLIxpk6s28cC", name: "Port of Discharge" },
  favorites: { id: "fldFctba1xJbj4fQF", name: "Favorites (Categories)" },
  terms: { id: "fldOR3bzZCVGF4vxo", name: "Agree to FPX T's and C's / Policy " },
  marketing: { id: "fldrmXVMGjYRxKBco", name: "Agree to marketing emails" },
} as const;

export function normalizeEmail(value: unknown): string {
  return String(value ?? "").trim().toLowerCase();
}

export function readField(fields: AirtableFields | undefined, field: { id: string; name: string }): unknown {
  if (!fields) return undefined;
  if (field.id in fields) return fields[field.id];
  if (field.name in fields) return fields[field.name];
  return undefined;
}

export function textValue(value: unknown): string {
  if (value == null) return "";
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return String(value).trim();
  }
  if (Array.isArray(value)) return value.map((item) => textValue(item)).filter(Boolean).join(", ");
  if (typeof value === "object" && value && "name" in value) return textValue((value as { name?: unknown }).name);
  return "";
}

export function checked(value: unknown): boolean {
  return value === true;
}

export function listValue(value: unknown): string[] {
  if (Array.isArray(value)) return value.map((item) => textValue(item)).filter(Boolean);
  const text = textValue(value);
  return text ? [text] : [];
}

export function linkIds(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.map((item) => String(item ?? "").trim()).filter((item) => item.startsWith("rec"));
}

export function isBlank(value: unknown): boolean {
  if (value == null) return true;
  if (typeof value === "boolean") return false;
  if (Array.isArray(value)) return value.length === 0;
  return textValue(value) === "";
}

function emailDomain(email: string): string {
  const at = email.lastIndexOf("@");
  return at >= 0 ? email.slice(at + 1) : "";
}

function rolesOf(record: PeopleRecord): string[] {
  return listValue(readField(record.fields, PEOPLE_FIELD.userRole));
}

function businessesOf(record: PeopleRecord): string[] {
  return linkIds(readField(record.fields, PEOPLE_FIELD.businesses));
}

function statusOf(record: PeopleRecord): string {
  return textValue(readField(record.fields, PEOPLE_FIELD.fpxStatus));
}

function leadStatusOf(record: PeopleRecord): string {
  return textValue(readField(record.fields, PEOPLE_FIELD.leadStatus));
}

function hasLoginActivity(record: PeopleRecord): boolean {
  return !isBlank(readField(record.fields, PEOPLE_FIELD.firstLogin))
    || !isBlank(readField(record.fields, PEOPLE_FIELD.lastLogin))
    || !isBlank(readField(record.fields, PEOPLE_FIELD.lastSeen));
}

export function canSignIn(record: PeopleRecord): boolean {
  return checked(readField(record.fields, PEOPLE_FIELD.adminApproved))
    && statusOf(record) === "Active"
    && rolesOf(record).includes("Buyer")
    && businessesOf(record).length === 1
    && !checked(readField(record.fields, PEOPLE_FIELD.deactivate));
}

function isInternalOrTest(record: PeopleRecord, email: string): boolean {
  const roles = rolesOf(record);
  if (roles.includes("Admin") || roles.includes("ERP")) return true;
  if (checked(readField(record.fields, PEOPLE_FIELD.testUsers))) return true;
  return INTERNAL_DOMAINS.has(emailDomain(email));
}

function isLead(record: PeopleRecord): boolean {
  const roles = rolesOf(record);
  const businesses = businessesOf(record);
  return Boolean(normalizeEmail(readField(record.fields, PEOPLE_FIELD.email)))
    && statusOf(record) === "InActive"
    && LEAD_STATUSES.has(leadStatusOf(record))
    && !checked(readField(record.fields, PEOPLE_FIELD.requestToSignUp))
    && !checked(readField(record.fields, PEOPLE_FIELD.adminApproved))
    && !checked(readField(record.fields, PEOPLE_FIELD.onboarded))
    && !checked(readField(record.fields, PEOPLE_FIELD.sentActivation))
    && !checked(readField(record.fields, PEOPLE_FIELD.deactivate))
    && (roles.length === 0 || (roles.length === 1 && roles[0] === "Buyer"))
    && !hasLoginActivity(record)
    && businesses.length <= 1;
}

function isPending(record: PeopleRecord): boolean {
  return checked(readField(record.fields, PEOPLE_FIELD.requestToSignUp))
    && statusOf(record) === "Pending Approval"
    && !checked(readField(record.fields, PEOPLE_FIELD.adminApproved))
    && !checked(readField(record.fields, PEOPLE_FIELD.onboarded))
    && !checked(readField(record.fields, PEOPLE_FIELD.sentActivation))
    && !checked(readField(record.fields, PEOPLE_FIELD.deactivate));
}

export function classifyPeople(records: PeopleRecord[], submittedEmail: string): Classification {
  const email = normalizeEmail(submittedEmail);
  const unique = records.filter((record) => {
    const stored = readField(record.fields, PEOPLE_FIELD.email);
    if (stored == null || stored === "") return true;
    return normalizeEmail(stored) === email;
  });

  if (!records.length) {
    return { case: "new", reason: "No matching People record", records: [], primary: null };
  }
  if (!unique.length) {
    return { case: "manual", reason: "Lookup returned records that did not match the submitted email", records, primary: records[0] };
  }

  const sorted = [...unique].sort((a, b) => a.id.localeCompare(b.id));
  const primary = sorted[0];

  if (sorted.length > 1) {
    return {
      case: "manual",
      reason: "Duplicate People records share this email",
      records: sorted,
      primary,
    };
  }

  if (checked(readField(primary.fields, PEOPLE_FIELD.deactivate))) {
    return { case: "manual", reason: "Account is deactivated", records: sorted, primary };
  }

  if (isInternalOrTest(primary, email || normalizeEmail(readField(primary.fields, PEOPLE_FIELD.email)))) {
    if (canSignIn(primary)) {
      return { case: "live", reason: "Internal or test account can already sign in", records: sorted, primary };
    }
    return { case: "manual", reason: "Internal or test account needs manual review", records: sorted, primary };
  }

  if (canSignIn(primary)) {
    return { case: "live", reason: "Live buyer account", records: sorted, primary };
  }

  if (checked(readField(primary.fields, PEOPLE_FIELD.adminApproved)) || checked(readField(primary.fields, PEOPLE_FIELD.onboarded))) {
    return { case: "activation", reason: "Approved or onboarded but cannot sign in yet", records: sorted, primary };
  }

  if (isPending(primary)) {
    return { case: "pending", reason: "Already awaiting approval", records: sorted, primary };
  }

  if (rolesOf(primary).includes("Seller")) {
    return { case: "manual", reason: "Supplier account", records: sorted, primary };
  }

  if (leadStatusOf(primary) === "Do Not Contact") {
    return { case: "manual", reason: "Do Not Contact", records: sorted, primary };
  }

  if (isLead(primary)) {
    return { case: "lead", reason: "Existing lead", records: sorted, primary };
  }

  return { case: "manual", reason: "Record does not match a convertible lead", records: sorted, primary };
}

export function isDoNotContact(record: PeopleRecord | null): boolean {
  return Boolean(record && leadStatusOf(record) === "Do Not Contact");
}
