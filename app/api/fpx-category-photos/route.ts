import { unstable_cache } from "next/cache";
import { NextResponse } from "next/server";
import { publicCategoryPhotos } from "@/lib/fpx-public-stock";

export const revalidate = 300;

const cachedCategoryPhotos = unstable_cache(publicCategoryPhotos, ["fpx-category-photos-lengthless-v14"], { revalidate: 300 });

function tidyCatalogueLabel(value: string) {
  return value.replace(/\buntreated\b/gi, "untreated").replace(/\s+/g, " ").trim();
}

export async function GET() {
  const result = await cachedCategoryPhotos();
  const categories = result.categories.map((item) => {
    const photos = item.photos.map((src) => src.startsWith("/images/") ? src : `/api/fpx-category-photo?v=r6b&src=${encodeURIComponent(src)}`);
    return { ...item, photo: photos[0] || "", photos, labels: (item.labels || []).map(tidyCatalogueLabel) };
  });
  return NextResponse.json({ ...result, categories }, {
    headers: { "Cache-Control": result.configured ? "public, s-maxage=300, stale-while-revalidate=86400" : "no-store" },
  });
}
