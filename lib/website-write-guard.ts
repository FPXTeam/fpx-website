export function websiteWritesAllowed(recipientEmail?: string): boolean {
  if (process.env.VERCEL_ENV === "production") return true;
  if (process.env.FPX_WEBSITE_PREVIEW_LIVE !== "true") return false;
  const email = String(recipientEmail || "").trim().toLowerCase();
  if (!email) return false;
  const allowed = String(process.env.FPX_WEBSITE_TEST_RECIPIENTS || "")
    .split(",")
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);
  return allowed.includes(email);
}
