import { unstable_cache } from "next/cache";
import { NextResponse } from "next/server";
import { publicCategoryPhotos } from "@/lib/fpx-public-stock";

export const dynamic = "force-dynamic";
export const revalidate = 300;

const cachedCategoryPhotos = unstable_cache(publicCategoryPhotos, ["fpx-category-photos-lengthless-clean"], { revalidate: 300 });

export async function GET() {
  const result = await cachedCategoryPhotos();
  console.log("FPX category photo categories", result.categories.map((item) => item.category));
  return NextResponse.json(result, {
    headers: { "Cache-Control": result.configured ? "public, s-maxage=300, stale-while-revalidate=600" : "no-store" },
  });
}
