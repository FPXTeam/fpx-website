import { NextResponse } from "next/server";
import sharp from "sharp";

export const revalidate = 86400;

async function cornerStamp(buffer: Buffer): Promise<boolean> {
  const { data, info } = await sharp(buffer).resize(80, 60, { fit: "fill" }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  let stamp = 0;
  for (let y = 42; y < info.height; y += 1) {
    for (let x = 56; x < info.width; x += 1) {
      const index = (y * info.width + x) * info.channels;
      const red = data[index];
      const green = data[index + 1];
      const blue = data[index + 2];
      if (green > 120 && green > red + 40 && green > blue + 40) stamp += 1;
    }
  }
  return stamp >= 4;
}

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
  const stamped = width > 40 && height > 40 ? await cornerStamp(input) : false;
  const output = stamped
    ? await sharp(input).extract({ left: 0, top: 0, width: Math.floor(width * 0.78), height: Math.floor(height * 0.82) }).jpeg({ quality: 78 }).toBuffer()
    : await sharp(input).jpeg({ quality: 78 }).toBuffer();
  return new NextResponse(output, {
    headers: {
      "Content-Type": "image/jpeg",
      "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800",
    },
  });
}
