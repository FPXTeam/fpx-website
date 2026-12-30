export function websiteTestRecipients(): string[] {
  return String(process.env.FPX_WEBSITE_TEST_RECIPIENTS || "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
}

export function websiteWritesAllowed(recipientEmail?: string): boolean {
  if (process.env.VERCEL_ENV === "production") return true;
  if (process.env.FPX_WEBSITE_PREVIEW_LIVE !== "true") return false;
  const email = String(recipientEmail || "").trim().toLowerCase();
  if (!email) return false;
  return websiteTestRecipients().some((value) => value.toLowerCase() === email);
}

export function internalNotificationRecipients(): string[] {
  if (process.env.VERCEL_ENV === "production") {
    const to = String(process.env.CONTACT_TO_EMAIL || "").trim();
    return to ? [to] : [];
  }
  return websiteTestRecipients();
}

export function staffAlertRecipients(): string[] {
  if (process.env.VERCEL_ENV === "production") {
    const recipients: string[] = [];
    const to = String(process.env.CONTACT_TO_EMAIL || "").trim();
    if (to) recipients.push(to);
    if (!recipients.some((value) => value.toLowerCase() === "support@fpx.nz")) {
      recipients.push("support@fpx.nz");
    }
    return recipients;
  }
  return websiteTestRecipients();
}
