import { NextResponse } from "next/server";

export function GET(request: Request) {
  const url = new URL(request.url);
  const query = new URLSearchParams(url.search);
  if (!query.has("request")) query.set("request", "1");
  return NextResponse.redirect(new URL(`/george-seamless.html?${query.toString()}`, request.url), 302);
}
