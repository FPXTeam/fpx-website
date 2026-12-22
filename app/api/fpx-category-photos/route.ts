import { NextResponse } from "next/server";
import { inspectPhotoAttachments, publicCategoryPhotos } from "@/lib/fpx-public-stock";

export async function GET(request: Request) {
  if (new URL(request.url).searchParams.get("inspect") === "1") {
    return NextResponse.json(await inspectPhotoAttachments(), { headers: { "Cache-Control": "no-store" } });
  }
  const result = await publicCategoryPhotos();
  return NextResponse.json(result, {
    headers: { "Cache-Control": result.configured ? "public, s-maxage=120, stale-while-revalidate=300" : "no-store" },
  });
}
