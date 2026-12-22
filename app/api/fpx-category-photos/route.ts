import { NextResponse } from "next/server";
import { publicCategoryPhotos } from "@/lib/fpx-public-stock";

export async function GET() {
  const result = await publicCategoryPhotos();
  return NextResponse.json(result, {
    headers: { "Cache-Control": result.configured ? "public, s-maxage=120, stale-while-revalidate=300" : "no-store" },
  });
}
