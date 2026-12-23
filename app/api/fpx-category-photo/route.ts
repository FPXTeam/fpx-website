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

async function cropWhiteCorner(buffer: Buffer): Promise<Buffer> {
  const meta = await sharp(buffer).metadata();
  const width = meta.width || 0;
  const height = meta.height || 0;
  if (width < 40 || height < 40) return buffer;
  const { data, info } = await sharp(buffer).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const whiteAt = (x: number, y: number) => {
    const index = (y * info.width + x) * info.channels;
    return data[index] > 232 && data[index + 1] > 232 && data[index + 2] > 232;
  };
  const columnWhite = (x: number, top: number, bottom: number) => {
    let white = 0;
    let count = 0;
    for (let y = top; y < bottom; y += 1) {
      count += 1;
      if (whiteAt(x, y)) white += 1;
    }
    return count ? white / count : 0;
  };
  const rowWhite = (y: number, left: number, right: number) => {
    let white = 0;
    let count = 0;
    for (let x = left; x < right; x += 1) {
      count += 1;
      if (whiteAt(x, y)) white += 1;
    }
    return count ? white / count : 0;
  };
  const cornerWhite = (left: number, top: number, right: number, bottom: number) => {
    let white = 0;
    let count = 0;
    const maxX = Math.min(left + 12, right);
    const maxY = Math.min(top + 12, bottom);
    for (let y = top; y < maxY; y += 1) {
      for (let x = left; x < maxX; x += 1) {
        count += 1;
        if (whiteAt(x, y)) white += 1;
      }
    }
    return count ? white / count : 0;
  };
  let left = 0;
  let top = 0;
  let right = width;
  let bottom = height;
  const centerWhite = (() => {
    let white = 0;
    let count = 0;
    const x0 = Math.floor(width * 0.35);
    const x1 = Math.floor(width * 0.65);
    const y0 = Math.floor(height * 0.35);
    const y1 = Math.floor(height * 0.65);
    for (let y = y0; y < y1; y += 1) {
      for (let x = x0; x < x1; x += 1) {
        count += 1;
        if (whiteAt(x, y)) white += 1;
      }
    }
    return count ? white / count : 0;
  })();
  if (cornerWhite(0, 0, width, height) < 0.2 || centerWhite > 0.35) return buffer;
  while (left < right - 40 && columnWhite(left, top, bottom) > 0.55) left += 1;
  while (right > left + 40 && columnWhite(right - 1, top, bottom) > 0.55) right -= 1;
  while (top < bottom - 40 && rowWhite(top, left, right) > 0.55) top += 1;
  while (bottom > top + 40 && rowWhite(bottom - 1, left, right) > 0.55) bottom -= 1;
  while (cornerWhite(left, top, right, bottom) > 0.02 && left < right - 40 && top < bottom - 40) {
    if (rowWhite(top, left, right) >= columnWhite(left, top, bottom)) top += 1;
    else left += 1;
  }
  while (left < right - 40 && columnWhite(left, top, bottom) > 0.2) left += 1;
  while (top < bottom - 40 && rowWhite(top, left, right) > 0.2) top += 1;
  if (left === 0 && top === 0 && right === width && bottom === height) return buffer;
  return sharp(buffer).extract({ left, top, width: right - left, height: bottom - top }).jpeg({ quality: 82 }).toBuffer();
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
  let pipeline = sharp(input);
  if (stamped && width > 40 && height > 40) {
    pipeline = sharp(input).extract({ left: 0, top: 0, width: Math.floor(width * 0.78), height: Math.floor(height * 0.82) });
  }
  const prepared = await pipeline.jpeg({ quality: 82 }).toBuffer();
  const output = await cropWhiteCorner(prepared);
  return new NextResponse(new Uint8Array(output), {
    headers: {
      "Content-Type": "image/jpeg",
      "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800",
    },
  });
}
