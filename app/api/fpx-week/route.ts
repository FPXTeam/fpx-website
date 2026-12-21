import { NextResponse } from "next/server";
import { publicWeek } from "@/lib/fpx-public-stock";

export async function GET() {
  const week = await publicWeek();
  return NextResponse.json(week, {
    headers: {
      "Cache-Control": week.configured ? "public, s-maxage=120, stale-while-revalidate=300" : "no-store",
    },
  });
}
