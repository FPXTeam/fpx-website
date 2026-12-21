import { NextResponse } from "next/server";
import { publicProducts } from "@/lib/fpx-public-stock";

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get("q") || "";
  const result = await publicProducts(query);
  return NextResponse.json(result, {
    headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120" },
  });
}
