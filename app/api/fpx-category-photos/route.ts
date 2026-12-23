import { unstable_cache } from "next/cache";
import { NextResponse } from "next/server";
import { publicCategoryPhotos } from "@/lib/fpx-public-stock";

export const revalidate = 300;

const cachedCategoryPhotos = unstable_cache(publicCategoryPhotos, ["fpx-category-photos-lengthless-v5"], { revalidate: 300 });

export async function GET(request: Request) {
  if (new URL(request.url).searchParams.get("names") === "1") {
    const { airtableLengthlessNames, debugRoundwoodPhotos } = await import("@/lib/fpx-public-stock");
    if (new URL(request.url).searchParams.get("round") === "1") {
      return NextResponse.json(await debugRoundwoodPhotos(), { headers: { "Cache-Control": "no-store" } });
    }
    return NextResponse.json(await airtableLengthlessNames(), { headers: { "Cache-Control": "no-store" } });
  }
  const result = await cachedCategoryPhotos();
  const categories = result.categories.map((item) => {
    const photos = item.photos.map((src) => `/api/fpx-category-photo?src=${encodeURIComponent(src)}`);
    return { ...item, photo: photos[0] || "", photos };
  });
  return NextResponse.json({ ...result, categories }, {
    headers: { "Cache-Control": result.configured ? "public, s-maxage=300, stale-while-revalidate=86400" : "no-store" },
  });
}
