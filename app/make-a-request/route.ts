import { redesignDocument } from "@/lib/redesign-document";

// Full HTML document. It ships its own header, /styles.css and /site.js, so the Next.js root layout must not wrap it.
export const dynamic = "force-static";

export function GET() {
  return redesignDocument("make-a-request.html");
}
