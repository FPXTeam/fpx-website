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
  const cornerWhite = (x0: number, y0: number, x1: number, y1: number) => {
    let white = 0;
    let count = 0;
    for (let y = y0; y < y1; y += 1) {
      for (let x = x0; x < x1; x += 1) {
        count += 1;
        if (whiteAt(x, y)) white += 1;
      }
    }
    return count ? white / count : 0;
  };
  const anyCornerWhite = (left: number, top: number, right: number, bottom: number) => Math.max(
    cornerWhite(left, top, Math.min(left + 12, right), Math.min(top + 12, bottom)),
    cornerWhite(Math.max(right - 12, left), top, right, Math.min(top + 12, bottom)),
    cornerWhite(left, Math.max(bottom - 12, top), Math.min(left + 12, right), bottom),
    cornerWhite(Math.max(right - 12, left), Math.max(bottom - 12, top), right, bottom),
  );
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
  if (anyCornerWhite(0, 0, width, height) < 0.2 || centerWhite > 0.35) return buffer;
  while (left < right - 40 && columnWhite(left, top, bottom) > 0.55) left += 1;
  while (right > left + 40 && columnWhite(right - 1, top, bottom) > 0.55) right -= 1;
  while (top < bottom - 40 && rowWhite(top, left, right) > 0.55) top += 1;
  while (bottom > top + 40 && rowWhite(bottom - 1, left, right) > 0.55) bottom -= 1;
  for (let step = 0; step < width + height && anyCornerWhite(left, top, right, bottom) > 0.02 && right - left > 40 && bottom - top > 40; step += 1) {
    const topLeft = cornerWhite(left, top, Math.min(left + 12, right), Math.min(top + 12, bottom));
    const topRight = cornerWhite(Math.max(right - 12, left), top, right, Math.min(top + 12, bottom));
    const bottomLeft = cornerWhite(left, Math.max(bottom - 12, top), Math.min(left + 12, right), bottom);
    const bottomRight = cornerWhite(Math.max(right - 12, left), Math.max(bottom - 12, top), right, bottom);
    const worst = Math.max(topLeft, topRight, bottomLeft, bottomRight);
    if (worst === topLeft || worst === topRight) {
      if (rowWhite(top, left, right) >= Math.max(columnWhite(left, top, bottom), columnWhite(right - 1, top, bottom))) top += 1;
      else if (topLeft >= topRight) left += 1;
      else right -= 1;
    } else if (rowWhite(bottom - 1, left, right) >= Math.max(columnWhite(left, top, bottom), columnWhite(right - 1, top, bottom))) bottom -= 1;
    else if (bottomLeft >= bottomRight) left += 1;
    else right -= 1;
  }
  while (left < right - 40 && columnWhite(left, top, bottom) > 0.2) left += 1;
  while (right > left + 40 && columnWhite(right - 1, top, bottom) > 0.2) right -= 1;
  while (top < bottom - 40 && rowWhite(top, left, right) > 0.2) top += 1;
  while (bottom > top + 40 && rowWhite(bottom - 1, left, right) > 0.2) bottom -= 1;
  if (left === 0 && top === 0 && right === width && bottom === height) return buffer;
  return sharp(buffer).extract({ left, top, width: right - left, height: bottom - top }).jpeg({ quality: 82 }).toBuffer();
}

export async function GET(request: Request) {
  const src = new URL(request.url).searchParams.get("src") || "";
  if (!src.startsWith("https://v5.airtableusercontent.com/")) {
    return NextResponse.json({ error: "Photo unavailable." }, { status: 400, headers: { "Cache-Control": "no-store" } });
  }
  let response: Response;
  try {
    response = await fetch(src);
  } catch {
    return NextResponse.json({ error: "Photo unavailable." }, { status: 502, headers: { "Cache-Control": "no-store" } });
  }
  if (!response.ok) return NextResponse.json({ error: "Photo unavailable." }, { status: 404, headers: { "Cache-Control": "no-store" } });
  let output: Buffer;
  try {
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
    output = await cropWhiteCorner(prepared);
  } catch {
    // Never return a cacheable or non-image body that a phone could keep showing as a broken icon.
    return NextResponse.json({ error: "Photo unavailable." }, { status: 502, headers: { "Cache-Control": "no-store" } });
  }
  return new NextResponse(new Uint8Array(output), {
    headers: {
      "Content-Type": "image/jpeg",
      "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800",
    },
  });
}
