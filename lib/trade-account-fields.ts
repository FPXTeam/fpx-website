function clean(value: unknown): string {
  return String(value ?? "").replace(/\s+/g, " ").trim();
}

export const TERMS_FIELD = "Agree to FPX T's and C's / Policy ";

export function businessRecordFields(body: Record<string, unknown>): Record<string, unknown> {
  return {
    "Business Name": clean(body.businessName),
    "Business Category": clean(body.businessType),
    "Business User Role": ["Buyer"],
    "FPX Business User Type": "Buyer",
    "Account Type": "Buyer",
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
    "User Type": "Buyer",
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
