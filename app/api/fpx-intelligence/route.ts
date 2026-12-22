import { NextResponse } from "next/server";
import { publicIntelligence } from "@/lib/fpx-public-intelligence";

export async function GET() {
  const result = await publicIntelligence();
  return NextResponse.json(result, {
    headers: {
      "Cache-Control": result.configured ? "public, s-maxage=3600, stale-while-revalidate=86400" : "no-store",
    },
  });
}
