function clean(value: unknown): string {
  return String(value ?? "").replace(/\s+/g, " ").trim();
}

const BUSINESS_CATEGORY_MAP: Record<string, string> = {
  "Wood Processor": "Manufacturer",
  "Frame & Truss": "Frame & Truss",
  Merchant: "Merchant",
  Importer: "Export",
  "End User": "End User",
  Sawmill: "Sawmill",
  Manufacturer: "Manufacturer",
  "Fencing Contractor": "Fencing Contractor",
  "Civil & Infrastructure": "Civil & Infrastructure ",
  "Residential & Commercial Builder": "Residential & Commercial Builder",
  Port: "Port",
  Export: "Export",
  "Horticulture Packhouse": "Horticulture Packhouse",
  "Timber or building merchant": "Merchant",
  "Processor or manufacturer": "Manufacturer",
  "Export buyer": "Export",
  "Builder, contractor or end user": "End User",
};

export function mappedBusinessCategory(body: Record<string, unknown>): string {
  const rawTypes = Array.isArray(body.businessTypes) && body.businessTypes.length
    ? body.businessTypes
    : String(body.businessType ?? "").split(",");
  for (const raw of rawTypes) {
    const key = clean(raw);
    if (!key) continue;
    if (BUSINESS_CATEGORY_MAP[key]) return BUSINESS_CATEGORY_MAP[key];
  }
  return "";
}

export const TERMS_FIELD = "Agree to FPX T's and C's / Policy ";

export function businessRecordFields(body: Record<string, unknown>): Record<string, unknown> {
  const category = mappedBusinessCategory(body);
  return {
    "Business Name": clean(body.businessName),
    ...(category ? { "Business Category": [category] } : {}),
    "Business User Role": "Sourcing",
    "FPX Business User Type": ["Buyer"],
    ...(clean(body.companyWebsite) ? { Website: clean(body.companyWebsite) } : {}),
  };
}

export function peopleRecordFields(body: Record<string, unknown>, businessId: string, notes: string): Record<string, unknown> {
  return {
    Email: clean(body.email),
    "First Name": clean(body.firstName),
    "Last Name": clean(body.lastName),
    ...(clean(body.phone) ? { Phone: clean(body.phone) } : {}),
    ...(businessId ? { Businesses: [businessId] } : {}),
    "Business Name Text (sign up)": clean(body.businessName),
    ...(clean(body.businessAddress) ? { "Business Address Text (Sign Up)": clean(body.businessAddress) } : {}),
    "User Role": ["Buyer"],
    "User Type": ["Buyer"],
    "Lead Status": "New Lead",
    "Lead Type": "Cold Lead",
    "Request To Sign Up": true,
    [TERMS_FIELD]: true,
    "Agree to marketing emails": body.agreeMarketing === true,
    "Notes (onboarding)": notes,
    "Domestic user?": clean(body.supplyRoute) === "Export" ? "No" : "Yes",
    ...(clean(body.supplyRoute) !== "Export" && clean(body.forklift) ? { "Forklift on site? (sign up)": clean(body.forklift) } : {}),
    ...(clean(body.supplyRoute) !== "Export" && clean(body.truckAccess) ? { "Truck access (sign up)": clean(body.truckAccess) } : {}),
    ...(clean(body.supplyRoute) !== "New Zealand delivery" && clean(body.port) ? { "Port of Discharge": clean(body.port) } : {}),
    ...(Array.isArray(body.categoryIds) && body.categoryIds.length
      ? { "Favorites (Categories)": body.categoryIds.map((value) => clean(value)).filter((value) => value.startsWith("rec")) }
      : {}),
  };
}
