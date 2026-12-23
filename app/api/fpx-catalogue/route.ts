import { NextResponse } from "next/server";
import { publicCatalogue, publicProducts } from "@/lib/fpx-public-stock";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const headers = { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120" };
  if (params.get("list") === "1") {
    const result = await publicCatalogue({
      q: params.get("q") || "",
      group: params.get("group") || "",
      category: params.get("category") || "",
    });
    return NextResponse.json(result, { headers });
  }
  const query = params.get("q") || "";
  const result = await publicProducts(query);
  return NextResponse.json(result, { headers });
}
