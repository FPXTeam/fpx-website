import { readFileSync } from "node:fs";
import path from "node:path";

const documents = {
  "fpx-sourcing.html": readFileSync(path.join(process.cwd(), "content/redesign/fpx-sourcing.html"), "utf8"),
  "make-a-request.html": readFileSync(path.join(process.cwd(), "content/redesign/make-a-request.html"), "utf8"),
  "beat-my-quote.html": readFileSync(path.join(process.cwd(), "content/redesign/beat-my-quote.html"), "utf8"),
} as const;

export function redesignDocument(filename: keyof typeof documents) {
  return new Response(documents[filename], {
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}
