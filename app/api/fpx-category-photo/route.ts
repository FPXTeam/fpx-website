import { NextResponse } from "next/server";
import sharp from "sharp";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const src = new URL(request.url).searchParams.get("src") || "";
  if (!src.startsWith("https://v5.airtableusercontent.com/")) {
    return NextResponse.json({ error: "Photo unavailable." }, { status: 400 });
  }
  const response = await fetch(src);
  if (!response.ok) return NextResponse.json({ error: "Photo unavailable." }, { status: 404 });
  const input = Buffer.from(await response.arrayBuffer());
  const image = sharp(input);
  const meta = await image.metadata();
  const width = meta.width || 0;
  const height = meta.height || 0;
  const cropped = width > 40 && height > 40
    ? await image.extract({ left: 0, top: 0, width: Math.floor(width * 0.72), height: Math.floor(height * 0.78) }).jpeg({ quality: 78 }).toBuffer()
    : await image.jpeg({ quality: 78 }).toBuffer();
  return new NextResponse(cropped, {
    headers: {
      "Content-Type": "image/jpeg",
      "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800",
    },
  });
}
