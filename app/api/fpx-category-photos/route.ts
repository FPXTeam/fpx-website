import { unstable_cache } from "next/cache";
import { NextResponse } from "next/server";
import { publicCategoryPhotos } from "@/lib/fpx-public-stock";

export const dynamic = "force-dynamic";
export const revalidate = 300;

const cachedCategoryPhotos = unstable_cache(publicCategoryPhotos, ["fpx-category-photos-lengthless-v2"], { revalidate: 300 });

export async function GET() {
  const result = await cachedCategoryPhotos();
  const categories = result.categories.map((item) => {
    const photos = item.photos.map((src) => `/api/fpx-category-photo?src=${encodeURIComponent(src)}`);
    return { ...item, photo: photos[0] || "", photos };
  });
  return NextResponse.json({ ...result, categories }, {
    headers: { "Cache-Control": result.configured ? "public, s-maxage=300, stale-while-revalidate=600" : "no-store" },
  });
}
