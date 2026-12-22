import { NextResponse } from "next/server";

export function GET(request: Request) {
  return NextResponse.redirect(new URL("/george-seamless.html?request=1", request.url), 302);
}
