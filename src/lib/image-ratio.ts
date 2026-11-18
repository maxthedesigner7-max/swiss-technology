import "server-only";

import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { uploadsRoot } from "@/lib/uploads";

/*
 * The shape of a photo (width ÷ height), read from the file itself, so the home
 * banner can decide before the page is drawn whether a photo fills its box
 * (landscape) or shows whole on a plain panel (tall). Only our own files are
 * read: catalogue photos in public/ and admin uploads; a photo from another
 * site has no known shape. Nothing here needs a native library.
 */

export type ImageSize = { width: number; height: number };

/** The orientation flag (1–8) in a JPEG's EXIF block; 1 when there is none. */
function exifOrientation(b: Buffer, start: number, end: number): number {
  if (end - start < 8) return 1;
  const order = b.toString("latin1", start, start + 2);
  const little = order === "II";
  if (!little && order !== "MM") return 1;
  const u16 = (offset: number) => (little ? b.readUInt16LE(offset) : b.readUInt16BE(offset));
  const u32 = (offset: number) => (little ? b.readUInt32LE(offset) : b.readUInt32BE(offset));
  const ifd = start + u32(start + 4);
  if (ifd + 2 > end) return 1;
  const count = u16(ifd);
  for (let n = 0; n < count; n++) {
    const entry = ifd + 2 + n * 12;
    if (entry + 12 > end) break;
    if (u16(entry) === 0x0112) return u16(entry + 8);
  }
  return 1;
}

/** JPEG: the frame header gives the size; EXIF orientations 5–8 turn the picture on its side. */
function jpegSize(b: Buffer): ImageSize | null {
  let i = 2;
  let orientation = 1;
  while (i + 4 <= b.length) {
    if (b[i] !== 0xff) {
      i += 1;
      continue;
    }
    const marker = b[i + 1];
    if (marker === 0xff) {
      i += 1; // padding
      continue;
    }
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      i += 2; // markers without a payload
      continue;
    }
    if (marker === 0xd9 || marker === 0xda) return null; // image data starts: no frame header found
    const length = b.readUInt16BE(i + 2);
    if (marker === 0xe1 && b.toString("latin1", i + 4, i + 10) === "Exif\0\0") {
      orientation = exifOrientation(b, i + 10, i + 2 + length);
    }
    const isFrame = marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
    if (isFrame) {
      const height = b.readUInt16BE(i + 5);
      const width = b.readUInt16BE(i + 7);
      return orientation >= 5 ? { width: height, height: width } : { width, height };
    }
    i += 2 + length;
  }
  return null;
}

/** WebP: lossy (VP8), lossless (VP8L) or extended (VP8X). */
function webpSize(b: Buffer): ImageSize | null {
  const kind = b.toString("latin1", 12, 16);
  if (kind === "VP8X" && b.length >= 30) return { width: 1 + b.readUIntLE(24, 3), height: 1 + b.readUIntLE(27, 3) };
  if (kind === "VP8L" && b.length >= 25 && b[20] === 0x2f) {
    const bits = b.readUInt32LE(21);
    return { width: (bits & 0x3fff) + 1, height: ((bits >>> 14) & 0x3fff) + 1 };
  }
  if (kind === "VP8 " && b.length >= 30) return { width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff };
  return null;
}

/** The size of a JPEG, PNG, WebP or GIF as a browser shows it, or null for anything else. */
export function imageSize(b: Buffer): ImageSize | null {
  try {
    if (b.length >= 4 && b[0] === 0xff && b[1] === 0xd8) return jpegSize(b);
    if (b.length >= 24 && b.readUInt32BE(0) === 0x89504e47 && b.readUInt32BE(4) === 0x0d0a1a0a) {
      return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
    }
    if (b.length >= 12 && b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP") return webpSize(b);
    if (b.length >= 10 && b.toString("latin1", 0, 4) === "GIF8") return { width: b.readUInt16LE(6), height: b.readUInt16LE(8) };
  } catch {
    // A damaged or cut-off file: treat the shape as unknown.
  }
  return null;
}

/** The file behind one of our own photo addresses, or null for another site's or an address outside our folders. */
function localFile(src: string): string | null {
  if (!src.startsWith("/") || src.startsWith("//")) return null;
  let clean: string;
  try {
    clean = decodeURIComponent(src.split(/[?#]/)[0]);
  } catch {
    return null;
  }
  const uploaded = clean.startsWith("/media/");
  const root = path.resolve(uploaded ? uploadsRoot() : path.join(process.cwd(), "public"));
  const file = path.resolve(root, `.${uploaded ? clean.slice("/media".length) : clean}`);
  const relative = path.relative(root, file);
  return relative && !relative.startsWith("..") && !path.isAbsolute(relative) ? file : null;
}

const MAX_BYTES = 25_000_000;
const known = new Map<string, { stamp: string; ratio: number | null }>();

/**
 * Width ÷ height of a photo, to three decimals, or null when it isn't one of
 * our files or isn't a recognised picture. Remembered until the file changes.
 */
export async function imageRatio(src: string): Promise<number | null> {
  try {
    const file = localFile(src);
    if (!file) return null;
    const info = await stat(file);
    if (!info.isFile() || info.size > MAX_BYTES) return null;
    const stamp = `${info.mtimeMs}:${info.size}`;
    const hit = known.get(file);
    if (hit?.stamp === stamp) return hit.ratio;
    const size = imageSize(await readFile(file));
    const ratio = size && size.width > 0 && size.height > 0 ? Math.round((size.width / size.height) * 1000) / 1000 : null;
    known.set(file, { stamp, ratio });
    return ratio;
  } catch {
    return null;
  }
}
